"use strict";
/* ================= wanderer's journal: a book with ribbon bookmarks ================= */
const BEAST_LORE = {
  bandit:"Беглые батраки и бывшие солдаты, сбившиеся в шайки. Поджидают одиноких путников у дорог. Почти каждый когда-то был кем-то другим.",
  wolf:"Отощавшие за войну волки потеряли страх перед людьми. Ходят стаями, а нападают поодиночке — самые голодные.",
  witch:"Травницы, ушедшие в лес слишком давно. Говорят, они помнят названия всех болезней и ни одного лекарства.",
  skeleton:"Старая стража склепа. Кости держит вместе не плоть, а клятва, данная при жизни.",
  ghoul:"Трупоеды роются в старых захоронениях. Пугливы на свету и бесстрашны в темноте.",
  cultist:"Последователи Бездны верят, что мир должен сгореть, чтобы начаться заново. Ножи они точат о надгробия.",
  knight:"Рыцари Владыки не снимают шлемов уже сотню лет. Никто не знает, остался ли под ними хоть кто-нибудь.",
  wraith:"Говорят, это невесты, не дождавшиеся женихов с войны. Их касание вытягивает тепло, будто они всё ещё пытаются согреться.",
  snow_wolf:"Белые волки тундры охотятся в метель: в ней их не видно совсем. Только глаза.",
  frost_ghoul:"Упыри, вмёрзшие в лёд ещё в прошлые зимы. Мороз сохранил их голод нетронутым.",
  frozen_knight:"Отряд, посланный к замку и застигнутый бурей. Они до сих пор ждут приказа отступать.",
  rat:"Жила при людях, ела их хлеб и выросла на нём. Людей стало меньше, а привычка осталась.",
  deserter:"Бросили знамя под стенами крепости и бредут куда глаза глядят. Убивают не от злобы, а от страха, что их узнают.",
  spider:"Пещерные пауки выросли на темноте и тишине старых рудников. Их нить прочна, как верёвка.",
  blind_ghoul:"Под землёй глаза не нужны. Эти твари слышат стук сердца за двадцать шагов.",
  convict:"Каторжники, бежавшие из рудников при обвале. Цепи они так и не сняли — теперь это их оружие.",
  lord:"Когда-то он правил этими землями. Теперь правит лишь залом, где луна всегда полная. Корона на нём горит холодным огнём.",
};
const ACH = [
  {id:"step", icon:"torch", name:"Первый шаг", desc:"Осмотреться за пределами лагеря", pts:5, test:s => s.stats.steps >= 1},
  {id:"blood", icon:"swords", name:"Первая кровь", desc:"Победить первого врага", pts:5, test:s => s.stats.kills >= 1},
  {id:"fire", icon:"fire", name:"Огонь в ночи", desc:"Разбить первый лагерь", pts:5, test:s => s.stats.camps >= 1},
  {id:"think", icon:"flame", name:"Тихие мысли", desc:"Записать три мысли у костра", pts:10, test:s => s.thoughts.length >= 3},
  {id:"hands", icon:"scroll", name:"Нужные руки", desc:"Выполнить пять заданий", pts:10, test:s => s.stats.quests >= 5},
  {id:"hunt", icon:"claw", name:"Охотник", desc:"Победить двадцать пять врагов", pts:10, test:s => s.stats.kills >= 25},
  {id:"lore", icon:"skull", name:"Знаток тварей", desc:"Встретить десять разных существ", pts:10, test:s => Object.keys(s.seen).length >= 10},
  {id:"week", icon:"moon", name:"Неделя в пути", desc:"Провести в дороге семь дней", pts:10, test:s => s.stats.days >= 7},
  {id:"far", icon:"map", name:"Дальние тропы", desc:"Открыть все прежние земли", pts:15, past:true, test:() => false},
  {id:"lord", icon:"helm", name:"Конец Владыки", desc:"Победить Владыку Чёрного замка", pts:25, past:true, test:s => !!s.bossDone},
  {id:"hearth", icon:"fire", name:"Свой огонь", desc:"Дойти до первого путевого очага", pts:15, test:s => s.record >= 10},
];
function jInit(){
  const s = state;
  s.seen = s.seen || {}; s.kills = s.kills || {}; s.thoughts = s.thoughts || []; s.qdone = s.qdone || [];
  s.ach = s.ach || {};
  s.stats = Object.assign({steps:0, kills:0, gold:0, quests:0, camps:0, days:1}, s.stats || {});
}
function checkAch(){
  for (const a of ACH) if (state.ach[a.id] == null && a.test(state)) {
    state.ach[a.id] = state.stats.days;
    say("title", `Запись в дневнике: ${a.name}`, {icon:"scroll", mood:"good"});
  }
}
const BOOK = {tab:"quests", sel:null, showDone:false, confirm:null};
const BOOK_TABS = [["quests","scroll","Задания","#8a2e24"],["beasts","skull","Бестиарий","#3e5a34"],["map","map","Записи о местах","#2e4a6a"],["skills","swords","Умения","#6a3a5a"],["notes","fire","Записи","#8a6a2a"]];
const bookWide = () => matchMedia("(min-width: 700px)").matches;
const locName = k => (PLACES[k] || {}).name || "Старые дороги";
const habitat = k => { const a = Object.values(PLACES).filter(L => L.enemies.includes(k)).map(L => L.name); return a.length ? a : ["дальние края"]; };
const jOrn = (sm) => `<div class="orn${sm ? " sm" : ""}" aria-hidden="true"></div>`;
const jPlace = (ic, t) => `<div class="jph">${icon(ic)}<p>${t}</p></div>`;

function openBook(tab){ if (tab) BOOK.tab = tab; BOOK.sel = null; BOOK.confirm = null; renderBook(); }
function renderBook(turn){
  const root = $("#overlayRoot"), sp = bookWide(), t = BOOK.tab;
  const [left, right] = {quests:pageQuests, beasts:pageBeasts, map:pageMap, skills:pageSkills, notes:pageNotes}[t]();
  const single = t === "notes" ? left + right : BOOK.sel != null ? `<button class="jback" data-jback>‹ Назад к списку</button>${right}` : left;
  const book = $("#bookOv .book");
  if (book) {
    const pages = book.querySelector(".pages"), keep = turn ? [] : [...pages.children].map(p => p.scrollTop);
    if (turn) bookTurn(book, pages, turn);
    book.classList.toggle("spread", sp);
    book.querySelectorAll(".ribbon").forEach(r => r.setAttribute("aria-selected", String(r.dataset.jtab === t)));
    pages.innerHTML = sp ? `<section class="page">${left}</section><section class="page">${right}</section>` : `<section class="page">${single}</section>`;
    [...pages.children].forEach((p, i) => { if (keep[i]) p.scrollTop = keep[i]; });
    pages.querySelectorAll("canvas[data-beast]").forEach(inkPortrait);
    return;
  }
  root.innerHTML = `<div class="book-ov" id="bookOv"><div class="book${sp ? " spread" : ""}" role="dialog" aria-modal="true" aria-label="Дневник странника">
    <nav class="ribbons" role="tablist">${BOOK_TABS.map(([k, ic, n, c]) => `<button class="ribbon" role="tab" aria-selected="${k === t}" aria-label="${n}" title="${n}" data-jtab="${k}" style="--rb:${c}">${icon(ic)}</button>`).join("")}</nav>
    <button class="book-x" data-jclose aria-label="Закрыть дневник">×</button>
    <span class="bk-c tl"></span><span class="bk-c tr"></span><span class="bk-c bl"></span><span class="bk-c br"></span>
    <div class="pages">${sp ? `<section class="page">${left}</section><section class="page">${right}</section>` : `<section class="page">${single}</section>`}</div>
  </div></div>`;
  root.querySelectorAll("canvas[data-beast]").forEach(inkPortrait);
  $("#bookOv").addEventListener("click", bookClick);
  requestAnimationFrame(() => { const b = $("#bookOv .book"); if (b) b.classList.add("live"); });
}
/* a page turn: a copy of the old spread lies on top and peels away in a few hard steps */
function bookTurn(book, pages, dir){
  snd("page");
  book.querySelectorAll(".pg-old").forEach(x => x.remove());
  if (reduceMotion) return;
  const old = pages.cloneNode(true), tops = [...pages.children].map(p => p.scrollTop);
  old.classList.add("pg-old", dir < 0 ? "back" : "fwd"); old.removeAttribute("id"); old.setAttribute("aria-hidden", "true");
  Object.assign(old.style, {left:pages.offsetLeft + "px", top:pages.offsetTop + "px", width:pages.offsetWidth + "px", height:pages.offsetHeight + "px"});
  book.appendChild(old);
  [...old.children].forEach((p, i) => p.scrollTop = tops[i] || 0);
  old.querySelectorAll("canvas[data-beast]").forEach(inkPortrait);
  old.addEventListener("animationend", () => old.remove());
  setTimeout(() => old.remove(), 600);
}
function bookClick(ev){
  const el = ev.target;
  if (el.id === "bookOv" || el.closest("[data-jclose]")) return closeSheet();
  const tb = el.closest("[data-jtab]");
  if (tb) {
    if (tb.dataset.jtab === BOOK.tab) return;
    const ks = BOOK_TABS.map(x => x[0]), dir = ks.indexOf(tb.dataset.jtab) > ks.indexOf(BOOK.tab) ? 1 : -1;
    BOOK.tab = tb.dataset.jtab; BOOK.sel = null; BOOK.confirm = null; return renderBook(dir);
  }
  if (el.closest("[data-jback]")) { BOOK.sel = null; return renderBook(-1); }
  if (el.closest("[data-jdone]")) { BOOK.showDone = !BOOK.showDone; BOOK.sel = null; return renderBook(); }
  const ab = el.closest("[data-jabandon]");
  if (ab) {
    const id = ab.dataset.jabandon;
    if (BOOK.confirm !== id) { BOOK.confirm = id; return renderBook(); }
    const q = state.quests.find(x => String(x.id) === id);
    state.quests = state.quests.filter(x => String(x.id) !== id);
    if (q) say("lore", `Вы вычёркиваете из дневника задание «${q.title}».`);
    BOOK.sel = null; BOOK.confirm = null; commit(); return renderBook();
  }
  const it = el.closest("[data-jsel]"); if (it) { if (BOOK.sel === it.dataset.jsel) return; const flip = !bookWide() && BOOK.tab !== "notes"; BOOK.sel = it.dataset.jsel; BOOK.confirm = null; renderBook(flip ? 1 : 0); }
}

/* --- quests --- */
function pageQuests(){
  const s = state;
  const items = s.quests.map(q => ({id:"q" + q.id, q})).concat(BOOK.showDone ? s.qdone.map((q, i) => ({id:"d" + i, q, past:true})) : []);
  if (bookWide() && BOOK.sel == null && items.length) BOOK.sel = items[0].id;
  const rows = items.map(({id, q, past}) => `<button class="jrow${BOOK.sel === id ? " on" : ""}${past ? " past" : ""}" data-jsel="${id}"><i class="gem ${past ? "g-past" : q.done ? "g-ready" : "g-act"}"></i><span><b>${q.title}</b><small>${locName(q.loc)}</small></span><em>${past ? "✓" : q.done ? "готово" : q.have + "/" + q.n}</em></button>`).join("");
  const left = `<h2 class="pg-h">Задания</h2>${jOrn()}
    <div class="jcols"><span>Задание</span><span>Ход</span></div>
    ${rows || `<p class="jempty">Пока ни одного задания. Листки с поручениями висят на доске в главном лагере.</p>`}
    <label class="jchk"><input type="checkbox" data-jdone${BOOK.showDone ? " checked" : ""}> Показать выполненные (${s.qdone.length})</label>`;
  const sel = items.find(x => x.id === BOOK.sel);
  if (!sel) return [left, jPlace("scroll", "Выберите задание, чтобы прочитать о нём.")];
  const q = sel.q, past = sel.past, where = q.type === "kill" ? "Где встретится" : locName(q.loc);
  const goal = q.type === "kill" ? `Победить: ${ENEMIES[q.key].name}` : `Осмотреться: ${locName(q.loc)}`;
  const right = `<div class="jd"><h3>${q.title}</h3>
    ${past ? `<div class="st">Выполнено · день ${q.day}</div>` : q.done ? `<div class="st ok">Награда ждёт в главном лагере</div>` : `<div class="st">В пути</div>`}
    ${jOrn()}
    <p class="where">${icon("map")}${where}</p>
    <p class="quote">«${q.desc}»</p>
    ${past ? "" : `<div class="goal"><span>${goal}</span><b>${Math.min(q.have, q.n)} / ${q.n}</b></div><div class="jbar"><i style="width:${Math.min(100, q.have / q.n * 100)}%"></i></div>`}
    <div class="lbl">Награды</div>${jOrn(true)}
    <div class="rws"><span class="rw"><i class="xp">XP</i>${q.xp}</span><span class="rw">${icon("coins")}${q.gold}</span></div>
    ${past ? "" : `<div class="jfoot"><button class="jbtn ghost" data-jabandon="${q.id}">${BOOK.confirm === String(q.id) ? "Точно вычеркнуть?" : "Отказаться"}</button></div>`}
  </div>`;
  return [left, right];
}

/* --- bestiary --- */
function pageBeasts(){
  const s = state, keys = Object.keys(ENEMIES).filter(k => s.seen[k] || habitat(k)[0] !== "дальние края"), known = keys.filter(k => s.seen[k]).length;
  if (bookWide() && BOOK.sel == null) BOOK.sel = keys.find(k => s.seen[k]) || keys[0];
  const rows = keys.map(k => { const seen = s.seen[k], e = ENEMIES[k];
    return `<button class="jrow${BOOK.sel === k ? " on" : ""}${seen ? "" : " unk"}" data-jsel="${k}"><i class="gem ${e.boss ? "g-boss" : seen ? "g-act" : "g-past"}"></i><span><b>${seen ? e.name : "???"}</b><small>${seen ? habitat(k).join(", ") : "Ещё не встречено"}</small></span><em>${s.kills[k] ? "×" + s.kills[k] : ""}</em></button>`; }).join("");
  const left = `<h2 class="pg-h">Бестиарий</h2>${jOrn()}<p class="jsub">Встречено существ: ${known} из ${keys.length}</p>${rows}`;
  const k = BOOK.sel;
  if (!k || !ENEMIES[k]) return [left, jPlace("skull", "Выберите существо.")];
  const e = ENEMIES[k], seen = s.seen[k], kills = s.kills[k] || 0;
  const right = `<div class="jd beast"><div class="portrait"><canvas width="60" height="90" data-beast="${k}" data-known="${seen ? 1 : 0}"></canvas></div>
    <h3>${seen ? e.name : "Неизвестное существо"}</h3>
    <div class="st">${seen ? (e.boss ? "Хозяин земель" : "Встречается: " + habitat(k).join(", ")) : "Ходят слухи: " + habitat(k).join(", ")}</div>${jOrn()}
    ${seen ? `<p class="quote">${BEAST_LORE[k] || ""}</p>
      ${kills ? `<div class="jstats3"><div><dt>Здоровье</dt><dd>${e.hp}</dd></div><div><dt>Атака</dt><dd>${e.atk}</dd></div><div><dt>Защита</dt><dd>${e.def}</dd></div></div><p class="jnote">Побеждено: ${kills}. Опыт за победу: ${e.xp}.</p>`
        : `<p class="jnote">Победите это существо, чтобы узнать его силу.</p>`}`
      : `<p class="jnote">Вы ещё не встречали это существо. Его тень в дневнике — всё, что о нём известно.</p>`}
  </div>`;
  return [left, right];
}
function inkPortrait(c){
  const k = c.dataset.beast, known = c.dataset.known === "1", img = new Image(), F = ENEMIES[k].sheet;
  img.onload = () => {
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
    if (F) { const sc = Math.floor(Math.min(c.width / 72, c.height / 46)) || 1; x.save(); x.translate((c.width + 60 * sc) / 2, c.height - 40 * sc - 4); x.scale(-sc, sc); x.drawImage(img, 2, 24, 62, 40, 0, 0, 62, 40); x.restore(); }
    else x.drawImage(img, 0, 0, c.width, c.height);
    if (!known) { x.globalCompositeOperation = "source-in"; x.fillStyle = "rgba(70,50,30,.5)"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "source-over"; }
  };
  img.src = F ? FOE_SHEETS[F].uri.idle : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(enemySVG(k).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" '));
}

/* --- places: where the hero stands now and what is left behind --- */
function placeRows(p){
  const L = PLACES[p.kind], mark = (ok, t) => `<div class="goal"><span>${t}</span><b>${ok ? "✓" : "—"}</b></div>`;
  return mark(p.found, p.found ? "Путь дальше найден" : "Найти путь дальше") + (L.gate ? mark(p.open, p.open ? "Засов снят" : "Снять засов с ворот") : "");
}
function pageMap(){
  const s = state, p = s.place, list = (p ? [{id:"now", p}] : []).concat((s.notes || []).map((n, i) => ({id:"n" + i, p:n, past:true})));
  if (bookWide() && BOOK.sel == null && list.length) BOOK.sel = list[0].id;
  const HOW = {onward:"Вы ушли дальше", back:"Вы вернулись на рубеж ниже", home:"Вы вернулись к главному огню", fell:"Вас вынесли отсюда без сил"};
  const left = `<h2 class="pg-h">Места</h2>${jOrn()}<p class="jsub">${s.record ? `Самый дальний рубеж: ${s.record}` : "Путь ещё не начат"}</p>
    ${list.map(({id, p, past}) => `<button class="jrow${BOOK.sel === id ? " on" : ""}${past ? " past" : ""}" data-jsel="${id}"><i class="gem ${past ? "g-past" : "g-act"}"></i><span><b>${PLACES[p.kind].name}</b><small>рубеж ${p.frontier}</small></span><em>${past ? "день " + p.day : "здесь"}</em></button>`).join("") || `<p class="jempty">Здесь появятся места, через которые вы пройдёте.</p>`}`;
  const sel = list.find(x => x.id === BOOK.sel); if (!sel) return [left, jPlace("map", "Выберите место.")];
  const q = sel.p, L = PLACES[q.kind];
  return [left, `<div class="jd"><h3>${L.name}</h3><div class="st${sel.past ? "" : " ok"}">Рубеж ${q.frontier} · ${sel.past ? HOW[q.how] || "" : "вы здесь"}</div>${jOrn()}
    ${placeRows(q)}
    <p class="jnote">Осмотрено: ${q.tries} ${plural(q.tries, "раз", "раза", "раз")}.${sel.past ? " Это место осталось позади, вернуться именно сюда уже нельзя." : ""}</p>
    <div class="lbl">Обитатели</div>${jOrn(true)}<p class="jtags">${[...new Set(L.enemies)].map(k => `<span>${s.seen[k] ? ENEMIES[k].name : "???"}</span>`).join("")}</p></div>`];
}

/* --- notes: the wanderer's own record --- */
function pageNotes(){
  const s = state, st = s.stats, pts = ACH.reduce((a, x) => a + (s.ach[x.id] != null ? x.pts : 0), 0);
  const stats = [["Исследований", st.steps], ["Врагов повержено", st.kills], ["Заданий выполнено", st.quests], ["Ночей у костра", st.camps], ["Золота добыто", st.gold], ["Самый дальний рубеж", s.record || "—"]];
  const left = `<h2 class="pg-h">Записи</h2>${jOrn()}
    <p class="jlead">${esc(s.name)} · уровень ${s.level}<br><span>${icon("moon")}День ${st.days} в пути</span></p>
    <dl class="jstats">${stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
    <div class="lbl">Мысли у костра</div>${jOrn(true)}
    ${s.thoughts.length ? s.thoughts.map(t => `<p class="quote">«${t}»</p>`).join("") : `<p class="jempty">Разбейте лагерь и задумайтесь у огня — здесь появятся ваши мысли.</p>`}`;
  const right = `<h2 class="pg-h">Достижения</h2><div class="jpts">${pts}<span> оч.</span></div>${jOrn()}
    ${ACH.filter(a => !a.past || s.ach[a.id] != null).map(a => { const got = s.ach[a.id] != null; return `<div class="jach${got ? " got" : ""}"><span class="medal">${icon(a.icon)}<b>${a.pts}</b></span><span><b>${a.name}</b><small>${got ? "✓ " : ""}${a.desc}${got ? ` · день ${s.ach[a.id]}` : ""}</small></span></div>`; }).join("")}`;
  return [left, right];
}
