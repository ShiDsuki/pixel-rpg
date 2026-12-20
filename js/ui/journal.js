"use strict";
/* ================= wanderer's journal: a book with ribbon bookmarks ================= */
const BEAST_LORE = {
  bandit:"Беглые батраки и бывшие солдаты, сбившиеся в шайки. Поджидают одиноких путников у дорог. Почти каждый когда-то был кем-то другим.",
  wolf:"Отощавшие за войну волки потеряли страх перед людьми. Ходят стаями, а нападают поодиночке — самые голодные.",
  rat:"Жила при людях, ела их хлеб и выросла на нём. Людей стало меньше, а привычка осталась.",
  deserter:"Бросили знамя под стенами крепости и бредут куда глаза глядят. Убивают не от злобы, а от страха, что их узнают.",
  road_bolt:"Сидит за телегой и ждёт одиноких. Целится долго, стреляет больно. Вблизи теряется: самострел не для драки.",
  ditch_slime:"Обычная вода, в которой слишком долго никто не убирался. Пока собирается в ком, мягкая. Потом лучше закрыться.",
  boar:"Сбежал из обоза вместе с упряжью. Сначала роет землю, потом несётся. На рытье его и стоит ловить.",
  field_straw:"Кто-то поставил его стеречь межу и не сказал, когда хватит. Бьёт по широкой дуге, затем закрывается.",
  tollman:"Собирает пошлину, которую сам и придумал. Печать на грамоте поддельная: монета вместо колоса.",
  reeds:"Бросает дротики с настила, а потом ищет, в кого попал. Ивовые вешки в топи его работа.",
  barge:"Громила, которого выгнали отовсюду, кроме парома. Промахнувшись, долго ловит равновесие.",
  loophole:"Из тех же людей, что стоят с грамотами на тракте. Стреляет сверху, перезаряжает медленно.",
  outpost_orc:"Нанят стеречь вырубку и делает это честно. Топор у него тяжёлый: застряв в земле, выходит не сразу.",
  pit_miner:"Работает в шахте, где давно нет руды. Два удара ровных, третий с оттягом.",
  tunnel:"Родился под землёй и слышит, как у вас бьётся сердце. Закрывается чаще других.",
  spore:"Растёт там, где вода стоит годами. Перед тем как распустить споры, замирает. Это и есть ваш ход.",
  coffer:"Никто не помнит, был ли он когда-нибудь просто сундуком. После укуса не сразу закрывает пасть.",
  sluice:"Поставлен держать воду. Плита, ядро, удар, и так по кругу, уже третье столетие.",
  bridge:"Последний в списке дозоров. Приказа отойти ему не отдали. Он то закрыт, то замахивается.",
  bolt:"Остался у своей бойницы, когда остальные ушли. Прикрывает двор, которого уже некому брать.",
  engine:"Работа крепостных кузнецов. После двух ударов завод кончается, и ключ проворачивается сам.",
  grave:"Лёг в землю с ключами от сторожки и встал вместе с ними. Ходит одним и тем же кругом.",
  ghoul:"Приходит туда, где пахнет известью. Сразу бросается, отступать не умеет.",
  keener:"Зовёт по имени тех, кого нет рядом. Перед криком набирает воздух, и тогда его можно перебить.",
  bone_scribe:"Дописывает на плитах имена. Пока строка не окончена, она ничего не значит.",
};
const BOOK = {tab:"quests", sel:null, showDone:false, confirm:null};
const BOOK_TABS = [["quests","scroll","Задания","#8a2e24"],["beasts","skull","Бестиарий","#3e5a34"],["map","map","Записи о местах","#2e4a6a"],["skills","swords","Изученное","#6a3a5a"],["notes","fire","Записи","#8a6a2a"]];
const bookWide = () => matchMedia("(min-width: 700px)").matches;
const locName = k => (PLACES[k] || {}).name || "Неизвестное место";
const habitat = k => { const a = [...Object.values(PLACES), ...Object.values(DENS)].filter(L => L.enemies.includes(k) || L.end && L.end.foe === k || (L.ways || []).some(w => w.foe === k)).map(L => L.name); return a.length ? a : ["в пути"]; };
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
    mobileBook();
    pages.querySelectorAll("canvas[data-beast]").forEach(inkPortrait);
    return;
  }
  root.innerHTML = `<div class="book-ov" id="bookOv"><div class="book${sp ? " spread" : ""}" role="dialog" aria-modal="true" aria-label="Дневник странника">
    <nav class="ribbons" role="tablist">${BOOK_TABS.map(([k, ic, n, c]) => `<button class="ribbon" role="tab" aria-selected="${k === t}" aria-label="${n}" title="${n}" data-jtab="${k}" style="--rb:${c}">${icon(ic)}</button>`).join("")}</nav>
    <button type="button" class="book-x" data-jclose aria-label="Закрыть дневник">${closeMark}</button>
    <span class="bk-c tl"></span><span class="bk-c tr"></span><span class="bk-c bl"></span><span class="bk-c br"></span>
    <div class="pages">${sp ? `<section class="page">${left}</section><section class="page">${right}</section>` : `<section class="page">${single}</section>`}</div>
  </div></div>`;
  root.querySelectorAll("canvas[data-beast]").forEach(inkPortrait);
  $("#bookOv").addEventListener("click", bookClick);
  mobileBook();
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
    BOOK.sel = null; BOOK.confirm = null; send({k:"dropQuest", id:+id}, () => { if ($("#bookOv")) renderBook(); }); return;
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
  const s = state, keys = Object.keys(ENEMIES), known = keys.filter(k => s.seen[k]).length;
  if (bookWide() && BOOK.sel == null) BOOK.sel = keys.find(k => s.seen[k]) || keys[0];
  const rows = keys.sort((a,b) => !!s.seen[b] - !!s.seen[a]).map(k => { const seen = s.seen[k], e = ENEMIES[k];
    return `<button class="jrow${BOOK.sel === k ? " on" : ""}${seen ? "" : " unk"}" data-jsel="${k}"><i class="gem ${e.boss ? "g-boss" : seen ? "g-act" : "g-past"}"></i><span><b>${seen ? e.name : "???"}</b><small>${seen ? habitat(k).join(", ") : "Ещё не встречено"}</small></span><em>${s.kills[k] ? "×" + s.kills[k] : ""}</em></button>`; }).join("");
  const left = `<h2 class="pg-h">Бестиарий</h2>${jOrn()}<p class="jsub">Встречено существ: ${known} из ${keys.length}</p>${rows}`;
  const k = BOOK.sel;
  if (!k || !ENEMIES[k]) return [left, jPlace("skull", "Выберите существо.")];
  const e = ENEMIES[k], seen = s.seen[k], kills = s.kills[k] || 0;
  const right = `<div class="jd beast"><div class="portrait"><canvas width="60" height="90" data-beast="${k}" data-known="${seen ? 1 : 0}"></canvas></div>${seen && e.stub ? `<p class="jnote" style="text-align:center">рисунок: ${e.stub}</p>` : ""}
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
  const k = c.dataset.beast, known = c.dataset.known === "1", img = new Image();
  img.onload = () => {
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    if (!known) { x.globalCompositeOperation = "source-in"; x.fillStyle = "rgba(70,50,30,.5)"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "source-over"; }
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(enemySVG(k).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" '));
}

/* --- places: where the hero stands now and what is left behind --- */
function placeRows(p){
  const L = PLACES[p.kind], mark = (ok, t) => `<div class="goal"><span>${t}</span><b>${ok ? "✓" : "—"}</b></div>`;
  return mark(p.found, p.found ? "Путь дальше найден" : "Найти путь дальше") + (L.gate ? mark(p.open, p.open ? L.gate.open : L.gate.todo) : "") + (p.den && p.den.seen ? mark(p.den.done, `${DENS[p.den.id].name}${p.den.done ? ": пройдено" : ""}`) : "") + (p.fire && p.fire.met ? mark(p.fire.known, p.fire.known ? "Огонь запомнен: " + p.fire.name : "Старый очаг") : "") + P.SLOTS.filter(g => p[g] && p[g].seen).map(g => { const T = P.groundText(g, p.kind); return `<div class="goal"><span>${T.name}${p[g].left ? "" : ": " + T.spent}</span><b>${p[g].left} из ${P.workOf(g).tries}</b></div>`; }).join("");
}
function pageMap(){
  const s = state, p = s.place, list = (p ? [{id:"now", p}] : []).concat((s.notes || []).map((n, i) => ({id:"n" + i, p:n, past:true})));
  if (bookWide() && BOOK.sel == null && list.length) BOOK.sel = list[0].id;
  const HOW = {onward:"Вы ушли дальше", back:"Вы вернулись на версту ниже", home:"Вы вернулись к главному огню", fire:"Вы ушли к знакомому огню", fell:"Вас вынесли отсюда без сил"};
  const left = `<h2 class="pg-h">Места</h2>${jOrn()}<p class="jsub">${s.record ? `Открыто до версты ${s.record}` : "Путь ещё не начат"}</p>
    ${list.map(({id, p, past}) => `<button class="jrow${BOOK.sel === id ? " on" : ""}${past ? " past" : ""}" data-jsel="${id}"><i class="gem ${past ? "g-past" : "g-act"}"></i><span><b>${PLACES[p.kind].name}</b><small>верста ${p.frontier}</small></span><em>${past ? "день " + p.day : "здесь"}</em></button>`).join("") || `<p class="jempty">Здесь появятся места, через которые вы пройдёте.</p>`}`;
  const sel = list.find(x => x.id === BOOK.sel); if (!sel) return [left, jPlace("map", "Выберите место.")];
  const q = sel.p, L = PLACES[q.kind];
  return [left, `<div class="jd"><h3>${L.name}</h3><div class="st${sel.past ? "" : " ok"}">Верста ${q.frontier} · ${sel.past ? HOW[q.how] || "" : "вы здесь"}</div>${jOrn()}
    ${placeRows(q)}
    <p class="jnote">Осмотрено: ${q.tries} ${plural(q.tries, "раз", "раза", "раз")}.${sel.past ? " Это место осталось позади, вернуться именно сюда уже нельзя." : ""}</p>
    <div class="lbl">Обитатели</div>${jOrn(true)}<p class="jtags">${[...new Set(L.enemies)].filter(k => (ENEMIES[k].from || 1) <= q.frontier).map(k => `<span>${s.seen[k] ? ENEMIES[k].name : "???"}</span>`).join("")}</p></div>`];
}

/* --- notes: the wanderer's own record --- */
function pageNotes(){
  const s = state, st = s.stats, pts = ACH.reduce((a, x) => a + (s.ach[x.id] != null ? x.pts : 0), 0);
  const stats = [["Исследований", st.steps], ["Врагов повержено", st.kills], ["Заданий выполнено", st.quests], ["Ночей у костра", st.camps], ["Подземелий пройдено", st.dens], ["Золота добыто", st.gold], ["Открыто до версты", s.record || "—"]];
  const left = `<h2 class="pg-h">Записи</h2>${jOrn()}
    <p class="jlead">${esc(s.name)} · уровень ${s.level}<br><span>${icon("moon")}День ${st.days} в пути</span></p>
    <dl class="jstats">${stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
    <div class="lbl">Памятки</div>${jOrn(true)}
    ${Object.keys(s.signs).map(k => `<p class="jnote"><b>${SIGNS[k].name}.</b> ${SIGNS[k].desc}</p>`).join("") || `<p class="jempty">Вещи, по которым вас узнают в пути, будут записаны здесь.</p>`}
    <div class="lbl">Мысли у костра</div>${jOrn(true)}
    ${s.thoughts.length ? s.thoughts.map(t => `<p class="quote">«${t}»</p>`).join("") : `<p class="jempty">Разбейте лагерь и задумайтесь у огня — здесь появятся ваши мысли.</p>`}`;
  const right = `<h2 class="pg-h">Достижения</h2><div class="jpts">${pts}<span> оч.</span></div>${jOrn()}
    ${ACH.map(a => { const got = s.ach[a.id] != null; return `<div class="jach${got ? " got" : ""}"><span class="medal">${icon(a.icon)}<b>${a.pts}</b></span><span><b>${a.name}</b><small>${got ? "✓ " : ""}${a.desc}${got ? ` · день ${s.ach[a.id]}` : ""}</small></span></div>`; }).join("")}`;
  return [left, right];
}
