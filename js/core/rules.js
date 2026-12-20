"use strict";
/* The rules of the game, with no screen, sound, clock or storage in them. Every function takes the hero's state (and
   dice, when luck is involved), changes only that state and returns what happened; the screen tells the story.
   The same file runs in the browser, in the tests and, later, on the server. */
const makeDice = random => ({
  rnd:(a, b) => a + Math.floor(random() * (b - a + 1)),
  pick:a => a[Math.floor(random() * a.length)],
  chance:p => random() < p,
  roll:() => random(),
});
function makeRules({ITEMS, ENEMIES, WEATHER, B}){
  /* --- the smith: every piece of a kind the hero owns is improved together --- */
  const forgeKind = id => ITEMS[id].slot === "weapon" ? "atk" : /^(head|chest|hands|feet|shield)$/.test(ITEMS[id].slot) ? "def" : null;
  const forged = (s, id) => s.up && s.up[id] || 0;
  const forgeMax = s => B.forge.start + Math.floor((s.record || 0) / B.forge.every);
  const forgePrice = (s, id) => Math.round(B.forge.base * Math.pow(forged(s, id) + 1, B.forge.pow));
  function forge(s, id){
    const price = forgePrice(s, id); if (!forgeKind(id) || forged(s, id) >= forgeMax(s) || s.gold < price) return false;
    s.gold -= price; (s.up = s.up || {})[id] = forged(s, id) + 1; return true;
  }

  /* --- what the hero is worth right now --- */
  const worn = (s, k) => Object.values(s.equip).reduce((a, id) => a + (id ? (ITEMS[id][k] || 0) + (forgeKind(id) === k ? forged(s, id) : 0) : 0), 0);
  const maxHp = s => B.hero.hp + s.level * B.hero.hpPerLevel;
  const maxMp = s => B.hero.mp + s.level * B.hero.mpPerLevel + worn(s, "mp");
  const atk = s => B.hero.atk + s.level * B.hero.atkPerLevel + worn(s, "atk");
  const def = s => worn(s, "def");
  /* the share of a blow that gets through the armour; the farther the frontier, the more armour it takes */
  const soak = (s, n) => { const k = B.armour.base + B.armour.perFrontier * (n || 1); return k / (k + def(s)); };
  const crit = s => B.hero.crit + worn(s, "crit");
  const flee = s => B.hero.flee + worn(s, "flee");
  const xpNext = s => B.xp.base + s.level * B.xp.perLevel + s.level * s.level * B.xp.perLevel2;
  /* how much more frontier n gives (experience, gold, finds) than the first one */
  const growth = n => 1 + ((n || 1) - 1) * B.xp.perFrontier;
  const stacks = id => !!ITEMS[id].stack;
  const count = (s, id) => s.inv.filter(x => x.id === id).reduce((a, x) => a + x.n, 0);
  const below = s => !!(s.place && s.place.den && s.place.den.in);
  const weather = s => below(s) ? WEATHER.under : WEATHER[s.weather] || WEATHER.clear;
  /* one of the list that may already be met on frontier n; some are rarer than others */
  function pickFoe(list, n, d){
    const a = list.filter(k => (ENEMIES[k].from || 1) <= n); let r = d.roll() * a.reduce((x, k) => x + (ENEMIES[k].w || 1), 0);
    for (const k of a) { r -= ENEMIES[k].w || 1; if (r < 0) return k; } return a[a.length - 1];
  }
  const byWeather = (s, k) => weather(s)[k] || 1;

  /* --- the bag ---
     s.inv is one list, but things and resources (ITEMS[..].res) have cells of their own.
     s.pouch = [potion or null, ...]: which potions are at hand in a fight, in the player's order. They stay in s.inv,
     but all of such a kind lie in the pouch and take no cell. No limit for one fight: a sip costs a turn and gold (tests/potions.cjs)
     s.belt = the same for scrolls, on places of their own in the same pouch */
  const pouch = s => s.pouch || B.pouch.start, belt = s => s.belt || Array(B.belt.places).fill(null);
  const pouched = (s, id) => pouch(s).includes(id) || belt(s).includes(id);
  const potion = id => !!(ITEMS[id] && ITEMS[id].power && /^(heal|mana)$/.test(ITEMS[id].use));
  const scroll = id => !!(ITEMS[id] && ITEMS[id].use === "cast");
  const loose = (s, x) => pouched(s, x.id) ? 0 : x.n;
  const isRes = id => !!ITEMS[id].res, cap = res => res ? B.res : B.bag;
  const cells = (s, res = false) => s.inv.filter(x => isRes(x.id) === res && loose(s, x) > 0).length;
  const full = (s, res = false) => cells(s, res) >= cap(res);
  function room(s, id){
    const same = stacks(id) && s.inv.find(x => x.id === id);
    return !!same || pouched(s, id) || !full(s, isRes(id));
  }
  /* how many of this potion or scroll can be used in a fight: only what is in the pouch */
  const atHand = (s, id) => pouched(s, id) ? count(s, id) : 0;
  /* puts a potion (or, on the belt, a scroll) on a place; if it already lies on another one, the two change places. null = empties the place */
  function setPouch(s, i, id, scrolls = false){
    const key = scrolls ? "belt" : "pouch", was = scrolls ? belt(s) : pouch(s), now = was.slice(); if (!Number.isInteger(i) || i < 0 || i >= B[key].places || id !== null && (!(scrolls ? scroll : potion)(id) || !count(s, id) && !was.includes(id)) || was[i] === id) return false;
    const j = id === null ? -1 : was.indexOf(id); if (j >= 0) now[j] = was[i]; now[i] = id;
    const before = s[key], over = Math.max(cells(s), B.bag); s[key] = now; if (cells(s) > over) { if (before) s[key] = before; else delete s[key]; return null; }
    return true;
  }
  /* by kind: weapons, shields, armour, jewels, potions, scrolls, books, supplies, food, resources; the stronger first, then by name */
  const KIND = ["weapon", "shield", "head", "chest", "hands", "feet", "ring", "amulet"];
  const rank = it => it.res ? 12 : it.slot ? KIND.indexOf(it.slot) : it.power ? 8 : it.use === "cast" ? 9 : it.use === "learn" ? 9.5 : it.meal ? 11 : 10;
  const worth = (s, id) => (ITEMS[id].atk || 0) + (ITEMS[id].def || 0) + forged(s, id);
  function sort(s){
    const was = s.inv.map(x => x.id).join(); s.inv.sort((a, b) => rank(ITEMS[a.id]) - rank(ITEMS[b.id]) || worth(s, b.id) - worth(s, a.id) || (ITEMS[a.id].name < ITEMS[b.id].name ? -1 : ITEMS[a.id].name > ITEMS[b.id].name ? 1 : 0));
    return s.inv.map(x => x.id).join() !== was;
  }
  function addItem(s, id, n = 1){
    if (!room(s, id)) return false;
    const same = ITEMS[id].stack && s.inv.find(x => x.id === id);
    if (same) { same.n += n; same.fresh = true; return true; }
    s.inv.push({id, n, fresh:true}); return true;
  }
  function takeItem(s, id){
    const i = s.inv.findIndex(x => x.id === id); if (i < 0) return false;
    if (--s.inv[i].n <= 0) s.inv.splice(i, 1);
    return true;
  }
  /* returns {id, prev, off}: what was put on, what it replaced, and what else had to go to the bag; null = the bag cannot hold what comes off, nothing changed */
  function equip(s, i){
    const {id} = s.inv[i], it = ITEMS[id], prev = s.equip[it.slot];
    /* a bow needs both hands: the shield goes to the bag, and a shield puts the bow away */
    const slot = it.two && s.equip.shield ? "shield" : it.slot === "shield" && s.equip.weapon && ITEMS[s.equip.weapon].two ? "weapon" : null;
    const now = cells(s), after = now - 1 + (prev ? 1 : 0) + (slot ? 1 : 0); if (after > B.bag && after > now) return null;
    s.inv.splice(i, 1);
    s.equip[it.slot] = id;
    if (prev) s.inv.splice(i, 0, {id:prev, n:1});
    let off = null;
    if (slot) { off = {slot, id:s.equip[slot]}; delete s.equip[slot]; s.inv.push({id:off.id, n:1}); }
    return {id, prev, off};
  }
  function unequip(s, slot){
    if (full(s)) return null;
    const id = s.equip[slot]; delete s.equip[slot]; s.inv.push({id, n:1});
    return id;
  }

  /* --- experience --- */
  function addXp(s, n){
    const levels = []; s.xp += n;
    while (s.xp >= xpNext(s)) { s.xp -= xpNext(s); s.level++; s.hp = maxHp(s); s.mp = maxMp(s); levels.push(s.level); }
    return levels;
  }

  /* --- combat --- */
  /* an ordinary enemy on frontier n; every kind is a little stronger or weaker than that. The hero's level has no say */
  const curve = (c, n) => c[0] + c[1] * n + c[2] * n * n;
  function makeEnemy(s, key, n = 1){
    const b = ENEMIES[key], hp = Math.round(b.hp * curve(B.foe.hpCurve, n) / curve(B.foe.hpCurve, 1));
    return {key, frontier:n, name:b.name, f:b.f, icon:b.icon, hp, max:hp, atk:Math.round(b.atk * curve(B.foe.atkCurve, n) / curve(B.foe.atkCurve, 1) * byWeather(s, "enemyAtk")), def:Math.round(b.def * curve(B.foe.hpCurve, n) / curve(B.foe.hpCurve, 1)), boss:!!b.boss, frozen:0, shaken:false};
  }
  function damageHero(s, n){ s.hp = Math.max(0, s.hp - n); }
  /* true once, when the enemy first falters */
  function damageEnemy(s, n){
    const e = s.enemy; e.hp -= n;
    if (e.hp > 0 && !e.shaken && e.hp < e.max * B.foe.shakenBelow) return e.shaken = true;
    return false;
  }
  function drink(s, id){
    const it = ITEMS[id], bar = it.use === "heal" ? "hp" : "mp", top = bar === "hp" ? maxHp(s) : maxMp(s);
    if (!takeItem(s, id)) return null;
    const n = Math.min(it.power, top - s[bar]); s[bar] += n;
    return {bar, n};
  }
  function reward(s, d){
    const b = ENEMIES[s.enemy.key], mult = byWeather(s, "reward"), grow = growth(s.enemy.frontier);
    return {mult, gold:Math.round(d.rnd(b.gold[0], b.gold[1]) * mult * grow), xp:Math.round(b.xp * mult * grow), boss:!!b.boss, drop:b.elite ? B.drop.elite : B.drop.normal};
  }
  const turns = k => { const a = k % 100, b = k % 10; return k + " " + (a > 10 && a < 20 ? "ходов" : b === 1 ? "ход" : b > 1 && b < 5 ? "хода" : "ходов"); };
  return {pouch, belt, pouched, potion, scroll, loose, isRes, cap, cells, full, room, atHand, setPouch, sort, turns, forgeKind, forged, forgeMax, forgePrice, forge, soak, worn, maxHp, maxMp, atk, def, crit, flee, xpNext, growth, stacks, count, weather, byWeather, below, pickFoe, addItem, takeItem, equip, unequip, addXp,
    makeEnemy, damageHero, damageEnemy, drink, reward};
}
if (typeof module === "object") module.exports = {makeDice, makeRules};
