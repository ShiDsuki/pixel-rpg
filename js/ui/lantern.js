"use strict";
/* ================= the lantern: known fires, the way out, places left behind; the chest of the main camp ================= */
const LAMP = {tab:"out", n:1};
const ROAD_WHY = {lantern:"Сначала возьмите фонарь у смотрителя.", closed:"До этой версты вы ещё не дошли.", inside:"Сначала поднимитесь наверх.", closer:"Из этого места фонарь ведёт только ближе к огню."};
function busyWhy(){
  const s = state;
  return s.mode === "combat" ? "Сначала закончите бой." : s.mode === "dead" ? "Сначала нужно очнуться." : s.sleeping ? "Вы спите. Дорога подождёт." : s.ask ? "Сначала решите, что ответить." : s.act ? s.act.kind === "road" ? "Вы уже в пути." : "Сначала закончите начатое." : s.mode === "camp" ? "Сначала сверните привал." : P.inside(s) ? "Под землёй уголёк молчит. Сначала поднимитесь наверх." : s.inn ? "Сначала выйдите из трактира." : "";
}
const strength = n => { const e = R.makeEnemy({...state, weather:"clear"}, "bandit", n); return `Враги здесь: около ${e.max} здоровья, обычный удар около ${Math.round(e.atk * BALANCE.fight.blow.hit)} до брони.`; };
function showLantern(tab){
  const s = state, p = s.place, max = p ? p.frontier - 1 : P.reach(s);
  if (tab) LAMP.tab = tab; else { LAMP.tab = p && max < 1 ? "fires" : "out"; LAMP.n = p ? max : Math.min(max, s.lastFrontier || 1); }
  LAMP.n = Math.max(1, Math.min(LAMP.n, max));
  const T = BALANCE.path.road, why = busyWhy() || (s.lantern ? "" : ROAD_WHY.lantern), n = LAMP.n;
  const tabs = `<div class="lamp-tabs">${[["fires", "fire", "Огни"], ...(!p || max >= 1 ? [["out", "torch", p ? "Ближе к огню" : "Вёрсты"]] : []), ["notes", "scroll", "Места"]].map(([k, ic, t]) => `<button class="btn${LAMP.tab === k ? " primary" : ""}" data-lamp="${k}">${icon(ic)}<span>${t}</span></button>`).join("")}</div>`;
  let body = why ? `<p class="note">${why}</p>` : "";
  if (LAMP.tab === "fires") {
    const row = (name, txt, btn) => `<div class="quest"><b>${icon("fire")}${name}</b>${btn}<p>${txt}</p></div>`;
    body += row("Главный лагерь", "Костёр, сундук, торговец и кузнец. Рядом вёрсты 1–9. По дороге одна или две встречи.", s.loc === "camp" ? `<button class="btn" disabled><span>Вы здесь</span></button>` : `<button class="btn" data-home${why ? " disabled" : ""}><span>Идти · ${T.home} с</span></button>`);
    for (const f of s.fires) body += row(f.name, `${HAVENS[f.kind].about} Рядом верста ${f.frontier}, от неё и встречи по дороге.`, s.haven === f.id ? `<button class="btn" disabled><span>Вы здесь</span></button>` : `<button class="btn" data-fire="${f.id}"${why ? " disabled" : ""}><span>Идти · ${T.home} с</span></button>`);
    for (const h of P.hearths(s).reverse()) body += row(`Путевой очаг ${h}`, `Отсюда расходятся дороги к вёрстам ${h}–${h + BALANCE.path.hearthEvery - 1}.`, `<button class="btn" data-hearth="${h}"${h > max ? " disabled" : ""}><span>Выбрать</span></button>`);
    body += `<p class="note">Следующий очаг загорится сам, когда вы впервые войдёте на версту ${P.hearthFor(s.record) + BALANCE.path.hearthEvery}.</p>`;
  } else if (p && max < 1) body += `<p>Ближе к огню только сам лагерь. Откройте «Знакомые огни», чтобы вернуться к нему.</p>`;
  else {
    const set = (v, t) => `<button class="btn" data-n="${v}"${v < 1 || v > max || v === n ? " disabled" : ""}><span>${t}</span></button>`;
    body += `<div class="lamp-pick">${set(n - 1, "−")}<b>Верста ${n}</b>${set(n + 1, "+")}</div><div class="lamp-quick">${set(1, "Первая")}${set(Math.max(1, n - 10), "−10")}${set(Math.min(max, n + 10), "+10")}${set(max, p ? "Соседняя" : "Дальняя")}</div>
      <p>${strength(n)} Место будет новым, каким именно, заранее не узнать. Дорога ${s.record ? T.out : T.first} с${s.record ? ", возможна одна встреча" : ""}.</p>`;
  }
  const buttons = [];
  if (LAMP.tab === "out" && !(p && max < 1)) buttons.unshift({label:p ? "Отойти" : "Выйти", icon:"torch", cls:"primary", dis:!!why, fn:() => { setTimeout(() => askRoad({n}), 0); }});
  openSheet(sheetHead("torch", `${loc().name} · ${whereLine()}`, "Фонарь") + tabs + body, buttons, ev => {
    const q = sel => { const b = ev.target.closest(sel); return b && !b.disabled ? b : null; };
    let b;
    if (b = q("[data-lamp]")) { if (b.dataset.lamp === "notes") openBook("map"); else showLantern(b.dataset.lamp); return true; }
    if (b = q("[data-n]")) { LAMP.n = +b.dataset.n; showLantern("out"); return true; }
    if (b = q("[data-hearth]")) { LAMP.n = +b.dataset.hearth; showLantern("out"); return true; }
    if (b = q("[data-fire]")) { askRoad({fire:+b.dataset.fire}); return true; }
    if (q("[data-home]")) { askRoad({camp:true}); return true; }
    return false;
  });
}
/* leaving a place ends its story: show what stays behind, then ask */
function askRoad(to){
  const p = state.place; if (!p) return closeSheet(), setOut(to);
  openSheet(sheetHead("torch", "Фонарь", to.camp ? "Вернуться к главному огню" : to.fire ? "Отправиться к знакомому огню" : `Вернуться на версту ${to.n}`) + leaveNote(p) + `<p class="note">Открыто до версты ${state.record}, это не пропадёт.${to.camp || to.fire ? ` Дорога займёт ${BALANCE.path.road.home} секунд, бой её приостановит.` : ""}</p>`,
    P.kept(state) ? [{label:"Остаться", cls:"primary", fn:() => {}}, {label:leaveLabel(), cls:"danger", fn:() => setOut(to)}] : [{label:"В дорогу", icon:"torch", cls:"primary", fn:() => setOut(to)}]);
}
function setOut(to){
  const s = state, why = P.roadBlock(s, to);
  if (why) { say("warn", ROAD_WHY[why] || busyWhy() || "Сейчас не получится."); return commit(); }
  send({k:"go", ...(to.fire ? {fire:to.fire} : {n:to.camp ? "camp" : to.n}), ...leftBehind()});
}

/* --- the chest --- */
function showChest(){
  const s = state, redraw = () => { const sh = $("#ov .sheet"); if (!sh) return; const top = sh.scrollTop; showChest(); $("#ov .sheet").scrollTop = top; };
  const row = (x, i, act, t) => { const it = ITEMS[x.id]; return `<div class="quest"><b><span class="t-${it.tone}">${itemIcon(it)}</span>${it.name}${x.n > 1 ? " ×" + x.n : ""}</b><button class="btn" data-${act}="${i}"><span>${t}</span></button></div>`; };
  openSheet(sheetHead("chest", `Занято ${s.chest.length} из ${BALANCE.chest}`, "Сундук") + `<h4>В сундуке</h4>` + (s.chest.map((x, i) => row(x, i, "fetch", "Взять")).join("") || `<p class="note">Пусто. Здесь вещи в безопасности, даже если вам не повезёт в пути.</p>`)
    + `<h4>В сумке · ${R.cells(s)} из ${BALANCE.bag}</h4>` + (s.inv.map((x, i) => row({id:x.id, n:x.n}, i, "store", R.loose(s, x) ? "Убрать" : "Из подсумка")).join("") || `<p class="note">Сумка пуста.</p>`), [], ev => {
    const a = ev.target.closest("[data-fetch]"), b = ev.target.closest("[data-store]"); if (!a && !b) return false;
    const i = +(a ? a.dataset.fetch : b.dataset.store), x = (a ? s.chest : s.inv)[i]; if (!x) return true;
    send({k:a ? "fetch" : "store", i, id:x.id}, ok => {
      if (ok) return redraw();
      const k = $("#ov .kind"); if (k) k.textContent = a ? "В сумке нет места" : "В сундуке нет места";
    });
    return true;
  });
}

/* --- test mode (?test) --- */
function showTest(){
  const s = state, t = s.test || {}, put = (act, b, p) => `<div class="quest"><b>${b}</b><button class="btn" data-t="${act}"><span>Включить</span></button><p>${p}</p></div>`;
  openSheet(sheetHead("gear", `Время ×${t.speed || 1}${t.find ? " · путь найдётся" : ""}`, "Проверка") + put("slow", "Обычное время", "Как у игроков.") + put("fast", "Время ×10", "Действия и дороги, начатые после этого, идут в десять раз быстрее.")
    + put("find", "Найти путь", "Ближайшее исследование найдёт путь наверняка. Один раз.") + put("raid", "Гость у костра", "Во время следующего сна на привале нападут на втором часу.") + (s.place ? P.SLOTS.map(g => put(g, groundWords(g).name, `Здесь появится нетронутый запас: ${groundWords(g).go.toLowerCase()}, ${P.workOf(g).tries} попыток.`)).join("") : "") + put("nine", "Начать с версты 9", "Будет открыто до версты 9, герой окажется на её новом месте.") + Object.keys(PLACES).filter(k => PLACES[k].wild).map(k => put(k, PLACES[k].name, "Сразу оказаться в таком месте.")).join(""), [], ev => {
    const b = ev.target.closest("[data-t]"); if (!b) return false;
    const what = b.dataset.t; const move = !/slow|fast|find|raid/.test(what) && !P.SLOTS.includes(what); if (move) closeSheet();
    send({k:"test", what}, move ? null : again(showTest)); return true;
  });
}
