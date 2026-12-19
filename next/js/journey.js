"use strict";
/* ================= the road on this screen: runs the rules of core/path.js by the clock and tells what came of it ================= */
/* ?test in the address opens "Проверка" in the settings: faster timers, a sure find, a start at frontier 9 */
const TEST = /[?&]test\b/.test(location.search);
const secs = ms => Math.max(1, Math.ceil(ms / 1000)) + " с";
function whereLine(s = state){
  if (s.place) return `рубеж ${s.place.frontier} · рекорд ${s.record}`;
  return s.record ? `рекорд: рубеж ${s.record}` : "путь ещё не начат";
}

/* --- the clock: everything is counted from saved times, so a closed game goes on where it was --- */
function pathTick(){
  const s = state, a = s.act, now = Date.now();
  if (!a || busy || CLOUD.adopting || CLOUD.kicked) return;
  if (P.onHold(s)) { if (P.walkOn(s, now)) commit(); return; }
  if (a.start > now + 1000) { if (a.end) a.end -= a.start - now; a.start = now; } /* the device clock was set back */
  const r = P.settle(s, now, dice);
  if (r) return tellStep(r);
  if (a.kind !== "work" && performance.now() >= WALK.until) heroWalkFor(P.left(s, now));
  const el = $("#actLeft"); if (el) el.textContent = secs(P.left(s, now));
}
setInterval(pathTick, 250);

function tellStep(r){
  const s = state, L = loc(); endTrip();
  if (r.explored) return tellExplored(r);
  if (r.type === "work") { say("title", "Засов снят", {icon:"chest", mood:"good"}); say("lore", "Вы поднимаете плечом тяжёлый брус и сбрасываете его на землю. Ворота двора открываются со скрипом."); snd("door"); haptic("good"); return commit(); }
  if (r.type === "meet") {
    if (r.foe) { say("warn", "На дороге впереди кто-то стоит. Обойти не получится."); return startCombat(r.foe, r.frontier); }
    tellAsk(); return commit();
  }
  if (r.type === "home") {
    say("sys", loc().name); say("lore", winter() && L.winterEnter || loc().enter); snd("camp");
    advanceTime(); if (chance(.5)) rollWeather(); claimQuests(); refreshOffers(); return commit();
  }
  if (r.type === "enter") tellEnter(r);
}
function tellEnter(r){
  const s = state, L = loc(), list = winter() && L.winterEnter || L.enter;
  s.sinceCamp = 3; s.slept = false; s.defending = false; s.fight = null;
  say("sys", `${L.name} · рубеж ${r.frontier}`);
  if (r.first) say("title", r.frontier === 1 ? "Первый рубеж" : `Новый рубеж: ${r.frontier}`, {icon:"torch", mood:"good"});
  say("lore", pick(list));
  if (r.lit) { say("title", "Путевой очаг разгорается", {icon:"fire", mood:"good"}); say("heal", `Уголёк в фонаре вспыхивает, и старый очаг у дороги отвечает ему. Теперь фонарь приведёт вас сюда, к рубежам ${r.lit}–${r.lit + BALANCE.path.hearthEvery - 1}.`); }
  s.clock += 2; if (s.clock >= 6) advanceTime();
  if (!wxTable(L)[s.weather] || chance(.5)) rollWeather();
  if (r.first) haptic("good");
  commit();
}
function tellExplored(r){
  const s = state, L = loc();
  s.sinceCamp++; s.mp = Math.min(maxMp(), s.mp + 2); s.stats.steps++; s.wxAge = (s.wxAge || 0) + 1;
  if (++s.clock >= 6) advanceTime(); else if (s.wxAge >= 6 && chance(.15)) rollWeather();
  questProgress("explore");
  if (r.type === "foe") return startCombat(r.key);
  if (r.type === "ask") tellAsk();
  else if (r.type === "item") {
    say("loot", `${pick(L.finds)} вы находите ${IREF(r.id)}.`);
    if (!addItem(r.id)) say("warn", "Но сумка полна. Придётся что-то выбросить."); else snd("loot");
    haptic("good");
  } else if (r.type === "coins") { s.gold += r.n; s.stats.gold += r.n; say("loot", `В пыли блестят монеты: ${N("+" + r.n, "gold")} золота.`); snd("gold"); }
  else if (r.type === "spotted") say("lore", "Камень под ногой качнулся. Вы вовремя убираете ногу и обходите яму: осторожный шаг себя оправдал.");
  else if (r.type === "trap") { say("hurt", `Вы оступаетесь на камнях и сдираете колено. ${N("−" + r.n)} здоровья.`); hurtPlayer(r.n); if (s.hp <= 0) die(); }
  else say("lore", pick(L.lore));
  commit();
}
/* the find is told after the fight or the talk it came with; called on every commit, speaks once */
function tellNews(){
  if (!P.news(state)) return;
  const L = loc();
  say("title", "Путь дальше найден!", {icon:"torch", mood:"good"}); say("lore", L.way);
  if (!state.place.open) say("warn", "Но двор перед воротами закрыт на засов. Его можно снять самому или договориться с хозяином.");
  snd("level"); haptic("good"); tellLearned(X.practice(state, "way"));
}

/* --- talks and finds that wait for an answer --- */
function tellAsk(){ const q = state.ask && ASKS[state.ask.id]; if (!q) return; say("title", q.title, {icon:"chat"}); say("lore", q.text); }
const ANSWERS = {
  "welcome.take":"Фонарь тёплый даже через перчатку. Смотритель возвращается к углям: «Ступай. Если сил не останется, огонь приведёт обратно».",
  "tracks.hunt":"Вы идёте против ветра и видите зверя раньше, чем он вас. Первый удар за вами.", "tracks.around":"Вы даёте большой крюк. За спиной кто-то тихо воет, но не приближается.",
  "shepherd.ravine":"В овраге горит костёр. У костра сидит человек, а рядом привязана чёрная овца.", "shepherd.talk":"Мальчишка показывает кнутом, где ручей, где волчья тропа, а где лучше не спать. Вы запоминаете.",
  "villager.rat":"В амбаре темно и пахнет прелым зерном.", "villager.later":"«Ну, гляди, — вздыхает старик. — Надумаешь, постучи». Дверь закрывается.",
  "cart.pass":"Возница машет рукой вам вслед. Потом ругается, уже на лошадь.", "singer.nod":"Вы киваете и проходите мимо. Мелодия ещё долго идёт рядом.",
};
ANSWERS["welcome2.take"] = ANSWERS["welcome.take"];
function answerAsk(opt){
  const s = state, r = P.answer(s, opt, dice); if (!r) return;
  const t = ANSWERS[r.id + "." + r.opt]; if (t) say("lore", t);
  if (s.ask) tellAsk();
  if (r.id.startsWith("welcome") && s.lantern) { say("title", "Вы получили фонарь", {icon:"torch", mood:"good"}); say("lore", "Нажмите «Выйти в путь», чтобы отправиться на первый рубеж. Фонарь всегда под рукой: его кнопка внизу, рядом с дневником. В сумке лежит щит. Наденьте его во вкладке «Персонаж», если хотите драться осторожнее: у щита свои приёмы."); haptic("good"); }
  if (r.coins) { s.gold += r.coins; s.stats.gold += r.coins; snd("gold"); say("loot", `Телега выходит из канавы. Возница суёт вам в ладонь монеты: ${N("+" + r.coins, "gold")} золота.`); }
  if (r.rest) { s.hp = Math.min(maxHp(), s.hp + Math.round(maxHp() * r.rest)); s.mp = Math.min(maxMp(), s.mp + Math.round(maxMp() * r.rest)); say("heal", `Песня короткая, вода холодная. Сил прибавилось. ${pick(RUMORS)}`); }
  if (r.xp) gainXp(r.xp);
  if (r.foe) return startErrand(r);
  commit();
}
function startErrand(r){
  startCombat(r.foe);
  const e = state.enemy; if (r.hurt) e.hp = Math.max(1, e.hp - Math.round(e.max * r.hurt)); if (r.errand) e.errand = true;
  commit();
}

/* --- buttons --- */
function actHTML(){
  const s = state, a = s.act, all = P.total(s), left = P.left(s, Date.now());
  const name = a.kind === "work" ? "Снимаете засов…" : a.kind === "explore" ? loc().going + "…" : a.to.camp ? "Дорога к главному огню" : `Дорога к рубежу ${a.to.n}`;
  const h = `<div class="trip wide" style="--trip-dur:${all}ms;--trip-delay:${-(all - left)}ms">${icon(a.kind === "work" ? "chest" : "torch")}<span>${name}</span><b id="actLeft">${secs(left)}</b></div>`;
  return a.kind === "road" ? h : h + BTN("stop", "tent", "Остановиться", {cls:"wide"});
}
function campHTML(){
  const s = state, ready = s.quests.filter(q => q.done).length;
  if (s.sleeping) return BTN("noop", "moon", `Вы спите у костра… ${hhmm(gameHour())}`, {cls:"wide", dis:true, small:"до " + hhmm(s.restTo ?? 5)}) + BTN("wake", "sun", "Проснуться", {cls:"wide"});
  return BTN("lantern", "torch", "Выйти в путь", {cls:"primary tight"}) + BTN("prep", "swords", "Подготовка", {cls:"tight"}) + `<div class="services">` + BTN("fire", "fire", "Костёр") + BTN("shop", "coins", "Торговец")
    + BTN("chest", "chest", "Сундук") + BTN("smith", "axe", "Кузнец")
    + BTN("board", "scroll", "Задания", {small:ready ? "награда" : s.offers.length || ""}) + BTN("tavern", "moon", "Трактир") + `</div>`;
}
function placeHTML(){
  const s = state, p = s.place, L = loc(); if (!p) return "";
  let h = BTN("explore", "torch", "Исследовать", {cls:p.found && p.open ? "" : "primary", small:L.seconds + " с"}) + BTN("camp", "tent", "Привал");
  if (P.errandOpen(s)) h += BTN("errand", "claw", "К старику");
  if (!p.open) h += BTN("bolt", "chest", "Снять засов", {cls:P.errandOpen(s) ? "tight" : "wide", small:BALANCE.path.work.bolt + " с"});
  if (p.found) h += BTN("onward", "map", "Путь дальше", {cls:"wide" + (p.open ? " primary" : ""), small:p.open ? "рубеж " + (p.frontier + 1) : "закрыт на засов"});
  else h += `<div class="chips" style="justify-content:center;color:var(--ink-faint);font-size:13px;min-height:0">Путь дальше ещё не найден${L.gate && p.open ? ", но засов уже снят" : ""}</div>`;
  return h;
}
function leaveNote(p){
  const rest = [!p.found ? "путь дальше не найден" : "найденный путь", L_GATE(p)].filter(Boolean);
  return `<p class="note">Позади останется: ${PLACES[p.kind].name.toLowerCase()}, рубеж ${p.frontier} (${rest.join(", ")}). Вернуться именно в это место будет нельзя, для рубежа найдётся другое.</p>`;
}
const L_GATE = p => PLACES[p.kind].gate ? p.open ? "снятый засов" : "закрытый засов" : "";
Object.assign(ACTIONS, {
  explore(){ if (P.explore(state, Date.now())) commit(); },
  bolt(){ if (P.work(state, "bolt", Date.now())) { say("lore", "Вы подходите к воротам двора и берётесь за брус."); commit(); } },
  stop(){ if (P.cancel(state)) { endTrip(); say("lore", "Вы останавливаетесь, переводите дух и оглядываетесь."); commit(); } },
  errand(){ if (P.errandOpen(state)) { say("lore", "Старик молча отпирает амбар и пропускает вас вперёд."); startErrand({foe:"rat", errand:true}); } },
  onward(){
    const p = state.place; if (!p || !p.found) return;
    if (!p.open) return openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>${loc().way}</p><p class="note">Двор закрыт на засов. Снимите его сами${p.host ? " или помогите старику с крысой" : ""}.</p>`, [{label:"Понятно", fn:() => {}}]);
    openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>Дорога открыта. Впереди рубеж ${p.frontier + 1}${p.frontier + 1 > state.record ? ", там вы ещё не были" : ""}. Можно остаться и ещё поискать добычу: путь никуда не денется.</p>${leaveNote(p)}`,
      [{label:"Идти дальше", icon:"torch", cls:"primary", fn:() => { const r = P.goOn(state, dice); if (r) tellEnter(r); }}, {label:"Остаться", fn:() => {}}]);
  },
  fire(){ showRest("main"); },
  chest(){ showChest(); },
  smith(){ showSmith(); },
  prep(){ showPrep(); },
});

/* --- opening the game --- */
function bootJourney(){
  const s = state, f = s.from;
  if (f && !f.told) {
    f.told = true;
    say("sys", loc().name); say("title", `С возвращением, ${esc(s.name)}`, {icon:"fire", mood:"good"});
    say("lore", "Дороги изменились, старые тропы заросли. Вы просыпаетесь у главного огня. Смотритель протягивает вам фонарь с угольком: «Теперь ходят с этим». Всё ваше осталось при вас.");
    say("lore", "Путь для всех начинается с первого рубежа. Нажмите «Выйти в путь».");
    if (s.dropped && s.dropped.length) say("lore", `Старые поручения потеряли силу: ${s.dropped.map(t => `«${esc(t)}»`).join(", ")}.`);
    delete s.dropped; jInit(); claimQuests(); refreshOffers();
  }
  if (s.mode === "combat" && s.owes) foeAnswer();
}
