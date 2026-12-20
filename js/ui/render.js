"use strict";
/* ================= render ================= */
function slotHTML(k){
  const id = state.equip[k];
  if (id) { const it = ITEMS[id]; return `<button class="slot on" data-slot="${k}" aria-label="${SLOTS[k].name}: ${it.name}"><span class="t-${it.tone}">${itemIcon(it)}</span></button>`; }
  return `<button class="slot" data-slot="${k}" aria-label="${SLOTS[k].name}: пусто">${icon(SLOTS[k].icon)}</button>`;
}
let lastInvSig = "";
function renderSheet(){
  $("#slotsL").innerHTML = LEFT.map(slotHTML).join("");
  $("#slotsR").innerHTML = RIGHT.map(slotHTML).join("");
  renderDoll();
  renderBag();
}
/* the pouch, the two parts of the bag and the cells of the one that is open */
let bagRes = false;
function renderBag(){
  const s = state, locked = s.mode === "combat" || s.mode === "dead";
  const place = (id, i, scrolls) => { const it = id && ITEMS[id], n = it ? R.atHand(s, id) : 0; return `<button class="cell${it ? " has" : ""}${it && !n ? " out" : ""}" data-${scrolls ? "belt" : "pouch"}="${i}" aria-label="${scrolls ? "Место для свитка" : "Место для зелья"} ${i + 1}: ${it ? it.name + ", " + n + " шт." : "пусто"}">${it ? `<span class="t-${it.tone}">${itemIcon(it)}</span><span class="cnt">${n}</span>` : `<span class="plus">+</span>`}</button>`; };
  $("#pouchBox").innerHTML = `<div class="pouch-head"><b>Подсумок</b></div><div class="pouch-cells"><small>Зелья</small><small>Свитки</small>${R.pouch(s).map((id, i) => place(id, i)).join("")}${R.belt(s).map((id, i) => place(id, i, true)).join("")}</div><p class="note">В бою под рукой только это. Первое зелье сразу на кнопке, свиток можно прочесть один за бой.</p>`;
  $("#bagTabs").innerHTML = [false, true].map(r => `<button class="btn${r === bagRes ? " on" : ""}" data-bag="${r ? 1 : 0}" aria-pressed="${r === bagRes}"><span>${r ? "Ресурсы" : "Вещи"} ${R.cells(s, r)}/${R.cap(r)}</span></button>`).join("") + `<button class="btn" data-sort${locked || s.inv.length < 2 ? " disabled" : ""}><span>Сортировать</span></button>`;
  const list = s.inv.map((x, i) => [x, i, R.loose(s, x)]).filter(([x, , n]) => n > 0 && R.isRes(x.id) === bagRes);
  let h = "";
  for (let k = 0; k < Math.max(R.cap(bagRes), list.length); k++) {
    const [x, i, n] = list[k] || [];
    if (x) { const it = ITEMS[x.id]; h += `<button class="cell has${x.fresh ? " new" : ""}" data-inv="${i}" aria-label="${it.name}${n > 1 ? ", " + n + " шт." : ""}"><span class="t-${it.tone}">${itemIcon(it)}</span>${it.stack ? `<span class="cnt">${n}</span>` : ""}</button>`; if (state.view === "sheet" && heroTab === "kit") delete x.fresh; }
    else h += `<div class="cell"></div>`;
  }
  $("#cells").innerHTML = h;
}
function renderStatus(){
  const s = state;
  s.hp = Math.min(s.hp, maxHp()); s.mp = Math.min(s.mp, maxMp());
  $("#lvl").textContent = "Ур. " + s.level;
  $("#hpNum").textContent = `${s.hp} / ${maxHp()}`;
  $("#mpNum").textContent = `${s.mp} / ${maxMp()}`;
  $("#hpBar").style.width = (s.hp / maxHp() * 100) + "%";
  $("#mpBar").style.width = (s.mp / maxMp() * 100) + "%";
  $("#xpBar").style.width = (s.xp / xpNext() * 100) + "%";
  $("#gold").textContent = s.gold;
  const sheet = s.view === "sheet";
  $("#dockSheet").classList.toggle("on", sheet); $("#dockSheet").setAttribute("aria-pressed", String(sheet));
  $("#arena").hidden = sheet; $("#sheetView").hidden = !sheet; $("#app").classList.toggle("sheeting", sheet);
}
function renderHead(){
  $("#stageHead").textContent = "";
  mobileHero();
}
const BTN = (act, ic, label, opts = {}) => `<button class="btn${opts.cls ? " " + opts.cls : ""}" data-act="${act}"${opts.dis ? " disabled" : ""}${opts.title ? ` title="${opts.title}"` : ""}>${icon(ic)}<span>${label}</span>${opts.small ? `<small>${opts.small}</small>` : ""}</button>`;
const CHIP = (act, ic, label, cost, dis, mod) => `<button class="btn chip" data-act="${act}"${dis ? " disabled" : ""}>${icon(ic)}<span>${label}</span>${mod > 1 ? `<span class="mod up" title="Погода усиливает">▲</span>` : mod < 1 ? `<span class="mod down" title="Погода ослабляет">▼</span>` : ""}${cost != null ? `<span class="cost">${cost}</span>` : ""}</button>`;
function renderActions(){
  const s = state, L = loc();
  let h = "";
  if (s.mode === "combat") {
    h += fightHTML();
  } else if (s.mode === "dead") {
    h += BTN("revive", "fire", "Очнуться", {cls:"wide primary"});
  } else if (s.mode === "camp") {
    if (s.sleeping) {
      h += napHTML();
      h += BTN("wake", "sun", "Проснуться", {cls:"wide"});
    } else {
      /* as everywhere: the way on is on the top left and golden, the stop is to the right of it */
      h += BTN("breakcamp", "torch", "В дорогу", {cls:"primary"}) + BTN("rest", "moon", "Отдохнуть");
      h += BTN("prep", "swords", "Подготовка") + BTN("reflect", "flame", "Поразмыслить", {dis:!!s.reflected}) + cookButton();
    }
  } else if (s.ask) {
    h += P.options(s).map(o => BTN("answer:" + o.id, "chev", o.label, {cls:"wide ask", dis:!o.ok, small:[o.cost && o.cost + " зол.", o.small].filter(Boolean).join(" · ")})).join("");
  } else if (s.act) {
    h += actHTML();
  } else if (s.inn && L.town) {
    if (s.sleeping) {
      h += BTN("noop", "moon", `Вы спите… ${hhmm(gameHour())}`, {cls:"wide", dis:true, small:"до " + hhmm(s.restTo ?? 7)});
      h += BTN("wake", "sun", "Проснуться", {cls:"wide"});
    } else {
      const cheap = Math.min(...REST_AT.map(r => innPrice(hoursUntil(r.h))));
      h += BTN("room", "moon", "Снять комнату…", {cls:"wide primary", dis:s.gold < cheap, small:`от ${cheap} зол.`});
      h += BTN("rumor", "chat", "Слушать разговоры");
      h += BTN("leaveInn", "map", "На улицу");
    }
  } else {
    h += L.main ? campHTML() : L.haven ? havenHTML() : placeHTML();
  }
  $("#actions").innerHTML = h;
  mobileLayout();
}
function plural(n, a, b, c){ n = Math.abs(n) % 100; const n1 = n % 10; if (n > 10 && n < 20) return c; if (n1 > 1 && n1 < 5) return b; if (n1 === 1) return a; return c; }
function commit(){ mobileTransitions(); renderStatus(); renderSheet(); renderHead(); renderActions(); renderArena(); sndAmbient(); save(); }
