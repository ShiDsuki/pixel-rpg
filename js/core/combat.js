"use strict";
/* A fight, round by round, with no screen in it. The enemy shows what it is going to do (e.plan); the hero makes one
   move(); then the enemy carries its plan out in reply(). Both return a list of events for the screen to tell.

   s.enemy  + far: there is ground between the two; plan: "hit" | "heavy" | "rush" | "close" | "guard" | "rest" (open) | "aim", then "shot";
              bleed: {n, dmg, open}; frozen: turns lost
   s.fight  = {cd:{tech: turns left}, used:{}, next: multiplier of the next attack, ...}; gone with the enemy
              missed / parried / opened = what the enemy's last answer has given; good for one move of the hero, whatever it is
   s.skills = {known, first:{kit: tech}, others:[2], pass:[3], calm:[2], marks:{}} */
function makeCombat({R, ITEMS, SPELLS, ENEMIES, TECH, PASS, CALM, WATCH = {}, B}){
  const T = B.tech, F = B.fight;
  const SKILLS = {...TECH, ...PASS, ...CALM};
  const baseOf = kit => Object.keys(TECH).find(k => TECH[k].kit === kit && TECH[k].base) || null;
  const freshSkills = () => ({known:Object.keys(SKILLS).filter(k => SKILLS[k].base), first:{}, others:["fire", "heal"], pass:["sturdy"], calm:["careful"], marks:{}});

  /* --- what is in the hands and what is prepared --- */
  const free = s => !s.equip.shield;
  const cls = s => { const it = ITEMS[s.equip.weapon]; return it ? it.cls || "sword" : "fist"; };
  const kit = s => cls(s) === "sword" && s.equip.shield ? "shield" : cls(s);
  const knows = (s, id) => TECH[id] && TECH[id].spell ? s.spells.includes(id) : s.skills.known.includes(id);
  const has = (s, id) => s.skills.pass.includes(id) || s.skills.calm.includes(id);
  /* "" if the hands allow it, or what is missing */
  function lacks(s, id){
    const n = TECH[id].need; if (!n) return "";
    if (n.shield && !s.equip.shield) return "Нужен щит";
    if (n.cls && !n.cls.includes(cls(s))) return "Нужно: " + n.cls.map(c => ({sword:"меч", great:"двуручное оружие", dagger:"кинжал", bow:"лук"})[c]).join(", ");
    return n.free && s.equip.shield ? "Нужна свободная рука" : "";
  }
  /* every weapon remembers its own first technique; the same one never stands in two places */
  const chosen = (s, k) => { const c = s.skills.first[k]; return c && knows(s, c) ? c : baseOf(k); };
  const firstOf = s => chosen(s, kit(s));
  /* a free place that holds the weapon's own first technique stands empty until the hands change (null) */
  const prepared = s => { const a = firstOf(s); return [a, ...s.skills.others.map(id => id === a ? null : id)].slice(0, 3); };

  /* --- preparing by a fire --- */
  function setFirst(s, id){ const t = TECH[id]; if (!t || !t.kit || !knows(s, id)) return false;
    const i = s.skills.others.indexOf(id); if (i >= 0) s.skills.others[i] = chosen(s, t.kit);
    s.skills.first[t.kit] = id; return true;
  }
  /* put a skill in a list or take it out; a full list gives way from its oldest end */
  function toggle(s, list, id){
    const pool = {others:TECH, pass:PASS, calm:CALM}[list], a = s.skills[list], max = {others:2, pass:3, calm:2}[list];
    if (!pool || !pool[id] || !knows(s, id)) return false;
    /* the first technique of another kit may take a free place if the hands allow it: a dagger with a shield */
    const i = a.indexOf(id), k = TECH[id] && TECH[id].kit; if (i < 0 && list === "others" && k && chosen(s, k) === id && (k === kit(s) || lacks(s, id))) return false;
    if (i >= 0) a.splice(i, 1); else { if (a.length >= max) a.splice(list === "others" ? Math.max(0, a.indexOf(firstOf(s))) : 0, 1); a.push(id); }
    return true;
  }
  function learn(s, id){ if (!SKILLS[id] || knows(s, id)) return false; (TECH[id] && TECH[id].spell ? s.spells : s.skills.known).push(id); return true; }
  /* the mentor teaches the second technique of a weapon only to those who have won with it: [victories, needed] or null */
  const trial = (s, id) => { const t = SKILLS[id]; return t && t.kit && t.learn ? [Math.min(B.practice.wins, s.skills.marks["win_" + t.kit] || 0), B.practice.wins] : null; };
  const canBuy = (s, id) => { const l = SKILLS[id] && SKILLS[id].learn, w = trial(s, id); return !!l && !knows(s, id) && s.gold >= l.price && !(w && w[0] < w[1]); };
  function buyLesson(s, id){ const l = SKILLS[id] && SKILLS[id].learn; if (!canBuy(s, id) || !learn(s, id)) return false; s.gold -= l.price; return true; }
  /* one mark of practice; returns what it has taught */
  function practice(s, mark){
    s.skills.marks[mark] = (s.skills.marks[mark] || 0) + 1;
    return Object.keys(SKILLS).filter(k => SKILLS[k].learn && SKILLS[k].learn.mark === mark && s.skills.marks[mark] >= SKILLS[k].learn.n && learn(s, k));
  }

  /* --- the fight --- */
  const freshFight = () => ({cd:{}, used:{}, marks:{}, next:1, round:0});
  function begin(s, key, n, d, o = {}){
    s.enemy = R.makeEnemy(s, key, n); s.enemy.far = !o.near; s.mode = "combat"; s.defending = false; s.owes = false;
    s.fight = freshFight(); if (o.raid) s.fight.raid = s.fight.self = true; /* an attack on a sleeping camp: the first blow finds nobody at the sword */
    plan(s, d); if (o.surprise) { s.enemy.far = false; s.enemy.plan = "hit"; s.owes = true; } /* the first blow is the enemy's */
    /* the hero attacks from hiding: the enemy stands open; a bow keeps its distance */
    if (o.first) { s.enemy.far = cls(s) === "bow"; s.enemy.plan = "rest"; }
    return s.enemy;
  }
  function plan(s, d){
    s.fight.gust = !!R.weather(s).gust && d.chance(F.gust); /* seen before the move */
    const e = s.enemy, b = ENEMIES[e.key], st = {...F.style, ...(b.style || {})}, was = e.plan;
    if (b.ranged && e.far) { e.plan = was === "aim" && e.aimed ? "shot" : "aim"; e.aimed = false; return; }
    if (b.order && !e.far) { e.step = e.step || 0; e.plan = b.order[e.step++ % b.order.length]; return; }
    const w = e.far ? {close:1 - st.rush, rush:st.rush} : {hit:st.hit, heavy:was === "heavy" ? 0 : st.heavy, rush:was === "rush" ? 0 : st.rush, guard:was === "guard" ? 0 : st.guard};
    let r = d.roll() * Object.values(w).reduce((a, b) => a + b, 0); e.plan = e.far ? "close" : "hit";
    for (const k in w) { r -= w[k]; if (r < 0) { e.plan = k; break; } }
  }
  /* which of the enemy's moves a technique can stop right now. The rim needs contact: from afar it meets only an enemy who is coming */
  const STOPS = {rim:e => e.far ? /^(rush|close)$/ : /^(heavy|rush|close)$/, legshot:() => /^(rush|close|aim)$/, ice:e => e.far ? /^(rush|close)$/ : null};
  const stops = (e, id) => { const r = STOPS[id] && STOPS[id](e); return !!r && !e.frozen && r.test(e.plan); };
  /* why a passive skill cannot work with what is in the hands and prepared ("" = it can) */
  function idle(s, id){
    const has1 = ids => prepared(s).some(x => ids.includes(x) && !lacks(s, x));
    if (id === "press" && !has1(["rim", "legshot"])) return "Нет умения, которое срывает атаки: нужен «Удар кромкой щита» или «Стрела в ногу»";
    if (id === "scent" && !has1(["slash", "rend"])) return "Нет умения, которое наносит рану: нужен «Подрез» или «Рваная рана»";
    if (id === "eye" && cls(s) !== "bow") return "Нужен лук";
    if (id === "shadow" && s.equip.shield) return "Мешает щит";
    return "";
  }
  const strikes = e => !e.frozen && /^(hit|heavy|rush|shot)$/.test(e.plan);
  const hidden = s => !!R.weather(s).hide && s.enemy.far && !(s.fight.marked > 0);
  const gusty = s => !!s.fight.gust;

  /* why a prepared technique cannot be used right now ("" = it can) */
  function block(s, id){
    const t = TECH[id], f = s.fight; if (!t) return "Пусто";
    if (!knows(s, id)) return "Не изучено";
    const l = lacks(s, id); if (l) return l;
    if (!f) return "";
    if (f.cd[id] > 0) return "Будет готово через " + R.turns(f.cd[id]);
    if (t.spell && s.mp < SPELLS[id].cost) return "Мало маны";
    if ((id === "heal" || id === "bandage") && s.hp >= R.maxHp(s)) return "Здоровье полное";
    if (id === "bandage") return f.used.bandage ? "Уже перевязались" : !R.count(s, "bandage") ? "Нет бинтов" : "";
    if (id === "rim" && s.enemy.far && !stops(s.enemy, "rim")) return "Враг далеко, щитом не достать";
    if (id === "stepback" && s.enemy.far) return "Враг и так далеко";
    if (id === "listen" && !hidden(s)) return "Цель и так видна";
    if (id === "windup" && f.windup) return "Замах уже готов";
    return "";
  }
  /* a scroll: the spell of a hero of this level, only stronger; the weather touches it as well. It needs neither mana nor knowledge */
  const scrollPower = (s, id) => { const k = ITEMS[id].spell, t = T[k], of = x => Math.round((x + s.level * t.perLevel) * R.byWeather(s, k) * B.scroll.k[k]); return {low:of(t.low), high:of(t.high)}; };
  function scrollBlock(s, id){
    if (!R.scroll(id) || !R.atHand(s, id)) return "Нет свитка";
    if (s.fight && (s.fight.used.scroll || 0) >= B.scroll.perFight) return "Один за бой";
    return ITEMS[id].spell === "heal" && s.hp >= R.maxHp(s) ? "Здоровье полное" : "";
  }
  /* what the moment means for it: [text, is it a good moment] */
  function hint(s, id){
    const e = s.enemy; if (!e) return null;
    switch (id) {
      case "deflect": return e.frozen ? ["Враг не ударит", false] : e.plan === "hit" ? ["Парирует этот удар", true] : /heavy|rush|shot/.test(e.plan) ? ["Такой удар пробьёт парирование", false] : ["Враг не бьёт в этот ход", false];
      case "feint": return !e.frozen && e.plan === "guard" ? ["Финт обойдёт защиту", true] : s.fight.parried && T.feint.after ? ["Финт усилен на этот ход", true] : ["Враг не закрыт, удар слабее обычного", false];
      case "rim": return stops(e, id) ? [e.plan === "heavy" ? "Сорвёт замах" : e.far ? "Встретит врага у щита" : "Сорвёт рывок", true] : ["Срывать нечего", false];
      case "bulwark": return strikes(e) ? ["Примет этот удар", true] : ["Враг не бьёт в этот ход", false];
      case "halfsword": return e.plan === "guard" && !e.frozen ? ["Пройдёт сквозь защиту", true] : e.def >= 3 ? ["Враг в броне", true] : ["Брони почти нет", false];
      case "windup": return !e.frozen && /heavy|rush|shot/.test(e.plan) ? ["Враг собьёт замах", false] : ["Можно успеть", true];
      case "slash": if (T.slash.soft < 1 && free(s) && e.plan === "rush" && !e.frozen && !openWound(s)) return [`Подрез ослабит рывок на ${Math.round((1 - T.slash.soft) * 100)}%`, true]; /* falls through */
      case "rend": return e.bleed ? ["Рана уже кровоточит", false] : null;
      case "gap": return s.fight.missed ? ["Враг открылся после промаха", true] : s.fight.opened ? ["Укол усилен на этот ход", true] : ["Враг не промахивался", false];
      case "aim": return hidden(s) ? ["Цель скрыта туманом", false] : gusty(s) ? ["Порыв ветра собьёт прицел", false] : e.far ? ["Враг далеко: самое время", true] : ["Враг вплотную, преимущества нет", false];
      case "legshot": return stops(e, id) ? [e.plan === "aim" ? "Собьёт прицел" : "Остановит врага", true] : ["Враг никуда не бежит", false];
      case "stepback": return strikes(e) ? e.plan === "rush" ? ["Рывок догонит", false] : ["Удар не достанет, враг останется далеко", true] : ["Враг не бьёт в этот ход", false];
      case "ice": return stops(e, id) ? [e.plan === "rush" ? "Остановит рывок" : "Не даст подойти", true] : ["Только урон", false];
    }
    return null;
  }

  /* a swordsman with a free hand meets an enemy who is walking up, once, at the very start of a fight */
  const firstStep = s => F.firstStep > F.stepIn && cls(s) === "sword" && free(s) && s.fight.round === 0 && s.enemy.far && s.enemy.plan === "close" && !s.enemy.frozen;
  const openWound = s => !!(s.enemy.bleed && s.enemy.bleed.open);
  /* a feint right after a parry; an enemy who stands open gives the greater of the two bonuses, not both */
  const follow = s => Math.max(T.feint.after, s.enemy.plan === "rest" && !s.enemy.frozen ? F.open : 0) / (s.enemy.plan === "rest" && !s.enemy.frozen ? F.open : 1);
  /* practice is the player's own: what the hero does by himself (fight.self) teaches nothing */
  function mark(s, k, own = !s.fight.self){ if (own) s.fight.marks[k] = 1; }
  /* what the hero's blow is worth before the dice. k = strength, pierce = armour and raised guard do not matter, past = only the guard does not */
  function power(s, {k = 1, pierce, past, tech} = {}){
    const e = s.enemy, f = s.fight, c = cls(s), bow = c === "bow", far = e.far, by = [];
    let m = k * (F.kit[c] || 1) * f.next * (f.windup ? T.windup.k : 1); const armour = pierce ? 0 : e.def * B.hit.armour;
    if (bow && !far) m *= F.bowNear; if (!bow && far) m *= !tech && firstStep(s) ? F.firstStep : F.stepIn;
    if (has(s, "scent") && e.bleed) { m *= B.pass.scent; by.push("scent"); } if (has(s, "eye") && bow && far) { m *= B.pass.eye; by.push("eye"); }
    const shut = e.plan === "guard" && !e.frozen && !pierce && !past; if (shut) m *= F.foeGuard; const bare = e.plan === "rest" && !e.frozen; if (bare) m *= F.open;
    return {m, armour, by, shut, bare, bow, far};
  }
  const critOf = s => R.crit(s) + (cls(s) === "dagger" ? F.daggerCrit : 0);
  function strike(s, d, o = {}){
    const e = s.enemy, f = s.fight, c = cls(s), {m, armour, by, shut, bare, bow, far} = power(s, o), {tech} = o; if (!bow && far) e.far = false;
    const isCrit = d.chance(critOf(s));
    const dmg = Math.max(1, Math.round((R.atk(s) * (B.hit.low + d.roll() * (B.hit.high - B.hit.low)) * m - armour) * (isCrit ? B.hero.critMul : 1)));
    const heavy = !!f.windup; f.next = 1; f.windup = false;
    if (bow && far) mark(s, "farshot");
    return {t:"strike", dmg, crit:isCrit, bow, far, shut, bare, heavy, tech, by, falters:R.damageEnemy(s, dmg), cls:c};
  }
  /* a passive skill strengthens the next attack; only the greatest of such promises counts */
  function ready(s, ev, id){ const f = s.fight, k = B.pass[id]; if (!has(s, id) || k <= f.next) return; f.next = k; ev.push({t:"ready", id, k}); }
  function stop(s, ev){ s.enemy.stopped = true; ev.push({t:"stop", plan:s.enemy.plan, met:!s.enemy.far}); ready(s, ev, "press"); }
  function wound(s, n, k, open){ s.enemy.bleed = {n, dmg:Math.max(1, Math.round(R.atk(s) * k)), open:!!open, ...(s.fight.self ? {self:true} : {})}; }

  /* how each technique strikes right now: the same for the move itself and for judging it beforehand */
  function blowOf(s, id){
    const e = s.enemy, f = s.fight, t = T[id], tech = id;
    switch (id) {
      case "feint": return {k:e.plan === "guard" && !e.frozen ? t.good : f.parried && t.after ? follow(s) : t.bad, past:true, tech};
      case "halfsword": return {k:t.k, pierce:true, tech};
      case "gap": { const good = f.missed || f.opened; return {k:good ? t.good : t.bad, pierce:good, tech}; }
      case "aim": return {k:e.far && !hidden(s) && !gusty(s) ? t.k : 1, tech};
      case "rim": case "slash": case "rend": case "legshot": return {k:t.k, tech};
    }
    return null;
  }

  /* one move of the hero: "attack" | "guard" | "flee" | "tech:id" | "drink:item" | "read:scroll". null = not allowed, nothing changed */
  function move(s, what, d){
    const e = s.enemy, f = s.fight, ev = []; if (s.mode !== "combat" || !e || !f || e.hp <= 0 || s.hp <= 0 || s.owes) return null;
    const [kind, id] = what.split(":");
    if (kind === "attack") ev.push(strike(s, d));
    else if (kind === "guard") { f.guard = "guard"; s.defending = true; ev.push({t:"raise", shield:!!s.equip.shield}); }
    else if (kind === "flee") {
      if (ENEMIES[e.key].boss) return null;
      if (d.chance(R.flee(s) + (R.weather(s).flee || 0) + (e.far ? F.fleeFar : 0))) { s.mode = "explore"; s.enemy = null; s.fight = null; s.defending = false; return [{t:"fled", name:e.name}]; }
      ev.push({t:"caught"});
    } else if (kind === "drink") { const r = ITEMS[id] && ITEMS[id].power && R.atHand(s, id) ? R.drink(s, id) : null; if (!r) return null; ev.push({t:"drink", id, ...r}); }
    else if (kind === "read") {
      if (scrollBlock(s, id)) return null; const k = ITEMS[id].spell, p = scrollPower(s, id), n = d.rnd(p.low, p.high), mod = R.byWeather(s, k);
      R.takeItem(s, id); f.used.scroll = (f.used.scroll || 0) + 1;
      if (k === "heal") { const heal = Math.min(R.maxHp(s) - s.hp, n); s.hp += heal; ev.push({t:"spell", id:k, scroll:id, heal, mod}); }
      else { const held = k === "ice" && !e.frozen && e.plan; if (held) e.stopped = true; ev.push({t:"spell", id:k, scroll:id, dmg:n, mod, held, falters:R.damageEnemy(s, n)}); } /* its ice holds anybody for a turn, whatever he was about to do */
    }
    else if (kind === "tech") {
      if (!prepared(s).includes(id) || block(s, id)) return null;
      const t = T[id]; f.cd[id] = (t.cd || 0) + 1;
      switch (id) {
        case "deflect": f.guard = "deflect"; ev.push({t:"deflectReady"}); break;
        case "feint": case "gap": ev.push(strike(s, d, blowOf(s, id))); break;
        case "rim": { const good = stops(e, id); if (good) mark(s, "rim"); e.far = false; ev.push(strike(s, d, blowOf(s, id))); if (good) stop(s, ev); break; } /* the two have met */
        case "bulwark": f.guard = "bulwark"; s.defending = true; ev.push({t:"bulwark"}); break;
        case "halfsword": if (e.def >= 3 || e.plan === "guard") mark(s, "halfsword"); ev.push(strike(s, d, blowOf(s, id))); break;
        case "windup": f.windup = true; ev.push({t:"windup"}); break;
        case "slash": ev.push(strike(s, d, blowOf(s, id))); wound(s, 3, t.bleed, true); ev.push({t:"wound"}); break;
        case "rend": ev.push(strike(s, d, blowOf(s, id))); wound(s, 4, t.bleed); ev.push({t:"wound"}); break;
        case "aim": { const good = e.far && !hidden(s) && !gusty(s); if (good) mark(s, "aim"); ev.push(strike(s, d, blowOf(s, id))); break; }
        case "legshot": { const good = stops(e, id); ev.push(strike(s, d, blowOf(s, id))); if (good) stop(s, ev); break; }
        case "stepback": e.far = true; f.back = true; ev.push({t:"back"}); break;
        case "bandage": { R.takeItem(s, "bandage"); f.used.bandage = 1; const n = Math.min(R.maxHp(s) - s.hp, Math.round(R.maxHp(s) * t.heal)); s.hp += n; ev.push({t:"bandage", n}); break; }
        case "listen": f.marked = 3; ev.push({t:"marked"}); break;
        default: {
          const mod = R.byWeather(s, id), n = Math.round((d.rnd(t.low, t.high) + s.level * t.perLevel) * mod); s.mp -= SPELLS[id].cost;
          if (id === "heal") { const heal = Math.min(R.maxHp(s) - s.hp, n); s.hp += heal; ev.push({t:"spell", id, heal, mod}); }
          else { const held = stops(e, id) && e.plan; if (held) e.stopped = true; ev.push({t:"spell", id, dmg:n, mod, held, falters:R.damageEnemy(s, n)}); } /* ice holds only an enemy on the move */
        }
      }
    } else return null;
    if (f.raid && !f.self && (ev.some(v => v.t === "strike") || id && TECH[id] && TECH[id].kit)) f.hand = true; /* the player has used his weapon himself */
    f.missed = f.parried = f.opened = false; s.owes = true; return ev;
  }

  /* the enemy carries out what it showed, wounds bleed, the round ends */
  function reply(s, d){
    const e = s.enemy, f = s.fight, ev = []; s.owes = false;
    if (s.mode !== "combat" || !e || e.hp <= 0) return ev;
    const guard = f.guard, p = e.plan, hadFar = e.far; f.guard = null; s.defending = false; f.round++;
    if (e.frozen > 0) { e.frozen--; ev.push({t:"frozen"}); }
    else if (e.stopped) { /* already told by the hero's move */ }
    else if (p === "guard") ev.push({t:"foeGuard"});
    else if (p === "rest") ev.push({t:"foeRest"});
    else if (p === "aim") { if (e.far) { e.aimed = true; ev.push({t:"foeAim"}); } else ev.push({t:"foeDrop"}); } /* come close, and there is nothing to aim at */
    else if (p === "shot" && e.far) blow(s, d, ev, p, guard, false);
    else if (p === "close") { e.far = false; ev.push({t:hadFar ? "close" : "foeWait"}); if (e.bleed && e.bleed.open) open(s, ev); }
    else {
      e.far = false;
      const torn = p === "rush" && openWound(s), own = torn && free(s); if (torn) open(s, ev);
      if (e.hp > 0) { if (own && T.gap.opened) f.opened = true; blow(s, d, ev, p === "shot" ? "hit" : p, guard, f.back, own ? T.slash.soft : 1); }
      if (f.back && p !== "rush") e.far = true; /* the blow has met nothing, and the ground stays between the two */
    }
    e.stopped = false; f.back = false;
    if (e.hp > 0 && e.bleed) { e.bleed.n--; e.hp -= e.bleed.dmg; ev.push({t:"bleed", dmg:e.bleed.dmg}); mark(s, "bleed", !e.bleed.self); if (e.bleed.n <= 0) e.bleed = null; }
    for (const k in f.cd) if (--f.cd[k] <= 0) delete f.cd[k];
    if (f.marked) f.marked--;
    if (e.hp > 0 && s.hp > 0) plan(s, d);
    return ev;
  }
  function open(s, ev){ const e = s.enemy, n = Math.round(e.bleed.dmg * T.slash.open); mark(s, "bleed", !e.bleed.self); e.bleed = null; e.hp -= n; ev.push({t:"open", dmg:n}); }
  function blow(s, d, ev, p, guard, back, soft = 1){
    const e = s.enemy, f = s.fight, verb = d.pick(ENEMIES[e.key].hits);
    if (back && p !== "rush") { mark(s, "stepback"); f.missed = true; ev.push({t:"miss", why:"back", verb}); return; }
    const own = cls(s) === "dagger" ? F.daggerDodge : 0, dodge = own + (has(s, "shadow") && !s.equip.shield ? B.pass.shadow : 0), r = d.roll();
    if (r < dodge + (R.weather(s).miss || 0)) { f.missed = true; if (r < dodge && cls(s) === "dagger") mark(s, "dodge"); ev.push({t:"miss", why:r < dodge ? "dodge" : "weather", by:r >= own && r < dodge ? "shadow" : null, verb}); return; }
    if (guard === "deflect" && p === "hit") {
      mark(s, "deflect"); mark(s, "guard"); ev.push({t:"parry", verb}); ready(s, ev, "riposte"); f.parried = true;
      ev.push(strike(s, d, {k:T.deflect.k, tech:"counter"})); return;
    }
    let dmg = e.atk * F.blow[p] * (B.foe.low + d.roll() * (B.foe.high - B.foe.low)) * R.soak(s, e.frontier) * soft, t = "hit";
    if (guard === "guard" || guard === "bulwark") {
      const sh = ITEMS[s.equip.shield]; mark(s, "guard");
      if (sh && d.chance(B.guard.block + (sh.block || 0))) t = "block";
      else { dmg *= guard === "bulwark" ? T.bulwark.left : sh ? B.guard.shield : B.guard.left; if (has(s, "sturdy")) dmg *= B.pass.sturdy; t = "guard"; }
      f.next = Math.max(f.next, guard === "bulwark" ? T.bulwark.next : p === "heavy" ? B.guard.afterHeavy : 1);
    }
    dmg = t === "block" ? 0 : Math.max(1, Math.round(dmg));
    R.damageHero(s, dmg); ev.push({t, plan:p, verb, dmg, shield:!!s.equip.shield, through:guard === "deflect", soft:soft < 1}); if (t !== "hit") ready(s, ev, "riposte");
    if (f.windup && t === "hit" && p !== "hit") { f.windup = false; ev.push({t:"windupLost"}); }
    if (s.hp > 0 && s.hp < R.maxHp(s) * B.pass.gritBelow) {
      mark(s, "brink");
      if (has(s, "grit") && !f.used.grit) { f.used.grit = 1; const n = Math.round(R.maxHp(s) * B.pass.grit); s.hp += n; ev.push({t:"grit", n}); }
    }
  }
  /* --- learning by doing: one piece of advice at a time, for the move that suits this very moment ---
     s.lesson = {move: [times advised, times done well]}; enough of either, and the move is not advised any more */
  const L = B.lesson;
  function advice(s){
    const e = s.enemy, f = s.fight; if (s.mode !== "combat" || !e || !f || e.hp <= 0 || e.frozen || s.owes) return null;
    const p = e.plan, c = cls(s), can = id => prepared(s).includes(id) && !block(s, id), suits = id => can(id) && (hint(s, id) || [])[1];
    const danger = /^(heavy|rush|shot)$/.test(p), weak = s.hp < R.maxHp(s) * L.weak;
    if (c === "bow" && !e.far && /^(hit|heavy)$/.test(p) && can("stepback")) return ["stepback", "Разорвите дистанцию"];
    if (p === "rush" && suits("slash") && free(s)) return ["slash", "«Подрез» ослабит рывок"];
    if ((danger || p === "close") && suits("rim")) return ["rim", p === "heavy" ? "Сбейте замах щитом" : p === "rush" ? "Остановите рывок щитом" : "Встретьте его щитом"];
    if (/^(rush|aim)$/.test(p) && suits("legshot")) return ["legshot", p === "aim" ? "Сбейте прицел стрелой" : "Остановите его стрелой"];
    if (danger && /^(great|bow)$/.test(c) && !weak) return null; /* both hands are busy, the guard is poor: striking gains more */
    if (danger) return can("bulwark") ? ["bulwark", "Уйдите за щит целиком"] : ["guard", p === "shot" ? "Защита смягчит выстрел" : "Защита смягчит удар"];
    if (p === "hit" && suits("deflect")) return ["deflect", "«Парирование» отобьёт удар"];
    if (weak) return null; /* no time to teach attacking */
    if (suits("gap") && !e.far) return ["gap", "Враг открыт: «Укол в щель»"];
    if (suits("feint")) return ["feint", p === "guard" ? "«Финт» обойдёт защиту" : "Теперь ударьте «Финтом»"];
    if (p === "guard") return suits("halfsword") ? ["halfsword", "«Полумеч» пробьёт защиту"] : null;
    if (suits("aim")) return ["aim", "Удачный миг для выстрела"];
    if (p === "rest") return ["attack", "Враг открыт: атакуйте"];
    if (c === "bow") return null;
    if (p === "aim") return ["attack", "Подойдите и атакуйте"];
    if (p === "close") return !e.far && suits("windup") ? ["windup", "Успеете занести оружие"] : e.far ? ["attack", "Встретьте его атакой"] : null;
    return null;
  }
  /* the advice for the screen: {id, text}, or null when the move has been learned or the player does not want to be taught */
  function lesson(s){
    if (s.tips === false) return null; const a = advice(s); if (!a) return null;
    const [seen, done] = (s.lesson || {})[a[0]] || [0, 0]; return seen < L.show && done < L.done ? {id:a[0], text:a[1]} : null;
  }
  /* before the move: what was advised and whether the moment was right; after the round: what came of it. Counts are kept small */
  const before = s => ({tip:lesson(s), fit:(advice(s) || [])[0], good:["feint", "gap", "aim", "halfsword"].filter(id => prepared(s).includes(id) && (hint(s, id) || [])[1])});
  function taught(s, what, b, ev){
    const id = what.replace("tech:", ""), is = (t, f) => ev.some(v => v.t === t && (!f || f(v))), l = s.lesson = s.lesson || {}, add = (k, i) => { const x = l[k] = l[k] || [0, 0]; x[i] = Math.min(9, x[i] + 1); };
    if (b.tip) add(b.tip.id, 0);
    const well = {attack:b.fit === "attack", guard:is("guard") || is("block"), bulwark:is("guard") || is("block"), deflect:is("parry"), rim:is("stop"), legshot:is("stop"), stepback:is("miss", v => v.why === "back"), slash:b.fit === "slash" && is("open")}[id];
    if (well || b.good.includes(id)) add(id, 1); if (is("strike", v => v.heavy)) add("windup", 1);
  }
  /* --- the hero defends his camp by himself: four characters, one set of rules (numbers in B.watch) ---
     He knows what the player knows: the enemy's shown intention, distances, weather and the rules; never the dice or the next plan.
     o = {style, potions: how many may be drunk, drunk, flee: own tries to run, step: has already stepped back to run, idle: own moves in a row
     that changed nothing}. defend() only answers with a move and changes nothing */
  const POTION = Object.keys(ITEMS).find(id => ITEMS[id].use === "heal" && ITEMS[id].power);
  const below = (s, n) => 100 * s.hp < n * R.maxHp(s);
  const spellOf = (s, id, part) => { const t = T[id]; return ((part === "low" ? t.low : (t.low + t.high) / 2) + s.level * t.perLevel) * R.byWeather(s, id); };
  /* direct damage of a move: the least it does, and the average with critical blows */
  function harm(s, what){
    const id = what.slice(5); if (id === "fire" || id === "ice") return {low:Math.round(spellOf(s, id, "low")), mean:spellOf(s, id)};
    const p = power(s, what === "attack" ? {} : blowOf(s, id)), a = R.atk(s) * p.m;
    return {low:Math.max(1, Math.round(a * B.hit.low - p.armour)), mean:Math.max(1, a - p.armour) * (1 + critOf(s) * (B.hero.critMul - 1))};
  }
  /* the most (or, with part = "low", the least) health this round can cost after such a move; lightning is left out: nobody can foresee it */
  function cost(s, what, part = "high"){
    const e = s.enemy, id = what.slice(5), chill = R.weather(s).chill || 0; if (!strikes(e) || stops(e, id)) return chill;
    const p = e.plan === "shot" && (!e.far || cls(s) !== "bow" && (what === "attack" || blowOf(s, id))) ? "hit" : e.plan;
    if (id === "deflect" && p === "hit" || id === "stepback" && p !== "rush") return chill;
    let n = e.atk * F.blow[p] * B.foe[part] * R.soak(s, e.frontier);
    if (p === "rush" && free(s) && (id === "slash" || openWound(s))) n *= T.slash.soft;
    if (what === "guard" || id === "bulwark") n *= (id === "bulwark" ? T.bulwark.left : s.equip.shield ? B.guard.shield : B.guard.left) * (has(s, "sturdy") ? B.pass.sturdy : 1);
    return Math.max(1, Math.round(n)) + chill;
  }
  const mayRun = (s, o) => o.style === "retreat" && !ENEMIES[s.enemy.key].boss && (o.flee || 0) < B.watch.flee.tries;
  const leaving = (s, o) => mayRun(s, o) && below(s, B.watch.flee.below);
  /* can a hero with this preparation heal himself at all */
  const healer = (s, o) => prepared(s).includes("heal") && knows(s, "heal") && s.mp >= SPELLS.heal.cost || Math.min(o.potions || 0, B.watch.potions) > (o.drunk || 0) && R.atHand(s, POTION) > 0;
  function defend(s, o = {style:"careful"}){
    const e = s.enemy, w = B.watch[o.style], slots = prepared(s).filter(Boolean), can = id => slots.includes(id) && !block(s, id), tech = id => "tech:" + id, p = e.frozen ? "held" : e.plan;
    const pay = id => can(id) && s.mp - SPELLS[id].cost >= w.keep * SPELLS.heal.cost, worst = cost(s, "stay");
    const blows = ["attack", ...slots.filter(id => can(id) && blowOf(s, id)).map(tech)], best = list => list.reduce((a, b) => harm(s, b).mean > harm(s, a).mean + 1e-9 ? b : a);
    /* 1. an enemy who is sure to fall gives no answer */
    const ends = what => harm(s, what).low >= e.hp, end = blows.find(ends) || w.fire && pay("fire") && ends("tech:fire") && "tech:fire" || w.frost && pay("ice") && ends("tech:ice") && "tech:ice"; if (end) return end;
    /* 2. leaving: healing that pays comes first, then a step back to prepare the way; he runs only when no blow is coming this turn */
    if (leaving(s, o)) {
      const stay = defend(s, {...o, flee:B.watch.flee.tries}); if (/^(tech:heal|drink:)/.test(stay)) return stay;
      return !o.step && !e.far && /^(hit|heavy)$/.test(p) && can("stepback") ? "tech:stepback" : strikes(e) ? stay : "flee";
    }
    const ill = below(s, w.heal) && !mayRun(s, o), lack = R.maxHp(s) - s.hp, spell = ill && can("heal") ? Math.min(lack, Math.round(spellOf(s, "heal", "low"))) : 0;
    const drink = ill && Math.min(o.potions || 0, B.watch.potions) > (o.drunk || 0) && R.atHand(s, POTION) ? Math.min(lack, ITEMS[POTION].power) : 0;
    const stopper = ids => ids.find(id => can(id) && stops(e, id)), freeStop = stopper(["rim", "legshot"]), ice = e.far && !freeStop && pay("ice") && stops(e, "ice");
    /* 3. the next blow may be the last one */
    if (strikes(e) && worst >= s.hp) {
      const none = ["deflect", "rim", "legshot", "stepback"].filter(id => can(id) && (stops(e, id) || id === "deflect" && p === "hit" || id === "stepback" && p !== "rush"));
      if (none.length) return tech(none.sort((a, b) => dealt(s, b) - dealt(s, a))[0]); if (ice) return "tech:ice";
      const list = [["guard", s.hp - cost(s, "guard"), 0], ...["bulwark", "slash"].filter(can).map(id => [tech(id), s.hp - cost(s, tech(id)), 0]), ...(spell ? [["tech:heal", s.hp + spell - worst, 1]] : [])].sort((a, b) => b[1] - a[1] || a[2] - b[2]);
      return list[0][1] <= 0 && drink && s.hp + drink - worst > list[0][1] && s.hp + drink > cost(s, "stay", "low") ? "drink:" + POTION : list[0][0];
    }
    /* 4. healing, if it gives more than the enemy takes back */
    if (spell > worst) return "tech:heal"; if (drink > worst) return "drink:" + POTION;
    /* 5. the answer to the shown intention */
    const strong = () => { const a = best(blows); return w.trade && pay("fire") && harm(s, "tech:fire").mean >= harm(s, a).mean * w.trade ? "tech:fire" : a; };
    if ((o.idle || 0) >= B.watch.idle && worst * 2 < s.hp) return strong();
    const way = o.style === "heal" && !healer(s, o) || o.style === "retreat" && !mayRun(s, o) ? "careful" : o.style, bold = !below(s, B.watch.bold), cover = can("bulwark") ? "tech:bulwark" : "guard";
    const back = !e.far && can("stepback") && "tech:stepback", cut = free(s) && can("slash") && !openWound(s) && "tech:slash", stop1 = freeStop && tech(freeStop), raise = can("windup") && "tech:windup";
    switch (p) {
      case "hit":
        if (way === "attack") { const a = strong(); return can("deflect") && dealt(s, "deflect") >= harm(s, a).mean ? "tech:deflect" : a; }
        if (way === "retreat") return back || can("deflect") && "tech:deflect" || strong();
        return can("deflect") && "tech:deflect" || (way === "heal" || /^(bow|dagger)$/.test(cls(s))) && back || strong();
      case "heavy":
        if (way === "attack") return stop1 || (bold ? strong() : back || cover);
        return (way === "retreat" ? back || stop1 : stop1 || back) || cover;
      case "rush":
        if (way === "attack") return stop1 || cut || ice && "tech:ice" || (bold ? strong() : cover);
        if (way === "retreat" && can("legshot")) return "tech:legshot";
        return stop1 || ice && "tech:ice" || cut || cover;
      case "shot": return way === "attack" && bold ? strong() : cover;
      case "guard": { const a = strong(), past = blows.filter(b => /feint|halfsword/.test(b) || /gap/.test(b) && blowOf(s, "gap").pierce); return a === "tech:fire" ? a : past.length ? best(past) : raise || a; }
      case "aim": case "close":
        if (way !== "attack" && (p === "aim" || way !== "retreat") && stop1) return stop1; if (way === "retreat" && can("legshot") && stops(e, "legshot")) return "tech:legshot";
        if (way === "heal" && p === "close" && cls(s) === "bow" && ice) return "tech:ice";
        return p === "close" && raise || strong();
      case "held": return raise || strong();
    }
    return strong();
  }
  /* damage of a defensive technique: a parry strikes back */
  const dealt = (s, id) => id === "deflect" ? harm(s, "attack").mean * T.deflect.k : blowOf(s, id) ? harm(s, "tech:" + id).mean : 0;
  /* the guard of the first version, for a sleep begun before the choice existed. He sees only what the player would see, spends
     no supplies, answers a dangerous intention with whatever can stop or soften it and strikes when it is quiet */
  function defendOld(s){
    const e = s.enemy, can = id => prepared(s).includes(id) && !block(s, id), suits = id => can(id) && !!(hint(s, id) || [])[1], first = ids => ids.find(suits), tech = id => "tech:" + id;
    if (!e.frozen) {
      if (/^(heavy|rush|shot)$/.test(e.plan)) { const id = first(["rim", "legshot", "ice", "bulwark", "stepback"]); return id ? tech(id) : "guard"; }
      const id = first(e.plan === "hit" ? cls(s) === "bow" ? ["stepback"] : ["deflect"] : e.plan === "aim" ? ["legshot"] : []); if (id) return tech(id);
    }
    const id = first(["gap", "feint", "halfsword", "aim"]); return id ? tech(id) : "attack";
  }
  /* after a victory: what the fight has taught. Enemies far below the record teach nothing */
  function finish(s){
    const f = s.fight, e = s.enemy; s.fight = null; if (!f || !e || e.frontier < s.record - B.practice.range) return [];
    if (!f.raid || f.hand) {
      f.marks["win_" + kit(s)] = 1; if (s.equip.shield) f.marks.win_shield = 1;
      if (/^(sword|great|dagger)$/.test(cls(s))) f.marks.edge = 1; if (R.weather(s).hide) f.marks.fog = 1;
    }
    return Object.keys(f.marks).flatMap(k => practice(s, k));
  }

  /* --- saved sets: gear and preparation together --- */
  /* the chosen character and how many potions he may drink in one sleep; nothing chosen = careful, none */
  const watchOf = h => { const w = h && h.watch || {}; return {style:Object.prototype.hasOwnProperty.call(WATCH, w.style) ? w.style : "careful", potions:[0, 1, 2].includes(w.potions) ? w.potions : 0}; };
  /* what the player saw when he chose the sleep: if it has changed meanwhile, he is asked again */
  const sign = s => JSON.stringify([Object.entries(s.equip).filter(x => x[1]).sort(), chosen(s, kit(s)), s.skills.others, s.skills.pass, s.skills.calm, watchOf(s)]);
  const snapshot = (s, name) => ({name, watch:watchOf(s), equip:{...s.equip}, first:{...s.skills.first}, others:[...s.skills.others], pass:[...s.skills.pass], calm:[...s.skills.calm]});
  const at = (list, id) => list.findIndex(x => x.id === id);
  /* what is not at hand; the chest counts only in the main camp */
  const missing = (s, set, chest) => Object.entries(set.equip).filter(([k, id]) => id && s.equip[k] !== id && at(s.inv, id) < 0 && !(chest && at(s.chest, id) >= 0)).map(([, id]) => id);
  /* null if the things taken off would not fit; otherwise the list of what was missing (the old piece stays on there) */
  function wear(s, set, chest){
    const gone = missing(s, set, chest), was = {equip:{...s.equip}, inv:s.inv.map(x => ({...x})), chest:s.chest.map(x => ({...x}))};
    for (const k of Object.keys(s.equip)) if (s.equip[k] && s.equip[k] !== set.equip[k] && !gone.includes(set.equip[k])) { s.inv.push({id:s.equip[k], n:1}); delete s.equip[k]; }
    for (const [k, id] of Object.entries(set.equip)) {
      if (!id || s.equip[k] === id || gone.includes(id)) continue;
      const from = at(s.inv, id) >= 0 ? s.inv : s.chest; from.splice(at(from, id), 1); s.equip[k] = id;
    }
    /* a piece that stayed on because its replacement is missing must not break the two-hands rule */
    if (s.equip.shield && s.equip.weapon && ITEMS[s.equip.weapon].two) { s.inv.push({id:s.equip.shield, n:1}); delete s.equip.shield; }
    while (chest && R.cells(s) > B.bag && s.chest.length < B.chest) s.chest.push(s.inv.pop());
    if (R.cells(s) > B.bag) { Object.assign(s, was); return null; }
    const ok = a => a.filter(id => knows(s, id));
    Object.assign(s.skills, {first:{...set.first}, others:ok(set.others), pass:ok(set.pass), calm:ok(set.calm)});
    return gone;
  }
  return {SKILLS, freshSkills, freshFight, chosen, cls, kit, knows, has, lacks, firstOf, prepared, setFirst, toggle, learn, trial, canBuy, buyLesson, practice, begin, plan, stops, idle, strikes, hidden, firstStep, lesson, before, taught, block, scrollPower, scrollBlock, hint, move, reply, defend, defendOld, leaving, healer, harm, cost, POTION, finish, watchOf, sign, snapshot, missing, wear};
}
if (typeof module === "object") module.exports = {makeCombat};
