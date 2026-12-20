"use strict";
/* ================= the road on this screen: what is under way and the buttons of a place ================= */
const secs = ms => Math.max(1, Math.ceil(ms / 1000)) + " с";
function whereLine(s = state){
  if (P.inside(s)) return `верста ${s.place.frontier} · ${P.denOf(s).under}`;
  if (s.place) return `верста ${s.place.frontier} · открыто до ${s.record}`;
  return s.record ? `открыто до версты ${s.record}` : "путь ещё не начат";
}

/* --- asleep by the fire in the wild: how long is left and what the next hour brings --- */
const mins = ms => { const n = Math.max(1, Math.ceil(ms / 1000)); return n < 60 ? n + " с" : Math.floor(n / 60) + " мин" + (n % 60 ? " " + n % 60 + " с" : ""); };
const long = ms => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return ms < 60000 ? mins(ms) : h ? h + " ч" + (m % 60 ? " " + m % 60 + " мин" : "") : m + " мин"; };
const tries = n => n + " " + plural(n, "попытка", "попытки", "попыток");
const napping = () => state.mode === "camp" && !!state.sleeping;
const napLeft = () => state.sleepNext - clock() + (state.sleeping - 1) * (state.sleepStep || 0);
function napNext(){
  const n = WORLD.nap(state, 1), hp = n.hp - state.hp, mp = n.mp - state.mp, gain = [hp > 0 && "+" + hp + " здоровья", mp > 0 && "+" + mp + " маны"].filter(Boolean).join(", ");
  return (gain || "Следующий час") + " через " + secs(state.sleepNext - clock());
}
const napHTML = () => `<div class="trip nap">${icon("moon")}<span><b id="napLeft">Сон · ещё ${mins(napLeft())}</b><small id="napNext">${napNext()}</small></span></div>`;
function napTick(){ const a = $("#napLeft"), b = $("#napNext"); if (a) a.textContent = "Сон · ещё " + mins(napLeft()); if (b) b.textContent = napNext(); }

/* --- buttons --- */
/* the ground the hero works at now, with the words for this kind of place */
const groundWords = g => P.groundText(g, state.place && state.place.kind), working = () => { const g = P.slotOf(state.act); return g && groundWords(g); };
const actLeft = ms => working() ? working().go + " · ещё " + (ms > 600000 ? Math.ceil(ms / 60000) + " мин" : mins(ms)) : secs(ms);
/* the filled share of the bar comes from the clock, in 30 steps: a CSS animation would start over each time the hidden buttons come back */
const tripShare = (left, all) => Math.floor(30 * Math.min(1, Math.max(0, 1 - left / all))) / 30;
function actHTML(){
  const s = state, a = s.act, all = P.total(s), left = P.left(s, clock()), at = working();
  if (at) return `<div class="trip nap hunt">${icon(at.icon)}<span><b id="actLeft">${actLeft(left)}</b><small>Завершено ${a.done} из ${a.n} · ${at.short} ×${a.got}</small></span></div>` + BTN("stop", at.icon, "Прервать и забрать", {cls:"wide"});
  const name = a.kind === "work" ? (a.what === "kindle" ? "Разжигаете старую печь" : PLACES[s.place.kind].ways.find(w => w.id === a.what).work) + "…" : a.kind !== "road" ? loc().going + "…" : a.to.camp ? "Дорога к главному огню" : a.to.fire ? "Дорога: " + s.fires.find(f => f.id === a.to.fire).name : `Дорога к версте ${a.to.n}`;
  const h = `<div class="trip wide" style="--trip:${tripShare(left, all)}">${icon(a.kind === "work" ? "chest" : "torch")}<span>${name}</span><b id="actLeft">${secs(left)}</b></div>`;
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
    + `<div class="chips way-note">${q.done ? "Здесь всё осмотрено" : q.step ? `Пройдено: ${q.step}. Дорогу к новым вёрстам здесь не ищут` : "Дорогу к новым вёрстам здесь не ищут"}</div>`;
}
function placeHTML(){
  const s = state, p = s.place, L = loc(); if (!p) return ""; if (P.inside(s)) return denHTML();
  const G = L.gate, more = [];
  for (const w of P.ways(s)) more.push([`way:${w.id}`, w.icon, w.label, {small:w.cost ? w.cost + " зол." : w.work ? BALANCE.path.work[w.id] + " с" + (w.luck < 1 ? ` · удача ${Math.round(w.luck * 100)}%` : "") : w.small, dis:w.cost > s.gold}]);
  if (P.canDescend(s)) more.push(["descend", "chev", DENS[p.den.id].entry, {small:p.den.step ? "вы там уже были" : "спуск"}]);
  const kept = P.kept(s), works = P.grounds(s).map(g => [GROUNDS[g].act, groundWords(g), p[g].left]);
  if (!P.threat(s)) for (const [k, g, n] of works) more.push([k, g.icon, g.go, {small:n ? "осталось " + n : g.spent, dis:!n}]);
  if (kept && !P.threat(s)) more.push(["collect", "chest", "Забрать добычу", {small:kept + " шт."}]);
  if (P.canAskHosts(s)) more.push(["hosts", "fire", "К очагу", {small:"старый огонь"}]);
  /* an ambush ahead: first deal with it, the rest of the place waits */
  if (P.threat(s)) return more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (i ? "" : " primary")})).join("") + works.map(([k, g]) => BTN(k, g.icon, g.go, {cls:"way wide", small:"сначала разберитесь с засадой", dis:true})).join("") + `<div class="chips way-note">Впереди засада: исследовать и отдыхать пока нельзя</div>`;
  let h = BTN("explore", "torch", "Исследовать", {cls:"tight timed" + (p.found && p.open ? "" : " primary"), small:L.seconds + " с"}) + BTN("camp", "tent", "Привал");
  h += more.map(([k, ic, t, o], i) => BTN(k, ic, t, {...o, cls:"way" + (more.length % 2 && i === more.length - 1 ? " wide" : "")})).join("");
  if (p.found) h += BTN("onward", "map", "Путь дальше", {cls:"wide" + (p.open ? " primary" : ""), small:p.open ? "верста " + (p.frontier + 1) : G.short});
  else h += `<div class="chips way-note">Путь дальше ещё не найден${G && p.open ? `. ${G.open}` : ""}</div>`;
  return h;
}
function leaveNote(p){
  const rest = [!p.found ? "путь дальше не найден" : "путь дальше найден", L_GATE(p), p.den && p.den.seen && !p.den.done && "подземелье не пройдено", p.fire && p.fire.met && !p.fire.known && "старый очаг не запомнен", ...P.grounds(state).map(g => p[g].left && `${low(groundWords(g).go)}: осталось ${p[g].left}`)].filter(Boolean);
  return `<p class="note">Позади останется: ${PLACES[p.kind].name.toLowerCase()}, верста ${p.frontier} (${rest.join(", ")}). Вернуться именно в это место будет нельзя, для этой версты найдётся другое.</p>${keptNote()}`;
}
/* what did not fit the bag lies at its ground and stays there */
const one = n => n % 10 === 1 && n % 100 !== 11, pieces = (id, n) => n + " " + plural(n, ...ITEMS[id].unit), Cap = x => x[0].toUpperCase() + x.slice(1);
const keptNote = () => { const a = P.held(state), n = P.kept(state); return n ? `<p class="warn kept"><b>${a.map(([id, k, g]) => `${Cap(groundWords(g).where)} ${one(k) ? "остался" : "осталось"} ${pieces(id, k)}.`).join(" ")}</b><br>Если уйдёте, забрать ${n === 1 ? "его" : "их"} уже не получится.</p>` : ""; };
const leaveLabel = () => `Оставить ${P.kept(state)} и уйти`, leftBehind = () => P.kept(state) ? {left:P.kept(state)} : {};
const low = t => t[0].toLowerCase() + t.slice(1), L_GATE = p => { const G = PLACES[p.kind].gate; return G ? p.open ? low(G.open) : G.short : ""; };
/* what the work promises is told before it starts; the stock belongs to this very place */
const untilHour = n => { const x = WORLD.huntTo(state, n); return "до " + hhmm(x.hour) + (x.days === 1 ? " завтра" : x.days ? ` через ${x.days} ${plural(x.days, "день", "дня", "дней")}` : ""); };
const ROW = (attr, left, right, dis) => `<button class="btn hunt-row" ${attr}${dis ? " disabled" : ""}><span>${left}</span><b>${right}</b></button>`;
const WORK_TEXT = {
  glade:(H, g, step) => [`${loc().name} · осталось ${tries(g.left)} из ${H.tries}`, `<p>Попытка длится ${long(step)}. Шанс добыть кусок мяса — ${Math.round(H.luck * 100)}%. Даже пустая попытка расходует запас.</p><p class="note">Здесь безопасно. Можно закрыть игру или прервать охоту и забрать добычу за полные попытки. Но бой в этом месте распугает часть дичи.</p>`],
  herbs:(H, g, step) => [loc().name, `<p>Осталось ${g.left} из ${H.tries} попыток. За ${long(step).replace(/мин$/, "минут")} вы соберёте 1 пучок.</p><p>На отвар нужно ${BALANCE.brew.n} пучка. В сумке ${count(H.gives) ? "уже " + count(H.gives) : "пока нет"}.</p><p class="note">Здесь безопасно. Сбор продолжится при закрытой игре.</p>`],
};
const WORK_SPAN = {
  glade:(n, all) => !all || n === 1 ? tries(n) : n === 2 ? "Обе попытки" : "Все " + tries(n),
  herbs:(n, all) => { const t = n + " " + plural(n, "пучок", "пучка", "пучков"); return !all || n === 1 ? t : n === 2 ? "Оба пучка" : "Все " + t; },
};
function showWork(g){
  const s = state, x = P.groundOf(s, g); if (!x || !P.canWork(s, g)) return; const H = P.workOf(g), T = groundWords(g), step = H.step / (s.test && s.test.speed || 1), list = P.spans(s, g), [kind, text] = WORK_TEXT[g](H, x, step);
  const rows = list.map((n, i) => ROW(`data-work="${n}"`, `${WORK_SPAN[g](n, i === list.length - 1)} · ${untilHour(n)}`, long(n * step))).join("");
  openSheet(sheetHead(T.icon, kind, T.name) + text + (!R.room(s, H.gives) ? `<p class="warn">В сумке нет места для ресурсов. ${T.stay}</p>` : "") + rows, [], ev => {
    const b = ev.target.closest("[data-work]"); if (!b) return false;
    closeSheet(); send({k:"work", at:g, n:+b.dataset.work}); return true;
  });
}
/* by any fire: raw into ready, herbs into mana. Opening it spends nothing; every row says what it takes and what it gives */
const rawMeat = () => Object.keys(ITEMS).find(id => ITEMS[id].cook && count(id)), canBrew = () => count(BALANCE.brew.id) >= BALANCE.brew.n;
const brewSmall = () => { const b = BALANCE.brew, m = WORLD.brewGain(state); return !canBrew() ? `есть ${count(b.id)} из ${b.n}` : m ? `${b.n} пучка · ${state.mp} → ${state.mp + m}` : "мана полная"; };
function showCook(what){
  const s = state, raw = what === "brew" ? null : rawMeat(), herbs = what !== "meat" && count(BALANCE.brew.id) > 0 && (canBrew() || !raw); if (!raw && !herbs) return closeSheet();
  const cooked = () => again(() => rawMeat() && what !== "brew" || canBrew() && WORLD.brewGain(state) ? showCook(what) : closeSheet()), it = ITEMS[raw], n = raw ? count(raw) : 0, b = BALANCE.brew, m = WORLD.brewGain(s);
  const fry = `<p class="note">Порция сокращает час сна на привале с ${secs(BALANCE.camp.hour)} до ${secs(BALANCE.camp.fed)}. Готового в сумке: ${raw ? count(it.cook) : 0}.</p>`;
  if (!herbs) {
    const go = k => ({label:k === n && n > 1 ? `Пожарить всё ×${n}` : "Пожарить 1", icon:"fire", cls:k === n ? "primary" : "", fn:() => send({k:"cook", id:raw, n:k}, cooked()) || true});
    return openSheet(sheetHead("fire", `${it.name} · ${n} шт.`, "Мясо на углях") + `<p>Из одного куска выходит одна порция. Готовится сразу, больше ничего не нужно.</p>` + fry, n > 1 ? [go(n), go(1)] : [go(1)]);
  }
  const portion = k => k + " " + plural(k, "порция", "порции", "порций");
  const rows = raw ? (n > 1 ? ROW(`data-fry="${n}"`, `Пожарить всё ×${n}`, portion(n)) : "") + ROW(`data-fry="1"`, "Пожарить 1", portion(1)) : "";
  const brew = ROW("data-brew", m && canBrew() ? `Отвар · +${m} маны` : "Заварить отвар", brewSmall(), !m || !canBrew());
  openSheet(sheetHead("fire", raw ? `Мясо: ${n} · травы: ${count(b.id)}` : `${ITEMS[b.id].name} · ${count(b.id)} шт.`, raw ? "Приготовить" : "Травяной отвар")
    + (raw ? fry : "") + `<p${raw ? ' class="note"' : ""}>${b.n} пучка дают до ${b.mana} маны сразу: отвар заваривают и выпивают у огня.</p>` + rows + brew, [], ev => {
    const f = ev.target.closest("[data-fry]"), w = ev.target.closest("[data-brew]"); if (!f && !w) return false;
    if (!(f || w).disabled && !busy) send(f ? {k:"cook", id:raw, n:+f.dataset.fry} : {k:"brew"}, cooked()); return true;
  });
}
/* one button by the fire: meat alone and herbs alone each keep their own short way */
function cookButton(){
  const raw = rawMeat(), n = raw ? count(raw) : 0, h = count(BALANCE.brew.id);
  if (raw && canBrew()) return BTN("cook", "fire", "Приготовить", {cls:"wide", small:`мясо ${n} · травы ${h}`});
  return raw ? BTN("cook", "fire", "Пожарить мясо", {cls:"wide", small:"есть " + n}) : h ? BTN("cook", "fire", "Травяной отвар", {cls:"wide", small:brewSmall()}) : "";
}
Object.assign(ACTIONS, {
  ...Object.fromEntries(P.SLOTS.map(g => [GROUNDS[g].act, () => showWork(g)])), cook:() => showCook(),
  onward(){
    const p = state.place; if (!p || !p.found) return;
    if (!p.open) return openSheet(sheetHead("map", `${loc().name} · верста ${p.frontier}`, "Путь дальше") + `<p>${loc().way}</p><p class="note">${loc().gate.shut}</p><p>Что можно сделать: ${P.ways(state).map(w => low(w.label)).join(", ") || "осмотреться"}${p.den && PLACES[p.kind].dens && DENS[p.den.id].opens && !p.den.done ? ". Говорят, помочь может и тот, кто стучит внизу" : ""}.</p>`, []);
    send({k:"onward", ...leftBehind()}); /* already confirmed, see commandGuard in ui/mobile.js */
  },
});
