"use strict";
/* ================= the road on this screen: what is under way and the buttons of a place ================= */
const secs = ms => Math.max(1, Math.ceil(ms / 1000)) + " с";
function whereLine(s = state){
  if (s.place) return `рубеж ${s.place.frontier} · рекорд ${s.record}`;
  return s.record ? `рекорд: рубеж ${s.record}` : "путь ещё не начат";
}

/* --- buttons --- */
function actHTML(){
  const s = state, a = s.act, all = P.total(s), left = P.left(s, clock());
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
  onward(){
    const p = state.place; if (!p || !p.found) return;
    if (!p.open) return openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>${loc().way}</p><p class="note">Двор закрыт на засов. Снимите его сами${p.host ? " или помогите старику с крысой" : ""}.</p>`, [{label:"Понятно", fn:() => {}}]);
    openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>Дорога открыта. Впереди рубеж ${p.frontier + 1}${p.frontier + 1 > state.record ? ", там вы ещё не были" : ""}. Можно остаться и ещё поискать добычу: путь никуда не денется.</p>${leaveNote(p)}`,
      [{label:"Идти дальше", icon:"torch", cls:"primary", fn:() => send({k:"onward"})}, {label:"Остаться", fn:() => {}}]);
  },
});
