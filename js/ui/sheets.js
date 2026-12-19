"use strict";
/* ================= bottom sheet ================= */
function closeSheet(){ $("#overlayRoot").innerHTML = ""; }
function openSheet(html, buttons, onClick){
  const root = $("#overlayRoot");
  root.innerHTML = `<div class="overlay" id="ov"><div class="frame sheet" role="dialog" aria-modal="true">${html}<div class="row">${buttons.map((b, i) => `<button class="btn${b.cls ? " " + b.cls : ""}" data-i="${i}"${b.dis ? " disabled" : ""}>${b.icon ? icon(b.icon) : ""}<span>${b.label}</span></button>`).join("")}</div></div></div>`;
  decorate(root);
  $("#ov").addEventListener("click", ev => {
    if (ev.target.id === "ov") return closeSheet();
    if (onClick && onClick(ev)) return;
    const b = ev.target.closest("[data-i]"); if (!b) return;
    const keep = buttons[+b.dataset.i].fn();
    if (!keep) closeSheet();
  });
  const first = root.querySelector(".btn:not(:disabled)"); first && first.focus({preventScroll:true});
}
function itemProps(it){
  const p = [], id = Object.keys(ITEMS).find(k => ITEMS[k] === it), up = R.forged(state, id), k = up && R.forgeKind(id);
  if (it.atk || k === "atk") p.push(`+${(it.atk || 0) + (k === "atk" ? up : 0)} к атаке${k === "atk" ? ` (кузнец: +${up})` : ""}`);
  if (it.def || k === "def") p.push(`+${(it.def || 0) + (k === "def" ? up : 0)} к защите${k === "def" ? ` (кузнец: +${up})` : ""}`);
  if (it.mp) p.push(`+${it.mp} к мане`);
  if (it.crit) p.push(`+${Math.round(it.crit * 100)}% крит`);
  if (it.flee) p.push(`+${Math.round(it.flee * 100)}% к побегу`);
  if (it.block) p.push(`+${Math.round(it.block * 100)}% блок`);
  if (it.cls === "bow") p.push("Бьёт издали; вплотную слабее");
  if (it.cls === "dagger") p.push("Помогает уходить от ударов");
  if (it.slot === "weapon") p.push(`Первый приём: ${TECH[X.chosen(state, it.cls || "sword")].name}${it.cls ? "" : `, со щитом: ${TECH[X.chosen(state, "shield")].name}`}`);
  if (it.two) p.push("Двуручное: без щита");
  if (it.use === "heal") p.push(`+${it.power} здоровья`);
  if (it.use === "mana") p.push(`+${it.power} маны`);
  if (it.use === "learn") p.push(`Заклинание: ${SPELLS[it.spell].name}`);
  return p.length ? `<ul class="props">${p.map(x => `<li>${x}</li>`).join("")}</ul>` : "";
}
function itemHead(it, extra){ return `<div class="sheet-head"><div class="sheet-icon t-${it.tone}">${itemIcon(it)}</div><div><div class="kind">${it.kind}${extra || ""}</div><h3>${it.name}</h3></div></div><p>${it.desc}</p>${itemProps(it)}`; }
function showInvItem(i){
  const x = state.inv[i]; if (!x) return;
  const it = ITEMS[x.id], inCombat = state.mode === "combat", btns = [];
  let note = "";
  if (it.slot) {
    btns.push({label:"Надеть", icon:"armor", cls:"primary", dis:inCombat, fn:() => send({k:"equip", i, id:x.id})});
    if (inCombat) note = `<p class="note">В бою переодеться не получится.</p>`;
  }
  if (it.use) btns.push({label:it.use === "learn" ? "Прочитать" : "Выпить", icon:it.icon, cls:"primary", dis:state.mode === "dead", fn:() => send({k:"use", id:x.id})});
  if (WORLD.inTown(state)) { const p = sellPrice(x.id); btns.push({label:`Продать · ${p}`, icon:"coins", fn:() => send({k:"sell", i, id:x.id})}); }
  let confirmDrop = false;
  btns.push({label:"Выбросить", fn:() => {
    if (!confirmDrop) { confirmDrop = true; const b = document.querySelector(`#ov [data-i="${btns.length - 1}"] span`); b.textContent = "Точно выбросить?"; b.parentElement.classList.add("danger"); return true; }
    send({k:"drop", i, id:x.id});
  }});
  openSheet(itemHead(it, x.n > 1 ? ` · ${x.n} шт.` : "") + note, btns);
}
function showSlot(k){
  const id = state.equip[k];
  if (!id) { openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon(SLOTS[k].icon)}</div><div><div class="kind">Пустой слот</div><h3>${SLOTS[k].name}</h3></div></div><p>Откройте предмет в инвентаре и нажмите «Надеть».</p>`, [{label:"Понятно", fn:() => {}}]); return; }
  const it = ITEMS[id], inCombat = state.mode === "combat";
  openSheet(itemHead(it, " · надето") + (inCombat ? `<p class="note">В бою снять не получится.</p>` : ""), [{label:"Снять", dis:inCombat, fn:() => send({k:"unequip", slot:k})}, {label:"Закрыть", fn:() => {}}]);
}
function sheetHead(ic, kind, title){ return `<div class="sheet-head"><div class="sheet-icon">${icon(ic)}</div><div><div class="kind">${kind}</div><h3>${title}</h3></div></div>`; }
function questRow(q, btn){ return `<div class="quest"><b>${q.title}</b>${btn || `<span class="q-prog">${q.done ? "выполнено" : q.have + " / " + q.n}</span>`}<p>${q.desc} Награда: ${q.gold} золота, ${q.xp} опыта.</p></div>`; }
function showBoard(inTown){
  const s = state;
  let h = sheetHead("scroll", inTown ? "Главный лагерь" : `${loc().name} · ${phase().name.toLowerCase()}`, inTown ? "Доска заданий" : "Журнал странника");
  h += `<h4>Взятые задания</h4>` + (s.quests.length ? s.quests.map(q => questRow(q)).join("") : `<p class="note">Пока ничего.${inTown ? "" : " Задания висят на доске в главном лагере."}</p>`);
  if (inTown) h += `<h4>На доске</h4>` + (s.offers.length ? s.offers.map(q => questRow(q, `<button class="btn" data-take="${q.id}"${s.quests.length >= 3 ? " disabled" : ""}><span>Взять</span></button>`)).join("") + (s.quests.length >= 3 ? `<p class="note">Больше трёх заданий разом не унести.</p>` : "") : `<p class="note">Доска пуста. Загляните, когда вернётесь из похода.</p>`);
  openSheet(h, [{label:"Закрыть", fn:() => {}}], ev => {
    const b = ev.target.closest("[data-take]"); if (!b || b.disabled) return false;
    send({k:"takeQuest", id:+b.dataset.take}, again(() => showBoard(true))); return true;
  });
}
function showShop(){
  const s = state;
  const rows = Object.entries(WORLD.shopAt(s) || {}).map(([id, p]) => { const it = ITEMS[id]; return `<div class="quest"><b><span class="t-${it.tone}">${itemIcon(it)}</span>${it.name}</b><button class="btn" data-buy="${id}"${s.gold < p ? " disabled" : ""}>${icon("coins")}<span>${p}</span></button><p>${it.desc}</p></div>`; }).join("");
  openSheet(sheetHead("coins", `У вас ${s.gold} золота`, "Торговец") + `<p>Торговец не спрашивает, откуда у вас вещи. Чтобы продать добычу, откройте её в сумке, пока вы здесь.</p>${rows}`, [{label:"Уйти", fn:() => {}}], ev => {
    const b = ev.target.closest("[data-buy]"); if (!b || b.disabled) return false;
    send({k:"buy", id:b.dataset.buy}, again(showShop)); return true;
  });
}
/* rest until the start of a part of the day */
function showRest(where){
  const s = state, inn = where === "inn";
  const rows = REST_AT.map(r => ({...r, hrs:hoursUntil(r.h)})).filter(r => r.hrs < 24).sort((a, b) => a.hrs - b.hrs).map(r => {
    const price = inn ? innPrice(r.hrs) : 0, dis = inn && s.gold < price;
    const full = Math.min(100, Math.round(REST_HEAL[where] * r.hrs * 100));
    const note = (inn && r.hrs >= 6 ? `Полный сон: ещё 30 минут ${N("+5%", "deal")} опыта. ` : "") + (full >= 100 ? "Силы восстановятся полностью." : `Восстановится около ${full}% сил.`);
    return `<div class="quest"><b>${icon(r.icon)}${r.name} · ${hhmm(r.h)}</b><button class="btn" data-rest="${r.h}"${dis ? " disabled" : ""}>${icon("moon")}<span>${r.hrs} ч${inn ? " · " + price + " зол." : ""}</span></button><p>${note}</p></div>`;
  }).join("");
  const head = where === "main" ? sheetHead("fire", `Главный лагерь · ${hhmm(gameHour())}`, "Отдых у костра") + `<p>У этого огня никто не потревожит.</p>` : where === "haven" ? sheetHead("moon", `${loc().name} · ${hhmm(gameHour())}`, "Ночлег") + `<p>Под крышей вас никто не потревожит. Денег с вас не возьмут.</p>` : inn ? sheetHead("moon", `Трактир «Кочерга» · ${hhmm(gameHour())}`, "Комната наверху") + `<p>Хозяин спрашивает, до какого часа вас не будить. Чем дольше сон, тем дороже комната.</p>`
    : sheetHead("tent", `${loc().name} · ${hhmm(gameHour())}`, "Отдых у костра") + `<p>Чем дольше вы спите, тем больше сил вернёт костёр. Но ночью к огню может кто-нибудь выйти.</p>`;
  openSheet(head + rows, [{label:"Передумать", fn:() => {}}], ev => {
    const b = ev.target.closest("[data-rest]"); if (!b || b.disabled) return false;
    closeSheet(); send({k:"rest", h:+b.dataset.rest}); return true;
  });
}
function showMixer(){
  const rows = MIX.map(([k, name, hint]) => `<label class="switch mixrow" for="mix-${k}"><span>${name}<small>${hint}</small></span><input type="range" id="mix-${k}" data-mix="${k}" min="0" max="100" step="5" value="${Math.round(mix(k) * 100)}"><b>${Math.round(mix(k) * 100)}</b></label>`).join("");
  openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon("gear")}</div><div><div class="kind">Настройки · звук</div><h3>Звуки по отдельности</h3></div></div>
    <p class="note">Двигайте ползунки прямо в нужном месте игры — так легко найти, какой звук мешает. 0 — выключить.</p>${rows}`,
    [{label:"Всё на 100", fn:() => { state.mix = {}; save(); sndAmbient(true); showMixer(); return true; }}, {label:"Назад", fn:() => { setTimeout(showSettings, 0); }}]);
  document.querySelectorAll("[data-mix]").forEach(inp => {
    inp.addEventListener("input", e => {
      const k = e.target.dataset.mix; state.mix = state.mix || {}; state.mix[k] = +e.target.value / 100;
      e.target.nextElementSibling.textContent = e.target.value; sndAmbient(true);
    });
    inp.addEventListener("change", () => save());
  });
}
function showSettings(){
  openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon("gear")}</div><div><div class="kind">${esc(state.name)} · уровень ${state.level}</div><h3>Настройки</h3></div></div>
    <label class="switch" for="pixelToggle"><span>Пиксельный герой</span><input type="checkbox" id="pixelToggle"${state.heroStyle !== "smooth" ? " checked" : ""}></label>
    <label class="switch" for="soundToggle"><span>Звук</span><input type="checkbox" id="soundToggle"${sndOn() ? " checked" : ""}></label>
    <label class="switch" for="musicToggle"><span>Музыка</span><input type="checkbox" id="musicToggle"${state.music !== false ? " checked" : ""}></label>
    <label class="switch" for="seasonSel"><span>Время года</span><select id="seasonSel"><option value="">Как в календаре</option>${SEASONS.map(x => `<option value="${x.key}"${state.seasonPick === x.key ? " selected" : ""}>${x.name}</option>`).join("")}</select></label>
    <label class="switch" for="volRange"><span>Громкость</span><input type="range" id="volRange" min="0" max="100" step="5" value="${Math.round((state.vol ?? .6) * 100)}"></label>
    <button class="btn wide" id="mixBtn" type="button" style="width:100%;margin-bottom:14px">${icon("gear")}<span>Звуки по отдельности…</span></button>
    <label class="switch" for="hapticsToggle"><span>Вибрация при ударах</span><input type="checkbox" id="hapticsToggle"${state.haptics ? " checked" : ""}></label>
    ${tg && tg.requestFullscreen && tg.isVersionAtLeast && tg.isVersionAtLeast("8.0") ? `<label class="switch" for="fullToggle"><span>Полный экран</span><input type="checkbox" id="fullToggle"${tg.isFullscreen ? " checked" : ""}></label>` : ""}
    <p class="note">${ONLINE ? "Герой живёт на сервере игры: откройте её на любом своём устройстве и продолжайте с того же места." : cloudStore() ? `Прогресс сохраняется в облаке Telegram — он привязан к аккаунту и доступен на всех ваших устройствах.${CLOUD.ok ? " Последнее сохранение отправлено." : CLOUD.tries ? " Сейчас облако не отвечает, игра сохраняется на этом устройстве и отправит всё позже." : ""}` : "Прогресс сохраняется на этом устройстве."}</p>
    <p class="note">Благодарности: значки зелий — «90 Free Potions» by Alex (CC BY 4.0); оружие и монеты — «DungeonTileset II» by 0x72 (CC0); герой — пак «Tiny Characters»; шрифт — «Pizel» by SurrealEmber (CC0); ледники — «Glacial Mountains» by Vicente Nitti (CC BY 4.0); пейзажи и небо — бесплатные паки Craftpix.</p>`,
    [...(TEST ? [{label:"Проверка", fn:() => { setTimeout(showTest, 0); }}] : []), {label:"Начать заново", cls:"danger", fn:() => {
        const b = document.querySelector(`#ov [data-i="${TEST ? 1 : 0}"] span`);
        if (b.textContent !== "Стереть прогресс?") { b.textContent = "Стереть прогресс?"; return true; }
        send({k:"restart"});
      }},
     {label:"Готово", fn:() => {}}]);
  $("#hapticsToggle").addEventListener("change", e => { state.haptics = e.target.checked; save(); });
  $("#mixBtn").addEventListener("click", showMixer);
  $("#fullToggle")?.addEventListener("change", e => { state.fullscreen = e.target.checked; save(); fullPick(e.target.checked); try { e.target.checked ? tg.requestFullscreen() : tg.exitFullscreen(); } catch (er) {} });
  $("#soundToggle").addEventListener("change", e => { state.sound = e.target.checked; sndApply(); save(); });
  $("#musicToggle").addEventListener("change", e => { state.music = e.target.checked; save(); });
  $("#seasonSel").addEventListener("change", e => { send({k:"season", v:e.target.value || null}, ok => { if (!ok) e.target.value = state.seasonPick || ""; }); });
  $("#volRange").addEventListener("input", e => { state.vol = +e.target.value / 100; sndApply(); });
  $("#volRange").addEventListener("change", () => { save(); snd("click"); });
  $("#pixelToggle").addEventListener("change", e => { state.heroStyle = e.target.checked ? "pixel" : "smooth"; ["#hero", "#heroBack", "#heroCamp"].forEach(q => { const h = $(q); if (h) h._key = null; }); save(); renderArena(); });
}
