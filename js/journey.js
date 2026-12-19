"use strict";
/* ================= the road on this screen: what is under way and the buttons of a place ================= */
const secs = ms => Math.max(1, Math.ceil(ms / 1000)) + " с";
function whereLine(s = state){
  if (P.inside(s)) return `рубеж ${s.place.frontier} · ${P.denOf(s).under}`;
  if (s.place) return `рубеж ${s.place.frontier} · рекорд ${s.record}`;
  return s.record ? `рекорд: рубеж ${s.record}` : "путь ещё не начат";
}

/* --- asleep by the fire in the wild: how long is left and what the next hour brings --- */
const mins = ms => { const n = Math.max(1, Math.ceil(ms / 1000)); return n < 60 ? n + " с" : Math.floor(n / 60) + " мин" + (n % 60 ? " " + n % 60 + " с" : ""); };
const napping = () => state.mode === "camp" && !!state.sleeping;
const napLeft = () => state.sleepNext - clock() + (state.sleeping - 1) * (state.sleepStep || 0);
function napNext(){
  const n = WORLD.nap(state, 1), hp = n.hp - state.hp, mp = n.mp - state.mp, gain = [hp > 0 && "+" + hp + " ОЗ", mp > 0 && "+" + mp + " маны"].filter(Boolean).join(", ");
  return (gain || "Следующий час") + " через " + secs(state.sleepNext - clock());
}
const napHTML = () => `<div class="trip nap">${icon("moon")}<span><b id="napLeft">Сон · ещё ${mins(napLeft())}</b><small id="napNext">${napNext()}</small></span></div>`;
function napTick(){ const a = $("#napLeft"), b = $("#napNext"); if (a) a.textContent = "Сон · ещё " + mins(napLeft()); if (b) b.textContent = napNext(); }

/* --- buttons --- */
function actHTML(){
  const s = state, a = s.act, all = P.total(s), left = P.left(s, clock());
  const name = a.kind === "work" ? (a.what === "kindle" ? "Разжигаете старую печь" : PLACES[s.place.kind].ways.find(w => w.id === a.what).work) + "…" : a.kind !== "road" ? loc().going + "…" : a.to.camp ? "Дорога к главному огню" : a.to.fire ? "Дорога: " + s.fires.find(f => f.id === a.to.fire).name : `Дорога к рубежу ${a.to.n}`;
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
/* a settlement whose fire the lantern knows */
function havenHTML(){
  const s = state, L = loc(), cure = WORLD.healPrice(s);
  if (s.sleeping) return BTN("noop", "moon", `Вы спите в тепле… ${hhmm(gameHour())}`, {cls:"wide", dis:true, small:"до " + hhmm(s.restTo ?? 5)}) + BTN("wake", "sun", "Проснуться", {cls:"wide"});
  return BTN("lantern", "torch", "Выйти в путь", {cls:"primary tight"}) + BTN("prep", "swords", "Подготовка", {cls:"tight"}) + `<div class="services${L.smith || L.heal ? " two" : ""}">` + BTN("lodging", "moon", "Ночлег") + BTN("shop", "coins", "Лавка")
    + (L.smith ? BTN("smith", "axe", "Кузнец") : "") + (L.heal ? BTN("heal", "heal", "Лекарь", {dis:!cure || s.gold < cure, small:cure ? cure + " зол." : ""}) : "") + BTN("talk", "chat", "Разговор") + `</div>`;
}
function denHTML(){
  const q = state.place.den, L = loc();
  return (q.done ? "" : BTN("delve", "torch", "Идти глубже", {cls:"primary tight timed", small:L.seconds + " с"}) + BTN("camp", "tent", "Привал")) + BTN("ascend", "chev", "Подняться наверх", {cls:"wide" + (q.done ? " primary" : "")})
    + `<div class="chips way-note">${q.done ? "Здесь всё осмотрено" : q.step ? `Пройдено: ${q.step}. Дорогу дальше по рубежам здесь не ищут` : "Дорогу дальше по рубежам здесь не ищут"}</div>`;
}
function placeHTML(){
  const s = state, p = s.place, L = loc(); if (!p) return ""; if (P.inside(s)) return denHTML();
  const G = L.gate, more = [];
  for (const w of P.ways(s)) more.push([`way:${w.id}`, w.icon, w.label, {small:w.cost ? w.cost + " зол." : w.work ? BALANCE.path.work[w.id] + " с" + (w.luck < 1 ? ` · удача ${Math.round(w.luck * 100)}%` : "") : w.small, dis:w.cost > s.gold}]);
  if (P.canDescend(s)) more.push(["descend", "chev", DENS[p.den.id].entry, {small:p.den.step ? "вы там уже были" : "спуск"}]);
  if (P.canAskHosts(s)) more.push(["hosts", "fire", "К очагу", {small:"старый огонь"}]);
  /* an ambush ahead: first deal with it, the rest of the place waits */
  if (P.threat(s)) return more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (i ? "" : " primary")})).join("") + `<div class="chips way-note">Впереди засада: исследовать и отдыхать пока нельзя</div>`;
  let h = BTN("explore", "torch", "Исследовать", {cls:"tight timed" + (p.found && p.open ? "" : " primary"), small:L.seconds + " с"}) + BTN("camp", "tent", "Привал");
  h += more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (more.length % 2 && i === more.length - 1 ? " wide" : "")})).join("");
  if (p.found) h += BTN("onward", "map", "Путь дальше", {cls:"wide" + (p.open ? " primary" : ""), small:p.open ? "рубеж " + (p.frontier + 1) : G.short});
  else h += `<div class="chips way-note">Путь дальше ещё не найден${G && p.open ? `. ${G.open}` : ""}</div>`;
  return h;
}
function leaveNote(p){
  const rest = [!p.found ? "путь дальше не найден" : "путь дальше найден", L_GATE(p), p.den && p.den.seen && !p.den.done && "подземелье не пройдено", p.fire && p.fire.met && !p.fire.known && "старый очаг не запомнен"].filter(Boolean);
  return `<p class="note">Позади останется: ${PLACES[p.kind].name.toLowerCase()}, рубеж ${p.frontier} (${rest.join(", ")}). Вернуться именно в это место будет нельзя, для рубежа найдётся другое.</p>`;
}
const low = t => t[0].toLowerCase() + t.slice(1), L_GATE = p => { const G = PLACES[p.kind].gate; return G ? p.open ? low(G.open) : G.short : ""; };
Object.assign(ACTIONS, {
  onward(){
    const p = state.place; if (!p || !p.found) return;
    if (!p.open) return openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>${loc().way}</p><p class="note">${loc().gate.shut}</p><p>Что можно сделать: ${P.ways(state).map(w => low(w.label)).join(", ") || "осмотреться"}${p.den && PLACES[p.kind].dens && DENS[p.den.id].opens && !p.den.done ? ". Говорят, помочь может и тот, кто стучит внизу" : ""}.</p>`, []);
    send({k:"onward"}); /* already confirmed, see commandGuard in ui/mobile.js */
  },
});
