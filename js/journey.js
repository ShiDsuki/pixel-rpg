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
const long = ms => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return ms < 60000 ? mins(ms) : h ? h + " ч" + (m % 60 ? " " + m % 60 + " мин" : "") : m + " мин"; };
const tries = n => n + " " + plural(n, "попытка", "попытки", "попыток");
const napping = () => state.mode === "camp" && !!state.sleeping;
const napLeft = () => state.sleepNext - clock() + (state.sleeping - 1) * (state.sleepStep || 0);
function napNext(){
  const n = WORLD.nap(state, 1), hp = n.hp - state.hp, mp = n.mp - state.mp, gain = [hp > 0 && "+" + hp + " ОЗ", mp > 0 && "+" + mp + " маны"].filter(Boolean).join(", ");
  return (gain || "Следующий час") + " через " + secs(state.sleepNext - clock());
}
const napHTML = () => `<div class="trip nap">${icon("moon")}<span><b id="napLeft">Сон · ещё ${mins(napLeft())}</b><small id="napNext">${napNext()}</small></span></div>`;
function napTick(){ const a = $("#napLeft"), b = $("#napNext"); if (a) a.textContent = "Сон · ещё " + mins(napLeft()); if (b) b.textContent = napNext(); }

/* --- buttons --- */
const actLeft = ms => state.act.kind === "hunt" ? "Охота · ещё " + (ms > 600000 ? Math.ceil(ms / 60000) + " мин" : mins(ms)) : secs(ms);
function actHTML(){
  const s = state, a = s.act, all = P.total(s), left = P.left(s, clock());
  if (a.kind === "hunt") return `<div class="trip nap hunt">${icon("claw")}<span><b id="actLeft">${actLeft(left)}</b><small>Завершено ${a.done} из ${a.n} · Мясо ×${a.got}</small></span></div>` + BTN("stop", "claw", "Прервать и забрать", {cls:"wide"});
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
  const G2 = P.gladeOf(s), kept = P.kept(s);
  if (G2 && !P.threat(s)) more.push(["hunt", "claw", "Охота", {small:G2.left ? "осталось " + G2.left : "дичь ушла", dis:!G2.left}]);
  if (kept && !P.threat(s)) more.push(["collect", "chest", "Забрать добычу", {small:kept + " шт."}]);
  if (P.canAskHosts(s)) more.push(["hosts", "fire", "К очагу", {small:"старый огонь"}]);
  /* an ambush ahead: first deal with it, the rest of the place waits */
  if (P.threat(s)) return more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (i ? "" : " primary")})).join("") + (G2 ? BTN("hunt", "claw", "Охота", {cls:"way wide", small:"сначала разберитесь с засадой", dis:true}) : "") + `<div class="chips way-note">Впереди засада: исследовать и отдыхать пока нельзя</div>`;
  let h = BTN("explore", "torch", "Исследовать", {cls:"tight timed" + (p.found && p.open ? "" : " primary"), small:L.seconds + " с"}) + BTN("camp", "tent", "Привал");
  h += more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (more.length % 2 && i === more.length - 1 ? " wide" : "")})).join("");
  if (p.found) h += BTN("onward", "map", "Путь дальше", {cls:"wide" + (p.open ? " primary" : ""), small:p.open ? "рубеж " + (p.frontier + 1) : G.short});
  else h += `<div class="chips way-note">Путь дальше ещё не найден${G && p.open ? `. ${G.open}` : ""}</div>`;
  return h;
}
function leaveNote(p){
  const rest = [!p.found ? "путь дальше не найден" : "путь дальше найден", L_GATE(p), p.den && p.den.seen && !p.den.done && "подземелье не пройдено", p.fire && p.fire.met && !p.fire.known && "старый очаг не запомнен", P.gladeOf(state) && p.glade.left && `охота: осталось ${p.glade.left}`].filter(Boolean);
  return `<p class="note">Позади останется: ${PLACES[p.kind].name.toLowerCase()}, рубеж ${p.frontier} (${rest.join(", ")}). Вернуться именно в это место будет нельзя, для рубежа найдётся другое.</p>${keptNote()}`;
}
/* the catch that did not fit the bag lies at the glade and stays there */
const pieces = n => n + " " + plural(n, "кусок", "куска", "кусков") + " мяса";
const keptNote = () => { const n = P.kept(state), one = n % 10 === 1 && n % 100 !== 11; return n ? `<p class="warn kept"><b>На поляне ${one ? "остался" : "осталось"} ${pieces(n)}.</b><br>Если уйдёте, забрать ${n === 1 ? "его" : "их"} уже не получится.</p>` : ""; };
const leaveLabel = () => `Оставить ${P.kept(state)} и уйти`, leftBehind = () => P.kept(state) ? {left:P.kept(state)} : {};
const low = t => t[0].toLowerCase() + t.slice(1), L_GATE = p => { const G = PLACES[p.kind].gate; return G ? p.open ? low(G.open) : G.short : ""; };
/* what the hunt promises is told before it starts; the stock belongs to this very glade */
function showHunt(){
  const s = state, g = P.gladeOf(s), H = BALANCE.hunt; if (!g || !P.canHunt(s)) return; const step = H.step / (s.test && s.test.speed || 1), list = P.hunts(s);
  const till = n => { const x = WORLD.huntTo(s, n); return "до " + hhmm(x.hour) + (x.days === 1 ? " завтра" : x.days ? ` через ${x.days} ${plural(x.days, "день", "дня", "дней")}` : ""); };
  const rows = list.map((n, i) => { const t = `${i < list.length - 1 || n === 1 ? tries(n) : n === 2 ? "Обе попытки" : "Все " + tries(n)} · ${till(n)}`; return `<button class="btn hunt-row" data-hunt="${n}"><span>${t}</span><b>${long(n * step)}</b></button>`; }).join("");
  openSheet(sheetHead("claw", `${loc().name} · осталось ${tries(g.left)} из ${H.tries}`, GROUNDS.glade.name) + `<p>Попытка длится ${long(step)}. Шанс добыть кусок мяса — ${Math.round(H.luck * 100)}%. Даже пустая попытка расходует запас.</p><p class="note">Здесь безопасно. Можно закрыть игру или прервать охоту и забрать добычу за полные попытки.</p>${s.inv.length >= BALANCE.bag && !count(H.gives) ? `<p class="warn">Сумка полна. Добыча останется на поляне. Если вы покинете это место или потерпите поражение, она будет утрачена.</p>` : ""}` + rows, [], ev => {
    const b = ev.target.closest("[data-hunt]"); if (!b) return false;
    closeSheet(); send({k:"hunt", n:+b.dataset.hunt}); return true;
  });
}
/* raw into ready by any fire */
function showCook(){
  const s = state, raw = Object.keys(ITEMS).find(id => ITEMS[id].cook && count(id)); if (!raw) return; const it = ITEMS[raw], out = ITEMS[it.cook], n = count(raw);
  const go = k => ({label:k === n && n > 1 ? `Пожарить всё ×${n}` : "Пожарить 1", icon:"fire", cls:k === n ? "primary" : "", fn:() => send({k:"cook", id:raw, n:k}, again(() => count(raw) ? showCook() : closeSheet())) || true});
  openSheet(sheetHead("fire", `${it.name} · ${n} шт.`, "Мясо на углях") + `<p>Из одного куска выходит одна порция. Готовится сразу, больше ничего не нужно.</p><p class="note">Порция сокращает час сна на привале с ${secs(BALANCE.camp.hour)} до ${secs(BALANCE.camp.fed)}. Готового в сумке: ${count(it.cook)}.</p>`, n > 1 ? [go(n), go(1)] : [go(1)]);
}
Object.assign(ACTIONS, {
  hunt:showHunt, cook:showCook,
  onward(){
    const p = state.place; if (!p || !p.found) return;
    if (!p.open) return openSheet(sheetHead("map", `${loc().name} · рубеж ${p.frontier}`, "Путь дальше") + `<p>${loc().way}</p><p class="note">${loc().gate.shut}</p><p>Что можно сделать: ${P.ways(state).map(w => low(w.label)).join(", ") || "осмотреться"}${p.den && PLACES[p.kind].dens && DENS[p.den.id].opens && !p.den.done ? ". Говорят, помочь может и тот, кто стучит внизу" : ""}.</p>`, []);
    send({k:"onward", ...leftBehind()}); /* already confirmed, see commandGuard in ui/mobile.js */
  },
});
