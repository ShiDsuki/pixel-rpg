"use strict";
/* The whole game as one function: act(state, command, now, dice). It checks that the command is allowed, changes the
   state and returns what the screen has to show. The same file runs in the browser (a game without a server) and on the
   server, where the clock and the dice cannot be touched by the player.

   A command is {k:"name", ...arguments}. The answer is {ok, state, cues}. A cue is [name, ...arguments]:
     ["say", t, h, extra]     a line of the log (already added to state.log)
     ["beat", patch, ms]      show the state as it is in "patch", then wait: the enemy answers after a pause
     anything else            an effect with that name in js/play.js; it changes nothing */
function makeWorld({R, X, P, ITEMS, SPELLS, ENEMIES, WEATHER, PLACES, ASKS, DENS, HAVENS, SIGNS, KITS, NOTES, TECH, PASS, CALM, WATCH = {}, GROUNDS = {}, B}, opts = {}){
  let s, now, d, out; /* the hero, the time, the dice and the cues of the command being carried out */
  let when = 0; /* the moment the thing being told has really happened (0 = now): what came due with the game closed keeps its own time */
  const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);

  /* --- telling --- */
  const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  const N = (v, k = "hurt") => `<b class="n n-${k}">${v}</b>`, IREF = id => `<span class="item-ref">${ITEMS[id].name}</span>`, SREF = (id, txt) => `<span data-skill="${id}">${txt || X.SKILLS[id].name}</span>`, /* a press on it opens the description */ g = (e, m, f) => e.f === 2 ? f.replace(/а$/, "о") : e.f ? f : m;
  const fx = (...a) => { out.push(a); }, snd = k => fx("snd", k), haptic = k => fx("haptic", k), pop = (...a) => fx("pop", ...a);
  function say(t, h, extra){ const m = {t, h, at:Math.round(when && when < now ? when : now), ...(extra || {})}; (t === "chat" ? s.chat : s.log).push(m); fx("say", m); }
  const SHOWN = ["hp", "mp", "gold", "mode", "enemy", "fight", "defending", "inv", "pouch", "belt", "loc", "place", "act", "ask", "haven", "sleeping", "restHours", "night", "time", "clock", "weather"];
  const beat = ms => fx("beat", JSON.parse(JSON.stringify(Object.fromEntries(SHOWN.map(k => [k, s[k] ?? null])))), ms);

  /* --- the calendar, the weather, prices: also asked by the screen, so the hero is an argument --- */
  const land = h => { const f = P.haven(h); return f ? HAVENS[f.kind] : PLACES[h.loc] || PLACES.camp; };
  /* where the hero is: a place, a settlement under its own name or a side dungeon */
  const loc = (h = s) => { const f = P.haven(h); return P.inside(h) ? DENS[h.place.den.id] : f ? {...HAVENS[f.kind], name:f.name} : land(h); };
  const HSTART = [5, 11, 17, 23], gameHour = h => (HSTART[h.time || 0] + Math.min(5, h.clock || 0)) % 24;
  const SEASONS = [
    {key:"summer", name:"Лето", start:"Снега сходят. Земля снова дышит теплом, по обочинам лезет трава."},
    {key:"autumn", name:"Осень", start:"Листья желтеют и облетают. По утрам над полями стелется туман, а дожди идут всё чаще."},
    {key:"winter", name:"Зима", start:"Ночью ударил мороз, а к утру всё замело. Пришла зима."},
  ];
  const SEASON_DAYS = 5;
  const season = h => SEASONS.find(x => x.key === h.seasonPick) || SEASONS[Math.floor((h.stats && h.stats.days || 0) / SEASON_DAYS) % SEASONS.length];
  const winter = h => season(h).key === "winter", daysLeft = h => SEASON_DAYS - (h.stats.days || 0) % SEASON_DAYS;
  /* winter turns rain into snow and storms into blizzards above ground */
  function wxTable(h, L = land(h)){
    const t = L.weather; 
    if (season(h).key === "autumn") return {...t, rain:(t.rain || 0) + 1, fog:(t.fog || 0) + 1};
    if (!winter(h)) return t;
    const o = {}; for (const [k, v] of Object.entries(t)) { const m = k === "rain" ? "snow" : k === "storm" ? "blizzard" : k; o[m] = (o[m] || 0) + v; }
    o.frost = (o.frost || 0) + 1; return o;
  }
  const SHOP = {hp_potion:15, mp_potion:15, bandage:6, roast_meat:8, wood_shield:25, boots:40, bone_dagger:40, iron_helm:45, hunting_bow:55, greatsword:60, cast_fire:30, cast_ice:30, cast_heal:30, ice_scroll:60};
  function sellPrice(h, id){
    const it = ITEMS[id], k = X.has(h, "haggle") ? B.calm.haggle : 1;
    if (it.price) return Math.max(1, Math.round(it.price * k));
    if (own(SHOP, id)) return Math.max(2, Math.round(SHOP[id] / 2 * k));
    return Math.max(3, Math.round(((it.atk || 0) * 5 + (it.def || 0) * 5 + (it.mp || 0) * .6 + (it.crit || 0) * 80 + (it.flee || 0) * 40 + (it.block || 0) * 60) * k));
  }
  const REST_AT = [
    {h:5, name:"До рассвета", wake:"Рассвет", icon:"sun", line:"Вы просыпаетесь с первыми лучами. Небо на востоке светлеет."},
    {h:11, name:"До полудня", wake:"Полдень", icon:"sun", line:"Вы просыпаетесь, когда солнце уже стоит высоко."},
    {h:17, name:"До заката", wake:"Закат", icon:"moon", line:"Вы просыпаетесь, когда солнце клонится к закату и тени становятся длинными."},
    {h:23, name:"До полуночи", wake:"Полночь", icon:"moon", line:"Вы просыпаетесь посреди ночи. Вокруг тихо, только где-то далеко ухает сова."},
  ];
  const REST_HEAL = {inn:.15, main:.15, haven:.13, camp:.1}; /* share of max health and mana restored per hour */
  const SLEEP_HOUR = 380, SLEEP_FIRST = 700, SLEEP_AHEAD = 5000;      /* real milliseconds of one game hour asleep */
  const C = B.camp, stepOf = h => h.sleepStep || SLEEP_HOUR; /* a sleep begun before the camp was reworked keeps its old pace */
  const hoursUntil = (h, to) => (to - gameHour(h) + 24) % 24 || 24, innPrice = hrs => 6 + Math.ceil(hrs / 3);
  const restWhere = h => h.inn ? "inn" : h.mode === "camp" ? "camp" : loc(h).main && h.mode === "explore" ? "main" : P.haven(h) ? "haven" : null;
  const gainOf = (h, bar, n) => { const top = bar === "hp" ? R.maxHp(h) : R.maxMp(h); return Math.min(top, h[bar] + Math.ceil(top * REST_HEAL.camp) * n); };
  /* game hours of sleep by the fire until both bars are full (0 = nothing to restore) */
  const napFull = h => Math.max(Math.ceil((R.maxHp(h) - h.hp) / Math.ceil(R.maxHp(h) * REST_HEAL.camp)), Math.ceil((R.maxMp(h) - h.mp) / Math.ceil(R.maxMp(h) * REST_HEAL.camp)), 0);
  /* what so many hours by the fire promise. The clock is walked exactly as sleepHour() walks it, only without dice */
  const napStep = (h, fed) => (fed ? C.fed : C.hour) / (h.test && h.test.speed || 1), MEAL = Object.keys(ITEMS).find(id => ITEMS[id].meal);
  function nap(h, hrs, fed){
    let t = h.time || 0, c = h.clock || 0, calm = 1; for (let i = 0; i < hrs; i++) { if (++c >= 6) { c = 0; t = (t + 1) % 4; } calm *= 1 - (t === 3 ? C.night : C.day); }
    return {hrs, to:(gameHour(h) + hrs) % 24, ms:hrs * napStep(h, fed), hp:gainOf(h, "hp", hrs), mp:gainOf(h, "mp", hrs), risk:1 - calm};
  }
  /* what a brew by the fire would give now: 0 = nothing to restore */
  const brewGain = h => Math.min(B.brew.mana, R.maxMp(h) - h.mp);
  /* the hour of the day after n attempts: an attempt is one hour of the world; days = midnights passed */
  const huntTo = (h, n) => ({hour:(gameHour(h) + n) % 24, days:Math.floor((gameHour(h) + n) / 24)});
  const idle = h => !h.sleeping && !h.act && !h.ask;
  const inTown = h => idle(h) && h.mode === "explore" && !!loc(h).main && !h.inn;
  /* what the traders ask where the hero is now (null = nobody to trade with) */
  const shopAt = h => inTown(h) ? SHOP : idle(h) && h.mode === "explore" && P.haven(h) ? loc(h).shop : null;
  const smithAt = h => inTown(h) || !!shopAt(h) && !!loc(h).smith;
  const healPrice = h => { const f = P.haven(h), a = shopAt(h) && loc(h).heal; return a && (h.hp < R.maxHp(h) || h.mp < R.maxMp(h)) ? Math.round(a * R.growth(f.frontier)) : 0; };
  const byFire = h => !h.sleeping && !h.act && (h.mode === "camp" || h.mode === "explore" && (!!loc(h).main || !!P.haven(h)) && !h.inn);

  function setWeather(key){ s.wxAge = 0; if (s.weather === key) return; s.weather = key; if (!P.inside(s)) say("wx", WEATHER[key].start); }
  function rollWeather(){
    const table = wxTable(s), keys = Object.keys(table).filter(k => k !== s.weather && (!WEATHER[k].night || s.time === 3)); if (!keys.length) return;
    let r = d.roll() * keys.reduce((a, k) => a + table[k], 0);
    for (const k of keys) { r -= table[k]; if (r <= 0) return setWeather(k); }
  }
  const TIME_MSG = ["Светает. Небо на востоке розовеет, птицы пробуют голоса.", "Солнце поднимается выше. Наступает день.", "Солнце клонится к закату, тени становятся длинными.", "Темнеет. На небе одна за другой проступают звёзды."];
  function seasonTurn(prev){
    const n = season(s); if (n.key === prev.key) return;
    say("title", n.name, {icon:n.key === "winter" ? "snow" : n.key === "autumn" ? "cloud" : "sun"}); say("lore", n.start);
    if (!wxTable(s)[s.weather]) rollWeather();
  }
  function advanceTime(to, quiet){
    const prev = s.time; s.time = to == null ? (s.time + 1) % 4 : to; s.clock = 0;
    if (s.time === prev) return;
    if (s.time === 0) { const was = season(s); s.stats.days++; seasonTurn(was); }
    if (!quiet && !P.inside(s)) say("wx", TIME_MSG[s.time]);
    if (WEATHER[s.weather].night && s.time !== 3) rollWeather();
  }

  /* --- experience, finds, deeds --- */
  const restLeft = () => Math.max(0, (s.restUntil || 0) - now);
  function gainXp(n){
    if (restLeft() && n > 0) { const b = Math.max(1, Math.round(n * B.xp.restBonus)); n += b; say("heal", `Отдых в трактире: ещё ${N("+" + b, "deal")} опыта.`); }
    for (const level of R.addXp(s, n)) {
      say("title", `Новый уровень: ${level}!`, {icon:"star", mood:"good"}); snd("level");
      say("heal", `Сила растёт. Здоровье и мана восстановлены, атака ${N("+1", "deal")}.`); haptic("good");
    }
  }
  function tellLearned(ids){
    for (const id of ids) { const t = X.SKILLS[id]; say("title", `Вы освоили: ${SREF(id)}`, {icon:t.icon, mood:"good"}); say("lore", `${t.desc} Выбрать можно у огня, в «Подготовке».`); snd("level"); haptic("good"); }
  }
  const ACH = [
    {id:"step", icon:"torch", name:"Первый шаг", desc:"Осмотреться за пределами лагеря", pts:5, test:h => h.stats.steps >= 1},
    {id:"blood", icon:"swords", name:"Первая кровь", desc:"Победить первого врага", pts:5, test:h => h.stats.kills >= 1},
    {id:"fire", icon:"fire", name:"Огонь в ночи", desc:"Разбить первый лагерь", pts:5, test:h => h.stats.camps >= 1},
    {id:"think", icon:"flame", name:"Тихие мысли", desc:"Записать три мысли у костра", pts:10, test:h => h.thoughts.length >= 3},
    {id:"hands", icon:"scroll", name:"Нужные руки", desc:"Выполнить пять заданий", pts:10, test:h => h.stats.quests >= 5},
    {id:"hunt", icon:"claw", name:"Охотник", desc:"Победить двадцать пять врагов", pts:10, test:h => h.stats.kills >= 25},
    {id:"lore", icon:"skull", name:"Знаток тварей", desc:"Встретить четыре разных существа", pts:10, test:h => Object.keys(h.seen).length >= 4},
    {id:"week", icon:"moon", name:"Неделя в пути", desc:"Провести в дороге семь дней", pts:10, test:h => h.stats.days >= 7},
    {id:"deep", icon:"torch", name:"Ниже земли", desc:"Пройти подземелье до конца", pts:10, test:h => (h.stats.dens || 0) >= 1},
    {id:"kin", icon:"fire", name:"Родственный огонь", desc:"Научить фонарь помнить чужой очаг", pts:10, test:h => h.fires.length >= 1},
    {id:"hearth", icon:"fire", name:"Свой огонь", desc:"Дойти до первого путевого очага", pts:15, test:h => h.record >= 10},
  ];
  function init(h){
    h.seen = h.seen || {}; h.kills = h.kills || {}; h.thoughts = h.thoughts || []; h.qdone = h.qdone || []; h.ach = h.ach || {}; h.log = h.log || []; h.chat = h.chat || []; h.fires = h.fires || []; h.signs = h.signs || {}; h.haven = h.haven || 0;
    h.stats = Object.assign({steps:0, kills:0, gold:0, quests:0, camps:0, dens:0, days:1}, h.stats || {});
  }

  /* --- quests: posted on the board in the camp, rewarded on return --- */
  const KILL_TXT = ["Караванщики боятся ходить, пока они там бродят. Где встретите — неважно.", "Вдова мельника платит за каждого.", "Смотритель просит проредить их: к огню стали подходить слишком близко."];
  const EXP_TXT = ["Человек с картами у костра просит осмотреться получше: %n раз, место «%L», верста любая.", "Пропал пастух. Поищите следы: %n раз, место «%L», верста любая.", "Травница просит приметить, где что растёт: %n раз, место «%L», верста любая."];
  function makeQuest(){
    const kind = d.pick(P.kinds(P.reach(s))), L = PLACES[kind], k = R.growth(P.reach(s));
    if (d.chance(.6)) {
      const key = R.pickFoe(L.enemies, P.reach(s), d), b = ENEMIES[key], n = d.rnd(2, 3);
      return {id:s.qid++, type:"kill", key, loc:kind, n, have:0, gold:Math.round((n * b.gold[1] + 16) * k), xp:Math.round(n * b.xp * .8 * k), title:`${b.name} ×${n}`, desc:d.pick(KILL_TXT)};
    }
    const n = d.rnd(4, 6);
    return {id:s.qid++, type:"explore", loc:kind, n, have:0, gold:Math.round((14 + n * 5) * k), xp:Math.round(n * 6 * k), title:`Осмотреть место: ${L.name.toLowerCase()}`, desc:d.pick(EXP_TXT).replace("%n", n).replace("%L", L.name)};
  }
  function refreshOffers(){
    const taken = s.quests.map(q => q.title); s.offers = [];
    for (let i = 0; i < 12 && s.offers.length < 3; i++) { const q = makeQuest(); if (!taken.includes(q.title) && !s.offers.some(o => o.title === q.title)) s.offers.push(q); }
  }
  function questProgress(kind, key){
    for (const q of s.quests) {
      if (q.done || q.type !== kind || kind === "kill" && q.key !== key || kind === "explore" && q.loc !== s.loc) continue;
      if (++q.have >= q.n) { q.done = true; say("title", `Задание выполнено: ${q.title}`, {icon:"scroll", mood:"good"}); say("lore", "Награда ждёт в главном лагере."); haptic("good"); }
    }
  }
  function claimQuests(){
    const done = s.quests.filter(q => q.done); if (!done.length) return;
    s.quests = s.quests.filter(q => !q.done);
    for (const q of done) {
      s.gold += q.gold; s.stats.gold += q.gold; s.stats.quests++;
      s.qdone = [{title:q.title, desc:q.desc, gold:q.gold, xp:q.xp, loc:q.loc, type:q.type, key:q.key, n:q.n, day:s.stats.days}, ...s.qdone].slice(0, 30);
      say("loot", `Награда за «${q.title}»: ${N("+" + q.gold, "gold")} золота, ${N("+" + q.xp, "deal")} опыта.`); gainXp(q.xp);
    }
  }

  /* --- the fight: core/combat.js decides, here it is told --- */
  function startCombat(key, n, o = {}){
    const b = ENEMIES[key]; s.seen[key] = 1; fx("endTrip"); fx("toScene");
    X.begin(s, key, n || (s.place ? s.place.frontier : P.reach(s)), d, o);
    s.enemy.uid = now; snd("combat");
    if (o.hurt) s.enemy.hp = Math.max(1, s.enemy.hp - Math.round(s.enemy.max * o.hurt)); if (o.errand) s.enemy.errand = o.errand;
    say("title", b.boss ? "Последний бой" : b.elite ? "Сильный враг!" : "Бой начался!", {icon:"swords", mood:"bad"}); if (!o.first) say("lore", b.intro);
    if (o.near) say("lore", o.near);
    if (o.surprise) say("warn", "Вас застали врасплох! Враг бьёт первым.");
    if (o.first) say("lore", "Враг не ждал нападения и открыт. Первый удар ваш, и он будет сильнее.");
    if (!s.toldFight) { s.toldFight = true; say("lore", "Над кнопками видно, что готовит враг. От тяжёлого удара лучше закрыться или отскочить, рывок и замах можно сорвать."); }
    if (b.ranged && !s.toldAim) { s.toldAim = true; say("lore", "Стрелок целится один ход, а бьёт следующим. Подойдите вплотную, пока он целится, или встретьте выстрел защитой."); }
    haptic("hit"); if (o.surprise) foeAnswer();
  }
  const showHurt = n => fx("hurt", n), showFoeHurt = (n, crit, delay) => fx("foeHurt", n, !!crit, delay || 0);
  const hurtPlayer = n => { R.damageHero(s, n); showHurt(n); };
  const tellFalter = e => say("warn", `${e.name} ${g(e, "дрогнул", "дрогнула")}, но продолжает атаку!`);
  const BLOW = {sword:"Вы рубите мечом", dagger:"Вы бьёте кинжалом", axe:"Вы обрушиваете секиру", great:"Вы бьёте двуручным мечом с плеча", bow:"Стрела находит цель"};
  const TECH_BLOW = {
    feint:`${SREF("feint")}: вы показываете удар с одной стороны и бьёте с другой`, rim:`Вы бьёте ${SREF("rim", "кромкой щита")}`, halfsword:`${SREF("halfsword")}: короткий точный удар в сочленение`, slash:`${SREF("slash")}: кинжал чертит по ноге врага`,
    rend:`${SREF("rend")}: вы режете с оттягом`, gap:`${SREF("gap")}: короткий точный выпад`, aim:`${SREF("aim")}: вы задерживаете дыхание и спускаете тетиву`, legshot:`${SREF("legshot")} находит цель`, counter:"И тут же отвечаете",
  };
  function tellStrike(v, e){
    const lead = TECH_BLOW[v.tech] || (v.bow && v.far ? "Вы стреляете издали" : BLOW[s.equip.weapon && ITEMS[s.equip.weapon].vis] || "Вы бьёте кулаком");
    say("deal", `${v.crit ? v.bow ? "Меткий выстрел! " : "Сокрушительный удар! " : ""}${lead}. ${e.name} получает ${N(v.dmg, "deal")} урона.${v.heavy ? " Замах удался." : ""}${v.shut ? " Поднятая защита приняла половину удара." : ""}${v.bare ? " Враг был открыт." : ""}${v.by.length ? ` Помог навык: ${v.by.map(id => `«${PASS[id].name}»`).join(", ")}.` : ""}`);
    haptic("hit"); fx("strike", v.dmg, v.crit, v.bow, v.tech === "counter" ? 260 : 0); if (v.falters) tellFalter(e);
  }
  function tellSpell(v, e){
    const note = v.mod > 1 ? " Погода усиливает чары." : v.mod < 1 ? " Погода гасит часть силы." : ""; fx("cast", v.id); snd(v.id);
    const what = id => v.scroll ? `${IREF(v.scroll)} вспыхивает и рассыпается в руках` : SREF(id);
    if (v.id === "heal") { pop("hero", "+" + v.heal, "heal"); say("heal", `${what("heal")}: тёплый свет окутывает раны. ${N("+" + v.heal, "heal")} здоровья.${note}`); return haptic("good"); }
    if (v.id === "fire") { say("magic", `${v.scroll ? `${what()}: огонь срывается с пальцев` : `${SREF("fire")} срывается с пальцев`}. ${e.name} получает ${N(v.dmg, "deal")} урона.${note}`); showFoeHurt(v.dmg, false, 400); }
    if (v.id === "ice") { say("magic", `${what("ice")}: иней бежит по земле. ${e.name} получает ${N(v.dmg, "deal")} урона${v.held ? ` и ${v.held === "rush" ? "замирает посреди рывка" : v.scroll ? "теряет ход" : "не может подойти"}` : ""}.${note}`); showFoeHurt(v.dmg, false, 440); }
    haptic("hit"); if (v.falters) tellFalter(e);
  }
  function tellDrink(id, n){
    const it = ITEMS[id]; snd("drink");
    if (it.use === "heal") { fx("glow"); pop("hero", "+" + n, "heal"); say("heal", `Вы выпиваете ${IREF(id)}: ${N("+" + n, "heal")} здоровья.`); }
    if (it.use === "mana") { pop("hero", "+" + n, "mana"); say("magic", `Вы выпиваете ${IREF(id)}: ${N("+" + n, "mana")} маны.`); }
  }
  const TELL = {
    strike:tellStrike, spell:tellSpell,
    miss:(v, e) => {
      say("wx", v.why === "back" ? "Удар рассекает воздух там, где вы только что стояли." : v.why === "dodge" ? `Вы уходите в сторону. ${e.name} промахивается.${v.by ? ` Помог навык: «${PASS[v.by].name}».` : ""}` : `${e.name} бьёт наугад: ${s.weather === "fog" ? "туман" : "метель"} скрывает вас. Промах!`);
      pop("hero", "Промах", "deal", true); snd("whoosh");
    },
    raise:v => { snd("guard"); say("deal", v.shield ? "Вы поднимаете щит и ждёте удара." : "Вы закрываетесь и ждёте удара."); },
    bulwark:() => { snd("guard"); say("deal", `${SREF("bulwark")}: вы уходите за щит целиком.`); },
    deflectReady:() => { snd("guard"); say("deal", `${SREF("deflect")}: вы выставляете клинок и ловите движение врага.`); },
    windup:() => { snd("guard"); say("deal", `${SREF("windup")}: вы заносите оружие. Следующий удар будет сокрушительным.`); },
    wound:() => say("deal", "Рана кровоточит."),
    stop:(v, e) => say("deal", {heavy:`Замах сорван! ${e.name} теряет ход.`, rush:`Рывок остановлен! ${e.name} теряет ход.`, aim:`Прицел сбит! ${e.name} теряет ход.`, close:v.met ? `${e.name} натыкается на щит и теряет ход.` : `${e.name} не может подойти.`}[v.plan]),
    ready:v => say("deal", `«${PASS[v.id].name}»: ${v.id === "riposte" ? "ответный" : "следующий"} удар сильнее на ${Math.round((v.k - 1) * 100)}%.`),
    back:() => { snd("whoosh"); say("deal", `${SREF("stepback")}: вы разрываете расстояние.`); },
    bandage:v => { fx("glow"); snd("heal"); pop("hero", "+" + v.n, "heal"); say("heal", `${SREF("bandage")}: вы стягиваете рану бинтом. ${N("+" + v.n, "heal")} здоровья.`); },
    marked:() => say("wx", `${SREF("listen")}: вы замираете. Шаги, дыхание, хруст ветки. Теперь ясно, где враг.`),
    drink:v => tellDrink(v.id, v.n),
    caught:() => say("warn", "Сбежать не вышло!"),
    fled:v => { snd("whoosh"); say("lore", `Вы скрываетесь${{fog:" в тумане", blizzard:" в метели"}[s.weather] || s.time === 3 && " в темноте" || ""}. ${v.name} теряет вас из виду.`); },
    frozen:(v, e) => say("magic", `${e.name} ${g(e, "скован", "скована")} льдом и пропускает ход.`),
    foeRest:(v, e) => say("lore", `${e.name} медлит.`),
    foeAim:(v, e) => say("warn", `${e.name} целится.`),
    foeDrop:(v, e) => say("deal", `Вы уже рядом, и ${e.name} не успевает прицелиться.`),
    foeGuard:(v, e) => say("lore", `${e.name} закрывается и выжидает.`),
    close:(v, e) => say("warn", `${e.name} подходит вплотную.`),
    foeWait:(v, e) => say("lore", `${e.name} топчется рядом, выбирая момент.`),
    parry:(v, e) => { say("deal", `${e.name} ${v.verb}, но клинок отводит удар в сторону.`); pop("hero", "Парирование", "deal", true); snd("block"); },
    block:(v, e) => { say("deal", `${e.name} ${v.verb}, но щит принимает удар целиком!`); pop("hero", "Блок", "deal", true); haptic("hit"); snd("block"); },
    guard:(v, e) => { snd("block"); say("hurt", `${v.shield ? "Щит" : "Защита"} смягчает удар: ${e.name} ${v.verb} — ${N(v.dmg)} урона.${v.soft ? " Рана сбила врагу рывок." : ""}`); showHurt(v.dmg); },
    hit:(v, e) => { say("hurt", `${v.through ? SREF("deflect") + " не удержал. " : ""}${{heavy:"Тяжёлый удар! ", rush:"Рывок! ", shot:"Выстрел! "}[v.plan] || ""}${e.name} ${v.verb} — ${N(v.dmg)} урона!${v.soft ? " Рана сбила врагу рывок." : ""}`); showHurt(v.dmg); },
    windupLost:() => say("warn", "Удар сбил ваш замах."),
    grit:v => { fx("glow"); pop("hero", "+" + v.n, "heal"); say("heal", `${SREF("grit")}! ${N("+" + v.n, "heal")} здоровья.`); },
    bleed:(v, e) => { say("deal", `${e.name} теряет кровь: ${N(v.dmg, "deal")} урона.`); pop("foe", String(v.dmg), "deal", true, 250); },
    open:v => { say("deal", `Рана раскрывается на бегу: ${N(v.dmg, "deal")} урона!`); showFoeHurt(v.dmg, true, 150); },
  };
  const tellAll = (ev, e) => ev.forEach(v => TELL[v.t](v, e));
  function fight(what, self){
    if (s.fight && s.fight.raid) s.fight.self = !!self;
    const e = s.enemy, was = s.mode === "combat" && e ? X.before(s) : null, ev = X.move(s, what, d); if (!ev) return false;
    tellAll(ev, e); if (s.mode === "combat") foeAnswer(ev); if (was && !self) X.taught(s, what, was, ev); if (s.mode === "explore") tellNight(`Удалось уйти. Стоянка свёрнута${s.place && s.place.found ? ", найденный путь сохранён" : ""}.`); if (ev.some(x => x.t === "fled")) tellScare(); return true;
  }
  /* --- an attack on the sleeping camp ---
     s.night = {start, hp, mp, style, potions} while the hero sleeps; and once somebody has come: {at, hrs, hp1, mp1, bag, foe, auto, next, mine, own}.
     style and potions are what was chosen before this sleep (absent = it began before the choice existed); drunk, flee, step, idle and mana
     count the hero's own moves only and live as long as the night does, whoever is in charge;
     auto = the hero defends himself; next = the moment of his next move, or the end of the player's time to answer */
  const raid = h => h.mode === "combat" && h.night && h.night.at ? h.night : null;
  const supplies = () => Object.fromEntries(s.inv.filter(x => x.id === "bandage" || /^(heal|mana|cast)$/.test(ITEMS[x.id].use)).map(x => [x.id, R.count(s, x.id)]));
  /* who may come to a fire at night: local enemies, but not those who never leave their spot and not the mighty ones */
  const guests = L => L.night || L.enemies.filter(k => !ENEMIES[k].still && !ENEMIES[k].elite && !ENEMIES[k].boss);
  function startRaid(at){
    const L = loc(), late = now - at > C.late; /* the game was closed: nobody is there to answer */
    Object.assign(s.night, {at, hrs:s.restHours, hp1:s.hp, mp1:s.mp, bag:supplies(), drunk:0, flee:0, mana:0, idle:0, auto:late, next:at + (late ? C.turn : C.answer), mine:0, own:0}); s.sleeping = 0; s.restHours = 0;
    say("warn", "Сквозь сон вы слышите хруст ветки. Кто-то вышел к вашему огню!");
    const foe = R.pickFoe(guests(L), s.place ? s.place.frontier : 1, d); s.night.foe = ENEMIES[foe].name;
    startCombat(foe, 0, {surprise:!X.has(s, "sleeper"), raid:true});
    if (late && raid(s)) say("lore", selfLine()); return late;
  }
  const upTo = k => k ? `до ${k} ${k > 1 ? "зелий" : "зелья"} за сон` : "без зелий";
  const selfLine = () => { const n = s.night; return n.style ? `Вы не отвечаете, и герой защищается сам. ${WATCH[n.style].name}, ${upTo(n.potions)}.` : "Вы не отвечаете, и герой защищается сам: осторожно, без зелий и бинтов."; };
  /* what a move costs is written down before it is made: the fight may end with it */
  function ownMove(){
    const n = s.night; if (!n.auto) { n.auto = true; say("lore", selfLine()); }
    n.own++; n.next += C.turn; if (!n.style) return fight(X.defendOld(s), true);
    const what = X.defend(s, n), was = {...n}, out = X.leaving(s, n), spell = SPELLS[what.slice(5)];
    if (what.startsWith("drink:")) n.drunk++; if (what === "flee") n.flee++; if (spell) n.mana += spell.cost; if (out && what === "tech:stepback") n.step = true;
    if (!fight(what, true)) { Object.assign(n, was); return fight("attack", true); }
    if (s.fight) n.idle = (/^(guard|flee)$/.test(what) || what === "tech:bulwark") && s.fight.next <= 1 ? (n.idle || 0) + 1 : 0;
  }
  /* the player's move; while the hero defends himself, the player first has to take over */
  function manual(what){
    const n = raid(s); if (n && n.auto) return false; if (n) n.mine++;
    if (!fight(what)) { if (n) n.mine--; return false; } if (n) n.next = now + C.think; return true;
  }
  function tellNight(end){
    const n = s.night; s.night = null; if (!n || !n.at) return;
    const left = supplies(), used = Object.keys(n.bag).filter(id => n.bag[id] > (left[id] || 0)).map(id => `${low(ITEMS[id].name)} ×${n.bag[id] - (left[id] || 0)}`);
    say("sys", "Нападение на привал");
    const potions = X.POTION in n.bag ? n.bag[X.POTION] - (left[X.POTION] || 0) : 0, drunk = n.drunk || 0, rest = used.filter(x => !x.startsWith(low(ITEMS[X.POTION].name)));
    const turns = R.turns;
    say("lore", `К костру вышел враг: ${low(n.foe || "незнакомец")}. Вы спали ${n.hrs} ч и восстановили ${N(n.hp1 - n.hp, "heal")} здоровья${n.mp1 > n.mp ? ` и ${N(n.mp1 - n.mp, "mana")} маны` : ""}.`);
    say("lore", [n.style ? WATCH[n.style].name : "Осторожно", n.own || n.mine ? [n.own && turns(n.own) + " героя", n.mine && turns(n.mine).replace(" ", n.mine % 10 === 1 && n.mine % 100 !== 11 ? " ваш " : " ваших ")].filter(Boolean).join(", ") : "ответить никто не успел", n.mana && `герой потратил ${n.mana} маны`].filter(Boolean).join(" · ") + ".");
    say("lore", `${n.potions ? `Герой сам выпил зелий: ${drunk} из ${n.potions}.` : "Сам герой предметов не тратил."}${potions > drunk ? ` Вы выпили сами: ${potions - drunk}.` : ""}${rest.length ? ` Вы потратили: ${rest.join(", ")}.` : ""} ${end}`);
  }
  const low = t => t[0].toLowerCase() + t.slice(1);
  /* the hero has moved: the enemy falls or answers. Both halves of the round are settled in one command */
  function foeAnswer(seen = []){
    const e = s.enemy;
    if (e.hp <= 0) { beat(s.equip.weapon && ITEMS[s.equip.weapon].vis === "bow" ? 570 : 380); s.owes = false; return win(); }
    const ev = X.reply(s, d); seen.push(...ev); beat(650); tellAll(ev, e);
    if (s.hp <= 0) die(); else if (e.hp > 0) weatherTick();
    if (s.mode === "combat" && e.hp <= 0) win();
  }
  function win(){
    const e = s.enemy, {mult, gold, xp, drop} = R.reward(s, d);
    say("title", `${e.name} ${g(e, "повержен", "повержена")}!`, {icon:"skull", mood:"good"});
    say("loot", `Опыт ${N("+" + xp, "deal")}${gold ? `, золото ${N("+" + gold, "gold")}` : ""}${mult > 1 ? " — кровавая луна удваивает добычу" : ""}.`);
    const learned = X.finish(s), home = raid(s); if (home) tellNight("Победа. Вы у костра.");
    s.gold += gold; s.mode = home ? "camp" : "explore"; s.enemy = null; s.defending = false; s.owes = false; fx("foeDead"); snd("win");
    questProgress("kill", e.key); s.kills[e.key] = (s.kills[e.key] || 0) + 1; s.stats.kills++; s.stats.gold += gold; haptic("good");
    if (d.chance(drop)) { const id = P.loot(e.frontier, d); if (R.addItem(s, id)) { say("loot", `Вы находите: ${IREF(id)}.`); snd("loot"); } else say("warn", `Сумка полна — ${IREF(id)} остаётся лежать.`); }
    /* what its own nature gives: a list of [thing, chance], each rolled apart and only after the common loot, so it never takes the last free cell from it */
    for (const [id, p] of ENEMIES[e.key].spoils || []) if (d.chance(p)) { if (R.addItem(s, id)) { say("loot", `С туши: ${IREF(id)} ×1.`); snd("loot"); } else say("warn", `Вы не смогли забрать: ${IREF(id)} ×1. Сумка полна.`); }
    gainXp(xp); tellLearned(learned);
    const sign = ENEMIES[e.key].sign; if (sign && !s.signs[sign[0]]) { s.signs[sign[0]] = 1; say("loot", sign[1]); }
    const r = P.won(s, e.errand, d); if (r) { if (r.done) tellDone(r.done); if (r.hoard) tellHoard(r.hoard); }
    tellScare();
  }
  function tellScare(){
    const r = P.scare(s); if (!r) return;
    say("warn", r.left ? `Шум боя распугал часть дичи. На поляне осталось: ${tryWord(r.left)}.` : "Шум боя распугал всю дичь. Поляна опустела.");
  }
  const tellDone = ([title, text]) => { say("title", title, {icon:"chest", mood:"good"}); say("lore", text); snd("door"); haptic("good"); };
  function tellHoard(h){
    s.stats.dens++; s.gold += h.coins; s.stats.gold += h.coins; snd("gold"); say("loot", `Золото ${N("+" + h.coins, "gold")}.`);
    for (const id of h.items) if (R.addItem(s, id)) say("loot", `В добыче: ${IREF(id)}.`); else say("warn", `Сумка полна — ${IREF(id)} остаётся лежать.`);
    if (P.inside(s)) say("lore", "Дальше хода нет. Можно подниматься наверх.");
  }
  function tellFire(f){ if (!f) return; say("title", "Фонарь запомнил огонь", {icon:"fire", mood:"good"}); say("heal", `${f.name}: уголёк вспыхивает и отвечает здешнему очагу. Теперь сюда можно прийти из любого места, через «Знакомые огни» в фонаре.`); snd("level"); haptic("good"); }
  function die(){
    s.mode = "dead"; s.enemy = null; s.fight = null; s.owes = false; s.defending = false; fx("heroDeath"); snd("death");
    say("title", "Тьма смыкается…", {icon:"skull", mood:"bad"}); say("lore", "Фонарь выпадает из руки, но не гаснет."); tellNight("Поражение.");
  }
  /* weather acts at the end of every round */
  function weatherTick(){
    const e = s.enemy, W = R.weather(s), top = R.maxMp(s);
    if (W.mana && s.mp < top) { const m = Math.min(W.mana, top - s.mp); s.mp += m; pop("hero", "+" + m, "mana", true); }
    if (W.chill) { say("wx", `Метель пробирает до костей: ${N("−" + W.chill)} здоровья вам и врагу.`); e.hp -= W.chill; hurtPlayer(W.chill); if (s.hp <= 0) return die(); }
    if (W.lightning && d.chance(W.lightning)) {
      const onFoe = d.chance(B.storm.onFoe), n = d.rnd(B.storm.low, B.storm.high); fx("lightning", onFoe); haptic("hit");
      if (onFoe) { say("wx", `Удар молнии! ${e.name} получает ${N(n, "deal")} урона.`); if (R.damageEnemy(s, n)) tellFalter(e); showFoeHurt(n, false, 60); }
      else { say("wx", `Молния бьёт рядом с вами — ${N(n)} урона!`); hurtPlayer(n); if (s.hp <= 0) return die(); }
    }
  }

  /* --- the road: core/path.js decides, here it is told --- */
  function tellStep(r){
    if (r.type === "ground") return tellWork(r);
    const L = loc(); fx("endTrip");
    if (r.explored || r.delved) return tellExplored(r);
    if (r.type === "work") return tellDone(r.done);
    if (r.type === "caught") { say("warn", r.say); return startCombat(r.foe, 0, {errand:r.errand, surprise:true}); }
    if (r.type === "fire") return tellFire(r.fire);
    if (r.type === "haven") { say("sys", L.name); say("lore", L.enter); snd("camp"); advanceTime(); if (!wxTable(s)[s.weather] || d.chance(.5)) rollWeather(); return; }
    if (r.type === "meet") { if (!r.foe) return tellAsk(); say("warn", "На дороге впереди кто-то стоит. Обойти не получится."); return startCombat(r.foe, r.frontier); }
    if (r.type === "home") { say("sys", L.name); say("lore", winter(s) && L.winterEnter || L.enter); snd("camp"); advanceTime(); if (d.chance(.5)) rollWeather(); claimQuests(); return refreshOffers(); }
    if (r.type === "enter") tellEnter(r);
  }
  const plural = (n, a, b, c) => { const x = n % 100, y = n % 10; return `${n} ${x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c}`; }, tryWord = n => plural(n, "попытка", "попытки", "попыток");
  /* the catch is told as it comes, but goes to the bag once: when the work is over or broken off */
  function tellWork(r){
    const g = P.groundText(r.slot, s.place.kind);
    /* an attempt is an hour of the day */
    for (let i = 0; i < r.tries; i++) if (++s.clock >= 6) advanceTime(null, true);
    s.wxAge = (s.wxAge || 0) + r.tries; if (s.wxAge >= 6 && d.chance(.15)) rollWeather();
    if (r.tries > 1) say("lore", `Прошло ${tryWord(r.tries)} ${g.of}. ${g.sum}: ${N(r.got, "deal")}.`);
    else say(r.got ? "loot" : "lore", `Попытка ${r.done} из ${r.n}: ${r.got ? g.hit : d.pick(g.miss)}`);
    if (!r.over) return; fx("endTrip"); endWork(r);
  }
  function endWork(r){
    const g = P.groundText(r.slot, s.place.kind);
    say("title", r.empty ? g.bare : g.over, {icon:g.icon, mood:r.all ? "good" : ""}); if (r.empty) say("lore", g.empty);
    say("lore", `${r.done ? `Завершено: ${tryWord(r.done)}.` : "Ни одна попытка не завершена."} Осталось: ${s.place[r.slot].left}.`); tellCatch(); if (!r.all && r.done) say("lore", "В этот раз вы возвращаетесь с пустыми руками.");
  }
  function tellCatch(){
    const a = Object.entries(P.collect(s)); for (const [id, n] of a) { say("loot", `В сумку: ${IREF(id)} ×${n}.`); snd("loot"); haptic("good"); }
    for (const [id, n, g] of P.held(s)) say("warn", `Сумка полна. ${IREF(id)} ×${n} остаётся ${P.groundText(g, s.place.kind).where}. Освободите место и заберите: если вы покинете это место или потерпите поражение, добыча будет утрачена.`); return a.length > 0;
  }
  function tellEnter(r){
    const L = loc(); s.sinceCamp = 3; s.slept = false; s.defending = false; s.fight = null;
    say("sys", `${L.name} · верста ${r.frontier}`);
    if (r.first) say("title", r.frontier === 1 ? "Первая верста" : `Открыта новая верста: ${r.frontier}`, {icon:"torch", mood:"good"});
    say("lore", d.pick(winter(s) && L.winterEnter || L.enter));
    if (r.fire) say("lore", "Уголёк в фонаре теплеет: где-то рядом горит или когда-то горел старый очаг.");
    if (r.lit) { say("title", "Путевой очаг разгорается", {icon:"fire", mood:"good"}); say("heal", `Уголёк в фонаре вспыхивает, и старый очаг у дороги отвечает ему. Теперь фонарь приведёт вас сюда, к вёрстам ${r.lit}–${r.lit + B.path.hearthEvery - 1}.`); }
    s.clock += 2; if (s.clock >= 6) advanceTime();
    if (!wxTable(s)[s.weather] || d.chance(.5)) rollWeather();
    if (r.first) haptic("good");
  }
  /* among trees and underground some enemies turn up two steps away; the first move is still the hero's. Not archers and not the last fight of a dungeon */
  function tight(r){
    const why = r.delved ? "Проход узкий: враг уже в двух шагах." : PLACES[s.place.kind].tight;
    return why && r.errand !== "end" && !ENEMIES[r.key].ranged && d.chance(B.fight.closeStart) ? why : null;
  }
  function tellExplored(r){
    const L = loc(); if (r.explored) s.sinceCamp++; s.mp = Math.min(R.maxMp(s), s.mp + 2); s.stats.steps++; s.wxAge = (s.wxAge || 0) + 1;
    if (++s.clock >= 6) advanceTime(); else if (s.wxAge >= 6 && d.chance(.15)) rollWeather();
    if (r.explored) questProgress("explore");
    if (r.delved) { const q = s.place.den; say("sys", `${L.name} · ${roomName(L, q, r.type)}`); }
    if (r.type === "foe") return startCombat(r.key, 0, {errand:r.errand, near:tight(r)});
    if (r.type === "hoard") { tellDone(r.done); return tellHoard(r.hoard); }
    if (r.type === "ask") return tellAsk();
    if (r.type === "item") { say("loot", `${d.pick(L.finds)} вы находите ${IREF(r.id)}.`); if (!R.addItem(s, r.id)) say("warn", "Но сумка полна. Придётся что-то выбросить."); else snd("loot"); return haptic("good"); }
    if (r.type === "coins") { s.gold += r.n; s.stats.gold += r.n; say("loot", `В пыли блестят монеты: ${N("+" + r.n, "gold")} золота.`); return snd("gold"); }
    if (r.type === "found") { const g = P.groundText(r.slot, s.place.kind); say("title", g.name, {icon:g.icon, mood:"good"}); say("lore", g.found); snd("loot"); return haptic("good"); }
    if (r.type === "spotted") return say("lore", "Камень под ногой качнулся. Вы вовремя убираете ногу и обходите яму: осторожный шаг себя оправдал.");
    if (r.type === "trap") { say("hurt", `Вы оступаетесь на камнях и сдираете колено. ${N("−" + r.n)} здоровья.`); hurtPlayer(r.n); if (s.hp <= 0) die(); return; }
    say("lore", d.pick(L.lore));
  }
  /* the last name belongs to the last room; the others follow each other */
  function roomName(L, q, type){ const i = /foe|ask|hoard/.test(type) ? q.step : q.step - 1, last = L.room.length - 1; return L.room[q.rooms[i] === "end" ? last : Math.min(last - 1, i)]; }
  function tellThreat(){ const t = P.alarm(s); if (!t) return; say("title", t[0], {icon:"swords", mood:"bad"}); say("warn", t[1]); haptic("hurt"); }
  function tellNews(){
    if (!P.news(s)) return;
    say("title", "Путь дальше найден!", {icon:"torch", mood:"good"}); say("lore", PLACES[s.place.kind].way);
    const G = PLACES[s.place.kind].gate; if (!s.place.open && !G.threat) say("warn", G.shut);
    snd("level"); haptic("good"); tellLearned(X.practice(s, "way"));
  }
  function tellDown(){ const L = loc(); snd("door"); say("sys", `${L.name} · верста ${s.place.frontier}`); say("lore", L.enter); }
  function tellAsk(){ const q = s.ask && ASKS[s.ask.id]; if (!q) return; say("title", q.title, {icon:"chat"}); say("lore", q.text); }
  const RUMORS = ["Хозяин вытирает кружку: «На дороге опять видели дезертиров. Идут молча, глядят в землю».", "Паромщик рассказывает, что стрелок на насыпи страшен, пока до него сто шагов.", "Говорят, на старых мельницах и в монастырях ещё держат огонь из первого лагеря. Фонарь его узнаёт.", "Старик у очага бормочет, что на десятой версте очаг загорается сам, стоит подойти с угольком.", "Девушка с лютней поёт про деревню, где каждый вечер запирают ворота, а зачем, уже не помнят.", "Караванщик клянётся, что один странник нашёл путь с первого шага, а другой искал его три дня.", "Кто-то за дальним столом говорит: вперёд дорогу не покажет никто. Назад — любой огонь."];
  const CAMP_LINES = ["Вы ставите палатку, собираете хворост и высекаете искру. Огонь занимается не сразу, но занимается.", "Вы растягиваете палатку между двух деревьев и разводите маленький костёр.", "Палатка, котелок, кусок чёрствого хлеба и огонь. Больше и не надо."];
  const REFLECT = ["Вы смотрите в огонь и пытаетесь вспомнить, откуда вышли. Помните только дорогу.", "Меч лежит рядом. Кем вы были до того, как взяли его в руки?", "Искры уходят в небо и гаснут. Вы считаете их, пока не сбиваетесь.", "Где-то ухает сова. Вы понимаете, что впервые за долгое время никуда не спешите.", "Вы чините ремень сумки и думаете о тех, кто шёл этой тропой до вас.", "В огне трещит сырая ветка. Вы ловите себя на том, что улыбаетесь."];

  /* --- sleep: every hour has its own saved moment, so it goes on with the game closed --- */
  function sleepHour(moment){
    const at = s.restAt || "inn", k = REST_HEAL[at];
    if (at === "camp" && !s.night) s.night = {start:moment, hp:s.hp, mp:s.mp};
    if (++s.clock >= 6) advanceTime(null, true);
    s.restHours = (s.restHours || 0) + 1;
    s.hp = Math.min(R.maxHp(s), s.hp + Math.ceil(R.maxHp(s) * k)); s.mp = Math.min(R.maxMp(s), s.mp + Math.ceil(R.maxMp(s) * k));
    /* by the fire in the wild something may come to the light */
    if (at === "camp") { const come = d.chance(s.time === 3 ? C.night : C.day), t = s.test; if (come || t && t.raid && s.restHours >= t.raid) { if (t) t.raid = 0; return startRaid(moment); } }
    if (--s.sleeping <= 0) restWake(false); return false;
  }
  function restWake(early){
    const at = s.restAt || "inn", hrs = s.restHours || 0, r = REST_AT.find(x => x.h === s.restTo), n = hrs % 100, word = n > 10 && n < 20 ? "часов" : n % 10 === 1 ? "час" : n % 10 > 1 && n % 10 < 5 ? "часа" : "часов";
    s.sleeping = 0; s.restHours = 0; s.night = null;
    if (early) say("lore", hrs ? `Вы встаёте раньше, чем собирались, проспав ${hrs} ${word}.` : "Сон так и не пришёл. Вы садитесь у огня.");
    else { say("title", r ? r.wake : "Вы отдохнули", {icon:r ? r.icon : "fire", mood:"good"}); say("lore", r ? r.line : "Вы просыпаетесь у огня. Костёр ещё горит."); }
    if (at === "inn" && hrs >= 6) { s.restUntil = now + 30 * 60000; say("heal", `Вы выспались на настоящей кровати. Ещё 30 минут вы получаете ${N("+5%", "deal")} опыта.`); }
    if (hrs) say("heal", s.hp >= R.maxHp(s) && s.mp >= R.maxMp(s) ? "Здоровье и мана полностью восстановлены." : `Отдых вернул силы: ${s.hp}/${R.maxHp(s)} здоровья, ${s.mp}/${R.maxMp(s)} маны.`);
    if (at === "inn" || at === "main") refreshOffers(); else if (at === "camp" && hrs >= 6) tellLearned(X.practice(s, "night"));
    snd("heal");
  }

  /* --- gear --- */
  /* another grip brings its own first technique */
  function tellGrip(was){ const k = X.kit(s), id = X.firstOf(s); if (k !== was && id) say("lore", `${KITS[k]}: первым умением становится «${TECH[id].name}».`); }
  /* a note about a kind of weapon, once in the life of a hero, when he first takes it up */
  function tellNote(){
    const k = X.kit(s), n = own(NOTES, k) && NOTES[k]; if (!n || s.tips === false || (s.noted = s.noted || {})[k]) return;
    s.noted[k] = 1; say("title", "Заметка странника", {icon:"scroll"}); say("lore", n.tech && X.prepared(s).includes(n.tech) ? n.ready : n.txt);
  }
  const armed = slot => slot === "weapon" || slot === "shield";
  const canDress = () => !s.sleeping && s.mode !== "combat" && s.mode !== "dead";
  /* a thing is named by its place and its kind: if the bag has changed meanwhile, the command is refused */
  const inBag = c => Number.isInteger(c.i) && s.inv[c.i] && s.inv[c.i].id === c.id ? s.inv[c.i] : null;

  /* --- settings travel with the hero but change nothing in the game --- */
  const PREFS = {haptics:"boolean", sound:"boolean", music:"boolean", fullscreen:"boolean", tips:"boolean"};
  function setPrefs(v){
    if (!v || typeof v !== "object") return false;
    for (const k in PREFS) if (typeof v[k] === PREFS[k]) s[k] = v[k];
    const part = x => typeof x === "number" && x >= 0 && x <= 1;
    if (part(v.vol)) s.vol = v.vol; if (v.heroStyle === "pixel" || v.heroStyle === "smooth") s.heroStyle = v.heroStyle;
    if (v.mix && typeof v.mix === "object") s.mix = Object.fromEntries(Object.entries(v.mix).filter(([k, x]) => /^\w{1,16}$/.test(k) && part(x)).slice(0, 24));
    if (v.look && typeof v.look === "object") s.look = Object.fromEntries(["hood", "cloak"].filter(k => /^#[0-9a-f]{6}$/i.test(v.look[k])).map(k => [k, v.look[k]]));
    return true;
  }
  const PREF_KEYS = [...Object.keys(PREFS), "vol", "heroStyle", "mix", "look"];

  function intro(){
    refreshOffers(); say("sys", loc().name); say("title", `Добро пожаловать, ${esc(s.name)}`, {icon:"moon"}); say("lore", [].concat(loc().enter)[0]); say("wx", WEATHER[s.weather].start); tellAsk();
    if (opts.bots) say("chat", "Новенький? Бери зелья у торговца, на дороге шастают дезертиры.", {who:"Морвен"});
  }

  /* --- everything the player can do. A command that returns false changes nothing --- */
  /* what lies at a ground is lost only by a move that names exactly how much: a screen that shows another number is refused */
  const agreed = c => !P.kept(s) || c.left === P.kept(s);
  const DO = {
    tick:() => true,
    attack:() => manual("attack"), guard:() => manual("guard"), flee:() => manual("flee"),
    tech:c => own(TECH, c.id) && manual("tech:" + c.id),
    /* the player is back: the move already made stays made, the next one is his */
    take(){ const n = raid(s); if (!n || !n.auto) return false; n.auto = false; n.next = now + C.think; say("title", "Вы снова в бою", {icon:"swords", mood:"good"}); haptic("hit"); return true; },
    use(c){
      const it = own(ITEMS, c.id) && ITEMS[c.id]; if (!it || !it.use || !R.count(s, c.id) || s.mode === "dead" || s.sleeping || (raid(s) || {}).auto) return false;
      if (it.use === "learn") { /* a book is for a quiet hour; a known one is never spent */
        if (s.mode === "combat" || !X.learn(s, it.teach)) return false;
        R.takeItem(s, c.id); snd("ice"); say("magic", `Вы дочитываете, и буквы на страницах гаснут. Изучено: «${SREF(it.teach)}». Подготовить к бою можно у огня, в «Подготовке».`); haptic("good"); return true;
      }
      if (it.use === "cast") return s.mode === "combat" && manual("read:" + c.id);
      if (s.mode === "combat") return manual("drink:" + c.id);
      tellDrink(c.id, R.drink(s, c.id).n); return true;
    },
    camp(){
      if (!P.free(s) || !s.place || P.threat(s)) return false;
      const early = s.sinceCamp < 3, h = early ? 0 : Math.round(R.maxHp(s) * .15);
      s.mode = "camp"; if (!early) { s.sinceCamp = 0; s.slept = false; s.reflected = false; } /* pitching the tent again and again gives nothing */ s.stats.camps++; snd("camp"); s.hp = Math.min(R.maxHp(s), s.hp + h);
      say("title", "Привал", {icon:"fire"}); say("lore", d.pick(CAMP_LINES));
      if (h) say("heal", `Тепло огня возвращает силы: ${N("+" + h, "heal")} здоровья.`); else say("lore", "Угли от прошлого костра ещё тёплые. Отдых будет коротким.");
      return true;
    },
    breakcamp(){ if (s.mode !== "camp" || s.sleeping) return false; s.mode = "explore"; say("lore", "Вы затаптываете угли и закидываете сумку на плечо."); return true; },
    reflect(){
      if (s.mode !== "camp" || s.sleeping || s.reflected) return false;
      const m = Math.min(8, R.maxMp(s) - s.mp), thought = d.pick(REFLECT); s.reflected = true; s.mp += m; say("lore", thought);
      if (!s.thoughts.includes(thought)) s.thoughts.push(thought); if (m) say("magic", `Мысли проясняются: ${N("+" + m, "mana")} маны.`); return true;
    },
    rest(c){
      const where = restWhere(s), camp = where === "camp", full = camp && c.full === true, hrs = full ? napFull(s) : hoursUntil(s, c.h); if (!where || !idle(s) || !hrs || !full && !REST_AT.some(r => r.h === c.h) || hrs >= 24) return false;
      if (camp && c.sign !== undefined && c.sign !== X.sign(s)) { say("warn", "Подготовка изменилась на другом устройстве. Проверьте её и выберите сон ещё раз."); return true; }
      const meal = camp && c.meal === true; if (meal && !R.count(s, MEAL)) { say("warn", "Порции в сумке уже нет. Выберите сон ещё раз."); return true; }
      if (where === "inn") {
        const price = innPrice(hrs); if (s.gold < price) return false; s.gold -= price; snd("gold");
        say("lore", `Хозяин берёт ${N(price, "gold")} золота и ведёт вас наверх по скрипучей лестнице. Вы засыпаете раньше, чем гаснет свеча.`);
      } else say("lore", where === "haven" ? "Вам стелют у тёплой стены. Чужой дом скрипит по-своему, но засыпаете вы быстро." : "Вы подбрасываете в огонь сучьев, заворачиваетесь в плащ и засыпаете под треск углей.");
      /* the portion is eaten once, at the start: waking up, an attack or a repeated command never gives it back or takes another */
      if (meal) { R.takeItem(s, MEAL); say("heal", `Вы съедаете порцию: ${IREF(MEAL)}. Сон пойдёт быстрее.`); }
      const step = camp ? napStep(s, meal) : SLEEP_HOUR;
      Object.assign(s, {sleeping:hrs, restTo:full ? nap(s, hrs).to : c.h, restAt:where, restHours:0, sleepStep:step, sleepNext:now + (camp ? step : SLEEP_FIRST), night:camp ? {start:now, hp:s.hp, mp:s.mp, ...X.watchOf(s)} : null}); snd("sleep"); return true;
    },
    wake(){ if (!s.sleeping) return false; restWake(true); return true; },
    tavern(){
      if (!inTown(s)) return false; s.inn = true; snd("door"); say("title", "Трактир «Кочерга»", {icon:"moon"});
      say("lore", "Пахнет пивом, мокрой шерстью и луковой похлёбкой. В очаге трещат поленья, у огня дремлет собака. Хозяин кивает вам из-за стойки." + (winter(s) ? " В углу стоит ёлка в огоньках, над очагом висит еловый венок: здесь ждут праздника." : "")); return true;
    },
    rumor(){ if (!s.inn || s.sleeping) return false; say("lore", d.pick(RUMORS)); return true; },
    leaveInn(){ if (!s.inn || s.sleeping) return false; s.inn = false; snd("door"); say("lore", "Вы толкаете тяжёлую дверь и выходите на улицу. Голоса и тепло остаются за спиной."); return true; },
    revive(){
      if (s.mode !== "dead") return false;
      const left = P.held(s).map(([id, n, g]) => [id, n, P.groundText(g, s.place.kind).lost]), lost = P.fall(s); s.mode = "explore"; s.inn = false; s.sleeping = 0; s.night = null; s.weather = "overcast"; s.hp = Math.round(R.maxHp(s) * .5); s.mp = Math.round(R.maxMp(s) * .5);
      say("sys", loc().name); snd("heal"); say("heal", `Вас нашли по свету фонаря и донесли до главного огня. Вещи и открытые вёрсты при вас, а кошелёк стал легче: ${N("−" + lost, "gold")} золота.`);
      for (const [id, n, where] of left) say("warn", `${where} осталось: ${IREF(id)} ×${n}.`);
      advanceTime(0); claimQuests(); refreshOffers(); return true;
    },

    explore:() => !!P.explore(s, now),
    /* whatever bars the road: every place has its own ways */
    way(c){
      const w = typeof c.id === "string" && P.takeWay(s, c.id, now); if (!w) return false; say("lore", w.say);
      if (w.foe) startCombat(w.foe, 0, {errand:w.id, first:w.first}); if (w.pay) { snd("gold"); tellDone(w.done); } return true;
    },
    delve:() => !!P.delve(s, now),
    descend(){ if (!P.descend(s)) return false; tellDown(); return true; },
    ascend(){ if (!P.ascend(s)) return false; snd("door"); say("sys", loc().name); say("lore", s.place.den.done ? "Вы выбираетесь наверх. Больше внизу ничего не осталось." : "Вы выбираетесь наверх. Вернуться и продолжить можно с того же места."); return true; },
    hosts(){ if (!P.askHosts(s)) return false; tellAsk(); return true; },
    heal(){ const p = healPrice(s); if (!p || s.gold < p) return false; s.gold -= p; s.hp = R.maxHp(s); s.mp = R.maxMp(s); fx("glow"); snd("heal"); say("heal", `Лекарь промывает раны и меняет повязки. Здоровье и мана восстановлены. Золото: ${N("−" + p, "gold")}.`); return true; },
    talk(){ if (!P.haven(s) || !shopAt(s)) return false; say("lore", d.pick(loc().talk)); return true; },
    /* a ground found while exploring: n attempts, then everything gathered goes to the bag */
    hunt:c => DO.work({at:"glade", n:c.n}),
    work(c){ if (!P.work(s, c.at, c.n, now)) return false; say("lore", P.groundText(c.at, s.place.kind).start); snd("whoosh"); return true; },
    collect(){ if (!P.free(s) || !P.held(s).length) return false; tellCatch(); return true; },
    /* raw into ready by any fire, one for one */
    cook(c){
      const it = own(ITEMS, c.id) && ITEMS[c.id], have = it ? R.count(s, c.id) : 0; if (!it || !it.cook || !byFire(s) || !Number.isInteger(c.n) || c.n < 1 || c.n > have) return false;
      if (!R.room(s, it.cook, c.n)) { say("warn", "Сумка полна. Освободите место для готового мяса."); return true; }
      for (let i = 0; i < c.n; i++) R.takeItem(s, c.id); R.addItem(s, it.cook, c.n); snd("fire"); say("loot", `Мясо шипит над углями. Готово: ${IREF(it.cook)} ×${c.n}.`); haptic("good"); return true;
    },
    /* herbs into mana, drunk on the spot: nothing to drink for means nothing spent */
    brew(){
      const b = B.brew, m = byFire(s) ? brewGain(s) : 0; if (m <= 0 || R.count(s, b.id) < b.n) return false;
      for (let i = 0; i < b.n; i++) R.takeItem(s, b.id); s.mp += m; snd("drink"); say("magic", `Вы завариваете травы в котелке и пьёте отвар: ${N("+" + m, "mana")} маны.`); haptic("good"); return true;
    },
    stop(){ const a = s.act; if (!P.cancel(s)) return false; fx("endTrip"); if (P.slotOf(a)) { endWork({slot:P.slotOf(a), done:a.done, all:a.got}); return true; } say("lore", "Вы останавливаетесь, переводите дух и оглядываетесь."); return true; },
    onward(c){ const r = agreed(c) && P.goOn(s, d); if (!r) return false; tellEnter(r); return true; },
    go(c){
      const to = c.n === "camp" ? {camp:true} : c.fire !== undefined ? {fire:c.fire} : {n:c.n}; if (!to.camp && !Number.isInteger(to.fire !== undefined ? c.fire : c.n) || to.fire === 0 || !agreed(c) || !P.setOut(s, to, now, d)) return false;
      say("sys", "Дорога"); say("lore", to.camp ? "Вы поднимаете фонарь. Уголёк разгорается с той стороны, где главный огонь, и вы идёте на его свет." : to.fire ? "Вы поднимаете фонарь и думаете о знакомом доме. Уголёк разгорается, и вы идёте на его свет." : "Вы поправляете лямку сумки и выходите. Уголёк в фонаре тихо потрескивает."); snd("whoosh"); return true;
    },
    answer(c){
      const r = typeof c.opt === "string" && P.answer(s, c.opt, d); if (!r) return false;
      if (r.say) say("lore", r.say); if (s.ask) tellAsk();
      if (r.id.startsWith("welcome") && s.lantern) { say("title", "Вы получили фонарь", {icon:"torch", mood:"good"}); say("lore", "Нажмите «Выйти в путь», чтобы отправиться на первую версту. Фонарь всегда под рукой: его кнопка внизу, рядом с дневником. В сумке лежит щит. Наденьте его в разделе «Герой», если хотите драться осторожнее: у щита свои приёмы."); haptic("good"); }
      if (r.cost) { snd("gold"); say("loot", `Золото: ${N("−" + r.cost, "gold")}.${r.bought ? ` В сумке: ${IREF(r.bought)}.` : ""}`); }
      if (r.coins) { s.gold += r.coins; s.stats.gold += r.coins; snd("gold"); say("loot", `Золото ${N("+" + r.coins, "gold")}.`); }
      if (r.sign) say("loot", `Памятка в дневнике: ${SIGNS[r.sign].name.toLowerCase()}.`);
      if (r.rest) { s.hp = Math.min(R.maxHp(s), s.hp + Math.round(R.maxHp(s) * r.rest)); s.mp = Math.min(R.maxMp(s), s.mp + Math.round(R.maxMp(s) * r.rest)); say("heal", "Сил прибавилось."); }
      if (r.rumor) say("lore", d.pick(RUMORS));
      if (r.opened) say("title", PLACES[s.place.kind].gate.open, {icon:"chest", mood:"good"});
      if (r.fire) tellFire(r.fire); if (r.inside) tellDown(); if (r.kindle) P.toil(s, "kindle", now);
      if (r.harm) { say("hurt", `Нога срывается, и вы крепко ударяетесь. ${N("−" + r.harm)} здоровья.`); hurtPlayer(r.harm); if (s.hp <= 0) { die(); return true; } }
      if (r.item) { if (R.addItem(s, r.item)) { say("loot", `Вы находите ${IREF(r.item)}.`); snd("loot"); } else say("warn", `Сумка полна — ${IREF(r.item)} остаётся лежать.`); }
      if (r.hoard) tellHoard(r.hoard); else if (r.ended) { s.stats.dens++; say("lore", "Дальше хода нет. Можно подниматься наверх."); }
      if (r.xp) gainXp(r.xp); if (r.foe) startCombat(r.foe, 0, {hurt:r.hurt, errand:r.errand}); return true;
    },

    equip(c){
      if (!canDress() || !inBag(c) || !ITEMS[c.id].slot) return false;
      const was = X.kit(s), r = R.equip(s, c.i); if (!r) { say("warn", "Снятым вещам не хватает места в сумке. Освободите одну ячейку."); return true; }
      const {id, prev, off} = r; say("deal", `Вы надеваете ${IREF(id)}${prev ? ` вместо: ${IREF(prev)}` : ""}.`);
      if (off) say("lore", `${off.slot === "shield" ? "Это оружие держат двумя руками" : "Со щитом такое оружие не удержать"} — ${IREF(off.id)} отправляется в сумку.`); tellGrip(was); if (armed(ITEMS[id].slot)) tellNote(); return true;
    },
    unequip(c){
      if (!canDress() || !own(s.equip, c.slot) || !s.equip[c.slot]) return false;
      const was = X.kit(s), id = R.unequip(s, c.slot); if (id) say("deal", `Вы снимаете ${IREF(id)}.`); else say("warn", "Сумка полна — снять не получится."); tellGrip(was); if (id && armed(c.slot)) tellNote(); return true;
    },
    /* the potions (c.scrolls: the scrolls) at hand: which one lies on which place. Looking for another one in the middle of a fight is too late */
    pouch(c){
      if (s.mode === "combat" || s.mode === "dead" || c.id != null && !own(ITEMS, c.id)) return false;
      const ok = R.setPouch(s, c.i, c.id ?? null, c.scrolls === true); if (ok === null) say("warn", `Сумка полна: ${c.scrolls === true ? "свитки" : "зелья"} из подсумка некуда переложить.`); else if (ok) snd("click"); return ok !== false;
    },
    sort(){ if (s.mode === "combat" || s.mode === "dead" || !R.sort(s)) return false; snd("click"); return true; },
    drop(c){ const x = inBag(c); if (!x || s.mode === "combat" || s.mode === "dead") return false; const n = R.loose(s, x); if (!n) return false; s.inv.splice(c.i, 1); /* what is in the pouch is not thrown away by a slip */ say("lore", `Вы оставляете ${IREF(x.id)}${n > 1 ? ` (${n} шт.)` : ""} на земле.`); return true; },
    sell(c){
      if (!shopAt(s) || !inBag(c)) return false; const p = sellPrice(s, c.id), x = s.inv[c.i]; if (--x.n <= 0) s.inv.splice(c.i, 1); s.gold += p; snd("gold");
      say("loot", `Вы продаёте ${IREF(c.id)} за ${N(p, "gold")} золота.`); tellLearned(X.practice(s, "sale")); return true;
    },
    buy(c){
      const shop = shopAt(s); if (!shop || !own(shop, c.id) || s.gold < shop[c.id]) return false; if (!R.addItem(s, c.id)) { say("warn", "Сумка полна."); return true; }
      s.gold -= shop[c.id]; snd("gold"); say("loot", `Вы покупаете ${IREF(c.id)} за ${N(shop[c.id], "gold")} золота.`); haptic("good"); return true;
    },
    store(c){ if (!inTown(s) || !inBag(c) || !P.store(s, c.i)) return false; snd("loot"); return true; },
    fetch(c){ if (!inTown(s) || !Number.isInteger(c.i) || !s.chest[c.i] || s.chest[c.i].id !== c.id || !P.fetch(s, c.i)) return false; snd("loot"); return true; },
    forge(c){ if (!smithAt(s) || !own(ITEMS, c.id) || !Object.values(s.equip).includes(c.id) && !R.count(s, c.id) || !R.forge(s, c.id)) return false; snd("block"); say("loot", `Кузнец возвращает вам ${IREF(c.id)}: теперь +${R.forged(s, c.id)}.`); haptic("good"); return true; },
    takeQuest(c){ const i = s.offers.findIndex(q => q.id === c.id); if (!inTown(s) || i < 0 || s.quests.length >= 3) return false; const q = s.offers.splice(i, 1)[0]; s.quests.push(q); say("lore", `Вы срываете с доски листок: «${q.title}».`); return true; },
    dropQuest(c){ const q = s.quests.find(x => x.id === c.id); if (!q) return false; s.quests = s.quests.filter(x => x !== q); say("lore", `Вы вычёркиваете из дневника задание «${q.title}».`); return true; },

    lesson(c){ if (!inTown(s) || !own(X.SKILLS, c.id) || !X.buyLesson(s, c.id)) return false; snd("gold"); tellLearned([c.id]); return true; },
    first:c => byFire(s) && own(TECH, c.id) && X.setFirst(s, c.id),
    toggle:c => byFire(s) && own(s.skills, c.list) && own(X.SKILLS, c.id) && X.toggle(s, c.list, c.id),
    /* how the hero defends the camp: chosen by the fire in the wild, kept until it is changed */
    watch(c){ if (s.mode !== "camp" || s.sleeping || !own(WATCH, c.style) || ![0, 1, 2].includes(c.potions)) return false; s.watch = {style:c.style, potions:c.potions}; return true; },
    keepSet(c){ if (!byFire(s) || ![0, 1, 2].includes(c.i)) return false; const had = s.sets[c.i]; s.sets[c.i] = X.snapshot(s, had ? had.name : "Комплект " + (c.i + 1)); say("lore", `Комплект «${esc(s.sets[c.i].name)}» записан.`); return true; },
    wearSet(c){
      if (!byFire(s) || ![0, 1, 2].includes(c.i) || !s.sets[c.i]) return false; const was = X.kit(s), set = s.sets[c.i], gone = X.wear(s, set, !!loc().main);
      if (!gone) say("warn", "Снятым вещам не хватает места в сумке."); else say("deal", `Вы готовитесь: «${esc(set.name)}».${gone.length ? ` Не нашлось: ${gone.map(id => ITEMS[id].name.toLowerCase()).join(", ")}.` : ""}`);
      /* the set brings its own way to defend the camp; a set put on only in part never allows spending */
      if (gone) { const w = X.watchOf(set); s.watch = {style:w.style, potions:gone.length ? 0 : w.potions}; if (gone.length && w.potions) say("warn", "Комплект надет не полностью, поэтому во сне герой зелья не тратит. Разрешить их можно перед сном."); }
      if (gone && X.kit(s) !== was) tellNote(); return true;
    },
    nameSet(c){ const t = typeof c.name === "string" && c.name.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202f]/g, "").trim().slice(0, 24); if (!t || ![0, 1, 2].includes(c.i) || !s.sets[c.i]) return false; s.sets[c.i].name = t; return true; },

    prefs:c => setPrefs(c.v),
    season(c){ if (s.mode === "combat" || c.v != null && !SEASONS.some(x => x.key === c.v)) return false; const was = season(s); s.seasonPick = c.v || null; seasonTurn(was); return true; },
    restart(){ const was = s; s = opts.fresh(); init(s); s.name = was.name; s.resetAt = now; s.qid = Math.max(s.qid || 1, was.qid || 1); for (const k of PREF_KEYS) if (was[k] !== undefined) s[k] = was[k]; s.chat = was.chat || []; fx("restart"); intro(); return true; },
    test(c){
      if (!opts.test) return false; const t = s.test = s.test || {};
      if (c.what === "slow") t.speed = 1; else if (c.what === "fast") t.speed = 10; else if (c.what === "find") t.find = true; else if (c.what === "raid") t.raid = 2;
      else if (P.SLOTS.includes(c.what)) { if (!s.place || P.inside(s) || s.act) return false; s.place[c.what] = {...P.newGround(c.what), seen:true}; const g = P.groundText(c.what, s.place.kind); say("title", g.name, {icon:g.icon, mood:"good"}); }
      else if (own(PLACES, c.what) && PLACES[c.what].wild) { Object.assign(s, {ask:null, act:null, enemy:null, fight:null, inn:false, sleeping:0, night:null, lantern:true}); P.leave(s, "back"); fx("endTrip"); tellEnter(P.enter(s, Math.max(s.record, PLACES[c.what].from || 1), d, c.what)); if (s.place.den) s.place.den.seen = true; if (s.place.fire) s.place.fire.met = true; }
      else if (c.what === "nine") { Object.assign(s, {ask:null, act:null, enemy:null, fight:null, inn:false, sleeping:0, night:null, lantern:true}); P.leave(s, "back"); s.record = 9; fx("endTrip"); tellEnter(P.enter(s, 9, d)); } else return false;
      return true;
    },
  };

  /* what has come due by "now": a finished walk, an hour of sleep, an answer the enemy still owes */
  function settle(){
    let did = false, own = 0, late = false;
    /* what happened while nobody was looking is told, not played */
    const done = v => { if (late || own > 1) out = out.filter(c => /^(say|toScene|endTrip)$/.test(c[0])); return v; };
    for (let i = 0; i < 400; i++) {
      if (s.mode === "combat" && s.owes) { foeAnswer(); return true; }
      if (s.restUntil && s.restUntil <= now) { s.restUntil = 0; say("lore", "Бодрость после ночи в трактире проходит."); did = true; }
      if (s.sleeping) { if (!s.sleepNext || s.sleepNext > now + stepOf(s) + SLEEP_AHEAD) { s.sleepNext = now + (s.sleepStep || SLEEP_FIRST); did = true; } if (s.sleepNext > now) return done(did); const at = s.sleepNext; s.sleepNext += stepOf(s); when = at; late = sleepHour(at) || late; when = 0; did = true; continue; }
      const n = raid(s); if (n) { if (n.next > now + C.think + SLEEP_AHEAD) { n.next = now + C.answer; did = true; } if (n.next > now) return done(did); when = n.next; ownMove(); when = 0; own++; did = true; continue; }
      const a = s.act; if (!a) return done(did);
      if (a.start > now + 1000) { const from = now - (P.slotOf(a) ? a.done * a.step : 0); if (a.end) a.end -= a.start - from; a.start = from; did = true; } /* the clock was set back */
      const step = a.kind === "road" ? a.start + (a.meets[0] ? a.meets[0].at : a.dur) - a.done : P.slotOf(a) ? a.start + Math.min(a.n, Math.floor((now - a.start) / a.step)) * a.step : a.end;
      const r = P.settle(s, now, d); if (!r) return did;
      when = step; tellStep(r); when = 0; return true;
    }
    return done(did);
  }
  /* is there anything for settle() to do? The screen asks this several times a second and sends a "tick" when there is */
  function due(h, at){
    const a = h.act;
    if (h.mode === "combat" && h.owes || h.restUntil && h.restUntil <= at) return true;
    if (h.sleeping) return !h.sleepNext || h.sleepNext <= at || h.sleepNext > at + stepOf(h) + SLEEP_AHEAD;
    const n = raid(h); if (n) return n.next <= at || n.next > at + C.think + SLEEP_AHEAD;
    if (!a) return false;
    if (P.onHold(h)) return P.free({...h, act:null});
    if (a.start > at + 1000) return true;
    if (P.slotOf(a)) return at >= a.start + (a.done + 1) * a.step;
    return a.kind === "road" ? a.done + at - a.start >= (a.meets[0] ? a.meets[0].at : a.dur) : at >= a.end;
  }
  /* carries out one command. "hero" is changed in place: hand over a copy to keep the old one */
  function act(hero, cmd, at, dice){
    s = hero; now = at; when = 0; d = dice; out = []; init(s); for (const x of s.inv) delete x.fresh;
    const held = P.onHold(s), did = settle(), fn = cmd && own(DO, cmd.k) ? DO[cmd.k] : null, ok = !!fn && fn(cmd) !== false;
    finish(); return end(ok && cmd.k !== "tick", did || held && !P.onHold(s));
  }
  function finish(){
    if (!s.toldScroll && s.mode !== "combat" && s.inv.some(x => R.scroll(x.id))) { s.toldScroll = true; if (!R.belt(s).some(Boolean)) say("lore", "Это свиток на один раз. Положите его в подсумок, и его можно будет прочесть в бою: мана не нужна, один свиток за бой."); }
    tellNews(); tellThreat(); if (P.onHold(s)) P.walkOn(s, now);
    for (const a of ACH) if (s.ach[a.id] == null && a.test(s)) { s.ach[a.id] = s.stats.days; say("title", `Запись в дневнике: ${a.name}`, {icon:"scroll", mood:"good"}); }
    s.hp = Math.min(s.hp, R.maxHp(s)); s.mp = Math.min(s.mp, R.maxMp(s)); s.log = s.log.slice(-60); s.chat = s.chat.slice(-60);
  }
  function end(ok, did){ const r = {ok, changed:ok || did, state:s, cues:out}; s = out = null; return r; }
  /* opening the game: a greeting for a new hero or for one from the earlier version, then whatever has come due */
  function open(hero, at, dice){
    s = hero; now = at; when = 0; d = dice; out = []; init(s);
    const f = s.from;
    if (f && !f.told) {
      f.told = true; say("sys", loc().name); say("title", `С возвращением, ${esc(s.name)}`, {icon:"fire", mood:"good"});
      say("lore", s.loc === "camp" ? "Главный лагерь на месте, огонь горит. Всё ваше при вас. Когда будете готовы, нажмите «Выйти в путь»." : "Всё ваше при вас, можно идти дальше."); claimQuests(); if (!s.offers.length) refreshOffers();
    } else if (!s.log.length) intro();
    settle(); finish(); return end(true, true);
  }
  return {act, open, due, init, loc, gameHour, season, winter, daysLeft, wxTable, SEASONS, SHOP, sellPrice, REST_AT, REST_HEAL, hoursUntil, innPrice, restWhere, nap, napFull, huntTo, brewGain, MEAL, raid, guests, inTown, shopAt, smithAt, healPrice, byFire, ACH, PREF_KEYS, COMMANDS:Object.keys(DO)};
}
if (typeof module === "object") module.exports = {makeWorld};
