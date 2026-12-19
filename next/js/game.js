"use strict";
/* ================= game logic ================= */
let busy = false;
function gainXp(n){
  if (restLeft() && n > 0) { const b = Math.max(1, Math.round(n * BALANCE.xp.restBonus)); n += b; say("heal", `Отдых в трактире: ещё ${N("+" + b, "deal")} опыта.`); }
  for (const level of R.addXp(state, n)) {
    say("title", `Новый уровень: ${level}!`, {icon:"star", mood:"good"}); snd("level");
    say("heal", `Сила растёт. Здоровье и мана восстановлены, атака ${N("+1","deal")}.`);
    haptic("good");
  }
}
function lootDrop(chanceP, n){
  if (!chance(chanceP)) return;
  const id = P.loot(n, dice);
  if (addItem(id)) { say("loot", `Вы находите: ${IREF(id)}.`); snd("loot"); } else say("warn", `Сумка полна — ${IREF(id)} остаётся лежать.`);
}

function setWeather(key){
  state.wxAge = 0;
  if (state.weather === key) return;
  state.weather = key;
  say("wx", WEATHER[key].start);
}
function rollWeather(){
  const table = wxTable(), keys = Object.keys(table).filter(k => k !== state.weather && (!WEATHER[k].night || state.time === 3));
  if (!keys.length) return;
  let total = keys.reduce((a, k) => a + table[k], 0), r = Math.random() * total;
  for (const k of keys) { r -= table[k]; if (r <= 0) return setWeather(k); }
}
const TIME_MSG = ["Светает. Небо на востоке розовеет, птицы пробуют голоса.", "Солнце поднимается выше. Наступает день.", "Солнце клонится к закату, тени становятся длинными.", "Темнеет. На небе одна за другой проступают звёзды."];
const TIME_UNDER = ["рассвет", "день", "вечер", "ночь"];
/* seasons: a calendar of game days; summer, autumn and winter take turns (spring comes later) */
const SEASONS = [
  {key:"summer", name:"Лето", start:"Снега сходят. Земля снова дышит теплом, по обочинам лезет трава."},
  {key:"autumn", name:"Осень", start:"Листья желтеют и облетают. По утрам над полями стелется туман, а дожди идут всё чаще."},
  {key:"winter", name:"Зима", start:"Ночью ударил мороз, а к утру всё замело. Пришла зима."},
];
const SEASON_DAYS = 5;
const seasonAuto = () => SEASONS[Math.floor((state.stats.days || 0) / SEASON_DAYS) % SEASONS.length];
const season = () => SEASONS.find(x => x.key === state.seasonPick) || seasonAuto();
const winter = () => season().key === "winter";
const seasonDaysLeft = () => SEASON_DAYS - (state.stats.days || 0) % SEASON_DAYS;
/* winter turns rain into snow and storms into blizzards above ground */
function wxTable(L = loc()){
  const t = L.weather; if (L.under || L.key === "tundra") return t;
  if (season().key === "autumn") return {...t, rain:(t.rain || 0) + 1, fog:(t.fog || 0) + 1};
  if (!winter()) return t;
  const o = {}; for (const [k, v] of Object.entries(t)) { const m = k === "rain" ? "snow" : k === "storm" ? "blizzard" : k; o[m] = (o[m] || 0) + v; }
  o.frost = (o.frost || 0) + 1; return o;
}
function seasonTurn(prev){
  const now = season(); if (now.key === prev.key) return;
  say("title", now.name, {icon:now.key === "winter" ? "snow" : now.key === "autumn" ? "cloud" : "sun"}); say("lore", now.start);
  if (!wxTable()[state.weather]) rollWeather();
  bgKey = "";
}
function advanceTime(to, quiet){
  const s = state, prev = s.time;
  s.time = to == null ? (s.time + 1) % 4 : to; s.clock = 0;
  if (s.time === prev) return;
  if (s.time === 0) { const was = season(); s.stats.days++; seasonTurn(was); }
  if (quiet) { if (WEATHER[s.weather].night && s.time !== 3) rollWeather(); return; }
  if (loc().under) say("wx", `Где-то наверху сейчас ${TIME_UNDER[s.time]}. Здесь, внизу, всё так же темно.`);
  else say("wx", TIME_MSG[s.time]);
  if (WEATHER[s.weather].night && s.time !== 3) rollWeather();
}
/* quests: posted on the board in town, rewarded on return */
const KILL_TXT = ["Караванщики боятся ходить, пока они там бродят. Где встретите — неважно.", "Вдова мельника платит за каждого.", "Смотритель просит проредить их: к огню стали подходить слишком близко."];
const EXP_TXT = ["Человек с картами у костра просит осмотреться получше: %n раз, место «%L», рубеж любой.", "Пропал пастух. Поищите следы: %n раз, место «%L», рубеж любой.", "Травница просит приметить, где что растёт: %n раз, место «%L», рубеж любой."];
function makeQuest(){
  const s = state, kind = pick(P.KINDS), L = PLACES[kind], k = R.growth(P.reach(s));
  if (chance(.6)) {
    const key = pick(L.enemies), b = ENEMIES[key], n = rnd(2, 3);
    return {id:s.qid++, type:"kill", key, loc:kind, n, have:0, gold:Math.round((n * b.gold[1] + 16) * k), xp:Math.round(n * b.xp * .8 * k), title:`${b.name} ×${n}`, desc:pick(KILL_TXT)};
  }
  const n = rnd(4, 6);
  return {id:s.qid++, type:"explore", loc:kind, n, have:0, gold:Math.round((14 + n * 5) * k), xp:Math.round(n * 6 * k), title:`Разведка: ${L.name.toLowerCase()}`, desc:pick(EXP_TXT).replace("%n", n).replace("%L", L.name)};
}
function refreshOffers(){
  const s = state, taken = s.quests.map(q => q.title);
  s.offers = [];
  for (let i = 0; i < 12 && s.offers.length < 3; i++) { const q = makeQuest(); if (!taken.includes(q.title) && !s.offers.some(o => o.title === q.title)) s.offers.push(q); }
}
function questProgress(kind, key){
  for (const q of state.quests) {
    if (q.done || q.type !== kind) continue;
    if (kind === "kill" && q.key !== key) continue;
    if (kind === "explore" && q.loc !== state.loc) continue;
    q.have++;
    if (q.have >= q.n) { q.done = true; say("title", `Задание выполнено: ${q.title}`, {icon:"scroll", mood:"good"}); say("lore", "Награда ждёт в главном лагере."); haptic("good"); }
  }
}
function claimQuests(){
  const s = state, done = s.quests.filter(q => q.done);
  if (!done.length) return;
  s.quests = s.quests.filter(q => !q.done);
  for (const q of done) {
    s.gold += q.gold; s.stats.gold += q.gold; s.stats.quests++;
    s.qdone.unshift({title:q.title, desc:q.desc, gold:q.gold, xp:q.xp, loc:q.loc, type:q.type, key:q.key, n:q.n, day:s.stats.days}); s.qdone = s.qdone.slice(0, 30);
    say("loot", `Награда за «${q.title}»: ${N("+" + q.gold, "gold")} золота, ${N("+" + q.xp, "deal")} опыта.`);
    gainXp(q.xp);
  }
}
const CAMP_LINES = ["Вы собираете хворост и высекаете искру. Огонь занимается не сразу, но занимается.", "Вы натягиваете плащ между двух веток и разводите маленький костёр.", "Котелок, кусок чёрствого хлеба и огонь. Больше и не надо."];
const REFLECT = ["Вы смотрите в огонь и пытаетесь вспомнить, откуда вышли. Помните только дорогу.", "Меч лежит рядом. Кем вы были до того, как взяли его в руки?", "Искры уходят в небо и гаснут. Вы считаете их, пока не сбиваетесь.", "Где-то ухает сова. Вы понимаете, что впервые за долгое время никуда не спешите.", "Вы чините ремень сумки и думаете о тех, кто шёл этой тропой до вас.", "В огне трещит сырая ветка. Вы ловите себя на том, что улыбаетесь."];
const RUMORS = ["Хозяин вытирает кружку: «На дороге опять видели дезертиров. Идут молча, глядят в землю».", "Старик у очага бормочет, что на десятом рубеже очаг загорается сам, стоит подойти с угольком.", "Девушка с лютней поёт про деревню, где каждый вечер запирают ворота, а зачем, уже не помнят.", "Караванщик клянётся, что один странник нашёл путь с первого шага, а другой искал его три дня.", "Кто-то за дальним столом говорит: вперёд дорогу не покажет никто. Назад — любой огонь."];
const SHOP = {hp_potion:15, mp_potion:15, bandage:6, wood_shield:25, boots:40, bone_dagger:40, iron_helm:45, hunting_bow:55, greatsword:60, ice_scroll:60};
function sellPrice(id){
  const it = ITEMS[id], k = X.has(state, "haggle") ? BALANCE.calm.haggle : 1;
  if (SHOP[id]) return Math.max(2, Math.round(SHOP[id] / 2 * k));
  return Math.max(3, Math.round(((it.atk || 0) * 5 + (it.def || 0) * 5 + (it.mp || 0) * .6 + (it.crit || 0) * 80 + (it.flee || 0) * 40 + (it.block || 0) * 60) * k));
}
const ACTIONS = {
  camp(){
    const s = state, early = s.sinceCamp < 3, h = early ? 0 : Math.round(maxHp() * .15);
    s.mode = "camp"; s.reflected = false; if (!early) { s.sinceCamp = 0; s.slept = false; } s.stats.camps++; snd("camp");
    s.hp = Math.min(maxHp(), s.hp + h);
    say("title", "Привал", {icon:"fire"});
    say("lore", pick(CAMP_LINES));
    if (h) say("heal", `Тепло огня возвращает силы: ${N("+" + h, "heal")} здоровья.`);
    else say("lore", "Угли от прошлого костра ещё тёплые. Отдых будет коротким.");
    commit();
  },
  rest(){ showRest("camp"); },
  wake(){ restWake(true); },
  reflect(){
    const s = state, m = Math.min(8, maxMp() - s.mp);
    s.reflected = true; s.mp += m;
    const thought = pick(REFLECT); say("lore", thought);
    if (!s.thoughts.includes(thought)) s.thoughts.push(thought);
    if (m) say("magic", `Мысли проясняются: ${N("+" + m, "mana")} маны.`);
    commit();
  },
  breakcamp(){ state.mode = "explore"; say("lore", "Вы затаптываете угли и закидываете сумку на плечо."); commit(); },
  lantern(){ showLantern(); },
  board(){ showBoard(true); },
  shop(){ showShop(); },
  tavern(){
    const s = state; s.inn = true; snd("door");
    say("title", "Трактир «Кочерга»", {icon:"moon"});
    say("lore", "Пахнет пивом, мокрой шерстью и луковой похлёбкой. В очаге трещат поленья, у огня дремлет собака. Хозяин кивает вам из-за стойки." + (winter() ? " В углу стоит ёлка в огоньках, над очагом висит еловый венок: здесь ждут праздника." : ""));
    commit();
  },
  rumor(){ say("lore", pick(RUMORS)); commit(); },
  leaveInn(){ state.inn = false; snd("door"); say("lore", "Вы толкаете тяжёлую дверь и выходите на улицу. Голоса и тепло остаются за спиной."); commit(); },
  room(){ showRest("inn"); },

  revive(){
    const s = state, lost = P.fall(s);
    s.hp = Math.round(maxHp() * .5); s.mp = Math.round(maxMp() * .5); s.mode = "explore"; s.weather = "overcast";
    say("sys", loc().name); snd("heal");
    say("heal", `Вас нашли по свету фонаря и донесли до главного огня. Рекорд и вещи при вас, а кошелёк стал легче: ${N("−" + lost, "gold")} золота.`);
    advanceTime(0); claimQuests(); refreshOffers();
    commit();
  },
};
function useItem(id){
  const it = ITEMS[id], s = state;
  if (it.use === "learn") {
    if (s.spells.includes(it.spell)) { say("lore", `Вы уже знаете «${SPELLS[it.spell].name}». Свиток бесполезен.`); commit(); return; }
    takeItem(id); s.spells.push(it.spell); snd("ice");
    say("magic", `Руны вспыхивают и гаснут. Вы выучили заклинание «${SPELLS[it.spell].name}». Поставить его на боевое место можно у огня, в «Подготовке».`);
    haptic("good"); commit(); return;
  }
  if (s.mode === "combat") return fight("drink:" + id);
  tellDrink(id, R.drink(s, id).n); commit();
}
function tellDrink(id, n){
  const it = ITEMS[id]; snd("drink");
  if (it.use === "heal") { fxHeal(); pop("hero", "+" + n, "heal"); say("heal", `Вы выпиваете ${IREF(id)}: ${N("+" + n, "heal")} здоровья.`); }
  if (it.use === "mana") { pop("hero", "+" + n, "mana"); say("magic", `Вы выпиваете ${IREF(id)}: ${N("+" + n, "mana")} маны.`); }
}
function equip(invIdx){
  const was = X.kit(state), {id, prev, off} = R.equip(state, invIdx);
  say("deal", `Вы надеваете ${IREF(id)}${prev ? ` вместо: ${IREF(prev)}` : ""}.`);
  if (off) say("lore", off.slot === "shield" ? `Это оружие держат двумя руками — ${IREF(off.id)} отправляется в сумку.` : `Со щитом такое оружие не удержать — ${IREF(off.id)} отправляется в сумку.`);
  tellGrip(was);
  commit();
}
/* another grip brings its own first technique */
function tellGrip(was){
  const k = X.kit(state), id = X.firstOf(state); if (k === was || !id) return;
  say("lore", `${KITS[k]}: первым приёмом становится «${TECH[id].name}».`);
}
function unequip(slot){
  const was = X.kit(state);
  const id = R.unequip(state, slot);
  if (id) say("deal", `Вы снимаете ${IREF(id)}.`); else say("warn", "Сумка полна — снять не получится.");
  tellGrip(was); commit();
}
