"use strict";
/* ================= bottom sheet ================= */
/* All user exits share a guard. Forced world transitions can still show a fight. */
function requestSheetClose(){
  const active=$("#ov");
  if (active?.onDismiss) return active.onDismiss();
  closeSheet();
}
/* The trial of settings. It ends with the window, whoever closes it: the player, a fight or another device. */
function tryOn(draft){ const was = TRY; TRY = draft; showPrefs(was || draft.base, draft); }
function tryEnd(){ if (!TRY) return; const was = TRY; TRY = null; showPrefs(was, was.base); }
/* makes the screen and the sound agree with the settings; touches only what has changed */
function showPrefs(was, now){
  const other = k => JSON.stringify(was[k]) !== JSON.stringify(now[k]);
  if (other("sound") || other("vol")) sndApply();
  if (other("mix") || other("sound")) sndAmbient(true);
  if (other("tips") && state.mode === "combat") renderActions();
  if (other("large")) { document.documentElement.classList.toggle("largeType", now.large); fitScene(); }
  if (other("heroStyle")) { for (const id of ["#hero", "#heroBack", "#heroCamp"]) { const h = $(id); if (h) h._key = null; } renderArena(); }
}
function closeSheet(){
  tryEnd();
  $("#overlayRoot").replaceChildren();
  $("#app").inert = false;
  mobileNav();
}
function openSheet(html, buttons, onClick, keepTrial){
  if (!keepTrial) tryEnd();
  const root = $("#overlayRoot");
  const footer = buttons.length ? `<div class="row">${buttons.map((b, i) => `<button class="btn${b.cls ? " " + b.cls : ""}" data-i="${i}"${b.dis ? " disabled" : ""}>${b.icon ? icon(b.icon) : ""}<span>${b.label}</span></button>`).join("")}</div>` : "";
  root.innerHTML = `<div class="overlay" id="ov"><div class="frame sheet" role="dialog" aria-modal="true">${html}${footer}</div></div>`;
  decorate(root);
  prepareDialog();
  $("#ov").addEventListener("click", ev => {
    if (ev.target.id === "ov") return requestSheetClose();
    if (onClick && onClick(ev)) return;
    const b = ev.target.closest("[data-i]"); if (!b) return;
    const keep = buttons[+b.dataset.i].fn();
    if (!keep) closeSheet();
  });
  const first = root.querySelector(".ux-close"); first && first.focus({preventScroll:true});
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
  if (it.slot === "weapon") p.push(`Первое умение: ${TECH[X.chosen(state, it.cls || "sword")].name}${it.cls ? "" : `, со щитом: ${TECH[X.chosen(state, "shield")].name}`}`);
  if (it.two) p.push("Двуручное: без щита");
  if (it.use === "heal") p.push(`+${it.power} здоровья`);
  if (it.use === "mana") p.push(`+${it.power} маны`);
  if (it.meal) p.push(`Сон на привале: час за ${secs(BALANCE.camp.fed)} вместо ${secs(BALANCE.camp.hour)}`);
  if (it.use === "learn") p.push(`Учит: «${X.SKILLS[it.teach].name}»${X.knows(state, it.teach) ? " (уже изучено)" : ""}`);
  if (it.use === "cast") p.push(scrollText(id), "Мана и знание заклинания не нужны", "Один свиток за бой, чтение тратит ход");
  return p.length ? `<ul class="props">${p.map(x => `<li>${x}</li>`).join("")}</ul>` : "";
}
function itemHead(it, extra){ return `<div class="sheet-head"><div class="sheet-icon t-${it.tone}">${itemIcon(it)}</div><div><div class="kind">${it.kind}${extra || ""}</div><h3>${it.name}</h3></div></div><p>${it.desc}</p>${itemProps(it)}`; }
const scrollText = id => { const p = X.scrollPower(state, id), k = ITEMS[id].spell; return k === "heal" ? `+${p.low}–${p.high} здоровья` : `${p.low}–${p.high} урона${k === "ice" ? ", враг теряет ход" : ", сквозь броню"}`; };
/* one place of the pouch (scrolls = one of those for scrolls): what lies here and what can be put instead */
function showPouch(i, scrolls = false){
  const s = state, belt = scrolls ? R.belt(s) : R.pouch(s), id = belt[i], inCombat = s.mode === "combat" || s.mode === "dead", ids = [...new Set([...belt.filter(Boolean), ...s.inv.map(x => x.id).filter(scrolls ? R.scroll : R.potion)])];
  const rows = ids.map(k => { const it = ITEMS[k], at = belt.indexOf(k); return `<div class="quest"><b><span class="t-${it.tone}">${itemIcon(it)}</span>${it.name} ×${count(k)}</b>${at === i ? `<span class="q-prog">лежит здесь</span>` : `<button class="btn" data-put="${k}"${inCombat ? " disabled" : ""}><span>Положить</span></button>`}<p>${scrolls ? scrollText(k) : it.use === "heal" ? `+${it.power} здоровья` : `+${it.power} маны`}.${at >= 0 && at !== i ? ` Сейчас на месте ${at + 1}${id ? scrolls ? ", свитки поменяются местами" : ", зелья поменяются местами" : ""}.` : ""}</p></div>`; }).join("");
  const btns = []; if (id && count(id) && !scrolls) btns.push({label:"Выпить", icon:"potion", cls:"primary", dis:inCombat || s.sleeping, fn:() => send({k:"use", id})}); if (id) btns.push({label:"Убрать", dis:inCombat, fn:() => send({k:"pouch", i, id:null, scrolls})});
  openSheet(sheetHead(scrolls ? "scroll" : "potion", scrolls ? `Место для свитка ${i + 1}` : i ? `Место ${i + 1}` : "Место 1 · кнопка в бою", "Подсумок") + `<p>${scrolls ? "Сюда кладут свитки для боя. Кнопка «Подсумок» в бою покажет их. За бой можно прочесть один свиток, неиспользованный остаётся." : "Сюда кладут зелья для боя."} Одно место — один вид, в любом количестве. Места в сумке они не занимают.</p>` + (rows || `<p class="note">${scrolls ? "Свитков" : "Зелий"} пока нет. Их продаёт торговец в главном лагере.</p>`), btns, ev => {
    const b = ev.target.closest("[data-put]"); if (!b || b.disabled) return false;
    closeSheet(); send({k:"pouch", i, id:b.dataset.put, scrolls}); return true;
  });
}
function showInvItem(i){
  const x = state.inv[i]; if (!x) return;
  const scroll = R.scroll(x.id), free = (scroll ? R.belt(state) : R.pouch(state)).indexOf(null);
  const it = ITEMS[x.id], inCombat = state.mode === "combat", btns = [];
  const trial=compareItem(x.id);
  let note = trial.html;
  if (it.slot) {
    btns.push({label:"Надеть", icon:"armor", cls:"primary", dis:inCombat || state.sleeping || trial.full, fn:() => send({k:"equip", i, id:x.id})});
    if (inCombat) note = `<p class="note">В бою переодеться не получится.</p>`;
  }
  const known = it.use === "learn" && X.knows(state, it.teach); if (known) note += `<p class="note">Вы это уже знаете. Книгу можно продать торговцу.</p>`;
  if (it.use && !scroll) btns.push({label:it.use === "learn" ? "Изучить" : "Выпить", icon:it.icon, cls:"primary", dis:state.mode === "dead" || state.sleeping || known || it.use === "learn" && inCombat, fn:() => send({k:"use", id:x.id})});
  if ((scroll || R.potion(x.id)) && !R.pouched(state, x.id)) { note += `<p class="note">${scroll ? "Чтобы прочесть в бою, положите свиток в подсумок." : "Чтобы пить в бою, положите зелье в подсумок."}${free < 0 ? " Сейчас там нет свободного места." : ""}</p>`; if (free >= 0) btns.push({label:"В подсумок", icon:"chest", cls:scroll ? "primary" : "", dis:inCombat || state.mode === "dead", fn:() => send({k:"pouch", i:free, id:x.id, scrolls:scroll})}); }
  if (it.cook) { btns.push({label:"Пожарить", icon:"fire", cls:"primary", dis:!byFire(), fn:() => { showCook("meat"); return true; }}); if (!byFire()) note += `<p class="note">Пожарить можно у костра: на привале, в главном лагере или под знакомой крышей.</p>`; }
  if (it.brew) { btns.push({label:"Заварить отвар", icon:"fire", cls:"primary", dis:!byFire(), fn:() => { showCook("brew"); return true; }}); if (!byFire()) note += `<p class="note">Заварить можно у костра: на привале, в главном лагере или под знакомой крышей.</p>`; }
  if (WORLD.shopAt(state)) btns.push({label:"К торговцу", icon:"coins",fn:()=>{showShop("sell");return true;}});
  let confirmDrop = null;
  btns.push({label:"Выбросить", fn:() => {
    if (confirmDrop === null) { confirmDrop = performance.now(); const b = document.querySelector(`#ov [data-i="${btns.length - 1}"] span`); b.textContent = "Точно выбросить?"; b.parentElement.classList.add("danger"); return true; }
    if(performance.now()-confirmDrop<300)return true;
    send({k:"drop", i, id:x.id});
  }});
  openSheet(itemHead(it, x.n > 1 ? ` · ${x.n} шт.` : "") + note, btns);
}
function showSlot(k){
  const id = state.equip[k];
  if (!id) { openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon(SLOTS[k].icon)}</div><div><div class="kind">Пустой слот</div><h3>${SLOTS[k].name}</h3></div></div><p>Откройте предмет в инвентаре и нажмите «Надеть».</p>`, []); return; }
  const it = ITEMS[id], inCombat = state.mode === "combat";
  openSheet(itemHead(it, " · надето") + (inCombat ? `<p class="note">В бою снять не получится.</p>` : state.sleeping ? "<p>Сначала проснитесь.</p>" : R.full(state) ? "<p>Сначала освободите место в сумке.</p>" : ""), [{label:"Снять", dis:inCombat || state.sleeping || R.full(state), fn:() => send({k:"unequip", slot:k})}]);
}
function sheetHead(ic, kind, title){ return `<div class="sheet-head"><div class="sheet-icon">${icon(ic)}</div><div><div class="kind">${kind}</div><h3>${title}</h3></div></div>`; }
function questRow(q, btn){ return `<div class="quest"><b>${q.title}</b>${btn || `<span class="q-prog">${q.done ? "выполнено" : q.have + " / " + q.n}</span>`}<p>${q.desc} Награда: ${q.gold} золота, ${q.xp} опыта.</p></div>`; }
function showBoard(inTown){
  const s = state;
  let h = sheetHead("scroll", inTown ? "Главный лагерь" : `${loc().name} · ${phase().name.toLowerCase()}`, inTown ? "Доска заданий" : "Журнал странника");
  h += `<h4>Взятые задания</h4>` + (s.quests.length ? s.quests.map(q => questRow(q)).join("") : `<p class="note">Пока ничего.${inTown ? "" : " Задания висят на доске в главном лагере."}</p>`);
  if (inTown) h += `<h4>На доске</h4>` + (s.offers.length ? s.offers.map(q => questRow(q, `<button class="btn" data-take="${q.id}"${s.quests.length >= 3 ? " disabled" : ""}><span>Взять</span></button>`)).join("") + (s.quests.length >= 3 ? `<p class="note">Больше трёх заданий разом не унести.</p>` : "") : `<p class="note">Доска пуста. Загляните, когда вернётесь из похода.</p>`);
  openSheet(h, [], ev => {
    const b = ev.target.closest("[data-take]"); if (!b || b.disabled) return false;
    send({k:"takeQuest", id:+b.dataset.take}, again(() => showBoard(true))); return true;
  });
}
function showShop(side="buy", scroll=0){
  const s=state, sale=side==="sell";
  const row=(id,price,i,n)=>{
    const it=ITEMS[id], full=!sale && !R.room(s,id);
    const disabled=!sale && (s.gold<price || full);
    const label=(sale?"Продать":"Купить")+" · "+price;
    return `<div class="quest"><b><span class="t-${it.tone}">${itemIcon(it)}</span>${it.name}${sale && n>1?" ×"+n:""}</b>
      <button class="btn" data-trade="${id}" data-index="${i}" ${disabled?"disabled":""}><span>${label}</span></button>
      <p>${it.desc}${!sale && it.teach && X.knows(s,it.teach)?" <em>Вы это уже знаете.</em>":""}${!sale && n?" В сумке "+n+" шт.":""}${disabled?" <em>"+(full?"Нет места в сумке.":"Не хватает золота.")+"</em>":""}</p></div>`;
  };
  const tabs=["buy","sell"].map(k=>`<button class="btn${k===side?" primary":""}" data-side="${k}" aria-pressed="${k===side}">${k==="buy"?"Купить":"Продать"}</button>`).join("");
  const rows=sale ? s.inv.map((x,i)=>row(x.id,sellPrice(x.id),i,x.n)).join("") :
    Object.entries(WORLD.shopAt(s)||{}).map(([id,price])=>row(id,price,-1,count(id))).join("");
  openSheet(sheetHead("coins", `${s.gold} золота · Сумка ${R.cells(s)}/${BALANCE.bag}`, "Торговец")+
    '<div class="trade-tabs">'+tabs+'</div>'+(rows || "<p>Сумка пуста.</p>"),[], ev=>{
      const tab=ev.target.closest("[data-side]");
      if(tab){showShop(tab.dataset.side);return true;}
      const b=ev.target.closest("[data-trade]"); if (!b || b.disabled || busy) return false;
      const id=b.dataset.trade, i=+b.dataset.index;
      if(sale && !b.classList.contains("danger")){
        for(const prev of $("#ov").querySelectorAll("[data-trade].danger")){
          prev.classList.remove("danger");prev.querySelector("span").textContent="Продать · "+sellPrice(prev.dataset.trade);
        }
        b.classList.add("danger");b.querySelector("span").textContent="Продать 1 шт.?";
        b.dataset.time=performance.now();return true;
      }
      if (sale && performance.now()-Number(b.dataset.time)<300)return true;
      const top=$("#ov .sheet").scrollTop;
      send(sale ? {k:"sell",i,id} : {k:"buy",id},again(()=>showShop(side,top)));
      return true;
    });
  $("#ov .sheet").scrollTop=scroll;
}
/* --- how the hero defends the camp while the player is away: one line above the hours of sleep and its editor in the same window --- */
const potionsWord = n => n ? `До ${n} ${n > 1 ? "зелий" : "зелья"} за сон` : "Без зелий";
const potionStock = () => R.atHand(state, X.POTION) ? `В подсумке ${R.atHand(state, X.POTION)}` : "В подсумке нет зелий здоровья";
/* the healing character with nothing to heal with */
const noCure = w => w.style === "heal" && !X.healer(state, w) ? "Лечиться нечем. Герой будет защищаться." : "";
const watchRow = () => { const w = X.watchOf(state), no = noCure(w); return `<button class="btn watch-row" data-watch>${icon(WATCH[w.style].icon)}<span><b>Защита во сне · ${WATCH[w.style].name}</b><small>${potionsWord(w.potions)} · ${potionStock()}</small>${no ? `<small class="bad">${no}</small>` : ""}</span><i aria-hidden="true">›</i></button>`; };
function showWatch(top, fed, draft = X.watchOf(state)){
  const back = () => showNap(top, fed);
  openSheet(sheetHead("shield", "При нападении во сне", "Защита во сне") + `<div class="watch-list" role="radiogroup" aria-label="Как герой защищается во сне">${Object.entries(WATCH).map(([k, w]) => `<button class="btn watch-opt" role="radio" aria-checked="${k === draft.style}" data-style="${k}">${icon(w.icon)}<span><b>${w.name}</b><small>${w.desc}</small></span></button>`).join("")}</div>
    <h4>Зелья здоровья за сон</h4><div class="watch-potions" role="radiogroup" aria-label="Зелья здоровья за сон">${[0, 1, 2].map(n => `<button class="btn" role="radio" aria-checked="${n === draft.potions}" data-potions="${n}"><span>${n}</span></button>`).join("")}</div>
    <p class="note watch-note"></p><p class="note">Только пока герой защищается сам. Бинты, свитки и зелья маны он не тратит.</p>`,
    [{label:"Применить", cls:"primary", fn:() => { const w = X.watchOf(state); if (w.style === draft.style && w.potions === draft.potions) back(); else send({k:"watch", ...draft}, again(back)); return true; }}],
    ev => {
      const a = ev.target.closest("[data-style]"), b = ev.target.closest("[data-potions]"); if (!a && !b) return false;
      if (a) draft.style = a.dataset.style; else draft.potions = +b.dataset.potions; snd("click"); mark(); return true;
    });
  /* only the marks change, so nothing in the window moves */
  function mark(){
    for (const x of $("#ov").querySelectorAll("[role=radio]")) x.setAttribute("aria-checked", String(x.dataset.style ? x.dataset.style === draft.style : +x.dataset.potions === draft.potions));
    $("#ov .watch-note").innerHTML = `Лимит на сон — ${draft.potions} · ${potionStock()}<br>${noCure(draft) || WATCH[draft.style].more || ""}`;
  }
  $("#ov").onDismiss = back; mark();
}
/* sleep by the fire in the wild: real time, the risk and who keeps guard are told beforehand */
function mealRow(fed){
  const n = count(WORLD.MEAL), C = BALANCE.camp, opt = (on, t, sub, dis) => `<button class="btn" role="radio" aria-checked="${on === fed}" data-fed="${on ? 1 : 0}"${dis ? " disabled" : ""}><span><b>${t}</b><small>${sub}</small></span></button>`;
  return `<div class="nap-meal" role="radiogroup" aria-label="Еда перед сном">${opt(false, "Без еды", `час за ${secs(C.hour)}`)}${opt(true, ITEMS[WORLD.MEAL].name, n ? `час за ${secs(C.fed)} · есть ${n}` : "в сумке нет", !n)}</div>` + (fed ? `<p class="note">Одна порция на весь сон. После начала еда не вернётся. Риск за игровой час тот же.</p>` : "");
}
function showNap(top = 0, fed = false){
  fed = fed && count(WORLD.MEAL) > 0; const s = state, full = WORLD.napFull(s), list = REST_AT.map(r => ({...r, hrs:hoursUntil(r.h)})).filter(r => r.hrs < 24).sort((a, b) => a.hrs - b.hrs), same = list.find(r => r.hrs === full);
  if (full) list.unshift({full:true, hrs:full, icon:"heal", name:"До восстановления" + (same ? " · " + low(same.name) : "")});
  const rows = list.filter(r => r !== same).map(r => {
    const n = WORLD.nap(s, r.hrs, fed);
    return `<div class="quest"><b>${icon(r.icon)}${r.name} · ${hhmm(n.to)}</b><button class="btn${r.full ? " primary" : ""}" data-rest="${r.full ? "full" : r.h}"><span>${mins(n.ms)}</span></button><p>${n.hp}/${maxHp()} здоровья · ${n.mp}/${maxMp()} маны<br>Риск нападения ${Math.round(n.risk * 100)}%${fed ? " · 1 порция" : ""}</p></div>`;
  }).join("");
  openSheet(sheetHead("tent", `${loc().name} · ${hhmm(gameHour())}`, "Отдых у костра") + `<p>${full ? "" : "Силы полны, можно только дождаться другого времени. "}Сон идёт и при закрытой игре. Проснуться можно в любой миг: пройденные часы засчитаны.</p>${watchRow()}${X.cls(s) === "bow" && !X.prepared(s).includes("stepback") ? `<div class="nap-warn" role="note"><p>Враги могут напасть вплотную. С луком пригодится «Отскок».</p><button class="btn" data-nap-prep>${icon("swords")}<span>Подготовка</span></button></div>` : ""}${mealRow(fed)}` + rows, [], ev => {
    const f = ev.target.closest("[data-fed]"); if (f) { if (!f.disabled && !!+f.dataset.fed !== fed) { snd("click"); showNap($("#ov .sheet").scrollTop, !fed); } return true; }
    if (ev.target.closest("[data-watch]")) { showWatch($("#ov .sheet").scrollTop, fed); return true; }
    if (ev.target.closest("[data-nap-prep]")) { closeSheet(); showPrep(); napBack(true); return true; }
    const b = ev.target.closest(".quest")?.querySelector("[data-rest]"); if (!b) return false;
    /* the sleep begins only with what is shown here; if another device has changed it, the window opens again with the new forecast */
    closeSheet(); send({k:"rest", ...(b.dataset.rest === "full" ? {full:true} : {h:+b.dataset.rest}), ...(fed ? {meal:true} : {}), sign:X.sign(s)}, ok => { if (ok && state.mode === "camp" && !state.sleeping) showNap(0, fed); }); return true;
  });
  $("#ov .sheet").scrollTop = top;
}
/* rest until the start of a part of the day */
function showRest(where){
  const s = state, inn = where === "inn";
  if (where === "camp") return showNap();
  const rows = REST_AT.map(r => ({...r, hrs:hoursUntil(r.h)})).filter(r => r.hrs < 24).sort((a, b) => a.hrs - b.hrs).map(r => {
    const price = inn ? innPrice(r.hrs) : 0, dis = inn && s.gold < price;
    const gain = (cur,max) => Math.min(max,cur+Math.ceil(max*REST_HEAL[where])*r.hrs);
    const estimate = "До "+gain(s.hp,maxHp())+"/"+maxHp()+" здоровья и "+gain(s.mp,maxMp())+"/"+maxMp()+" маны.";
    const note = (inn && r.hrs >= 6 ? `Полный сон: ещё 30 минут ${N("+5%", "deal")} опыта. ` : "") + estimate;
    return `<div class="quest"><b>${icon(r.icon)}${r.name} · ${hhmm(r.h)}</b><button class="btn" data-rest="${r.h}"${dis ? " disabled" : ""}>${icon("moon")}<span>${r.hrs} ч${inn ? " · " + price + " зол." : ""}</span></button><p>${note}</p></div>`;
  }).join("");
  const head = where === "main" ? sheetHead("fire", `Главный лагерь · ${hhmm(gameHour())}`, "Отдых у костра") + `<p>У этого огня никто не потревожит.</p>` : where === "haven" ? sheetHead("moon", `${loc().name} · ${hhmm(gameHour())}`, "Ночлег") + `<p>Под крышей вас никто не потревожит. Денег с вас не возьмут.</p>` : inn ? sheetHead("moon", `Трактир «Кочерга» · ${hhmm(gameHour())}`, "Комната наверху") + `<p>Хозяин спрашивает, до какого часа вас не будить. Чем дольше сон, тем дороже комната.</p>` : "";
  openSheet(head + rows, [], ev => {
    const b = ev.target.closest(".quest")?.querySelector("[data-rest]"); if (!b || b.disabled) return false;
    closeSheet(); send({k:"rest", h:+b.dataset.rest}); return true;
  });
}
function showSettings(){
  const levels=MIX.map(([k,title,hint])=>`<label class="switch mixrow"><span>${title}<small>${hint}</small></span><input type="range" id="mix-${k}" data-mix="${k}" min="0" max="100" step="5" value="${Math.round(mix(k)*100)}"><b>${Math.round(mix(k)*100)}</b></label>`).join("");
  openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon("gear")}</div><div><div class="kind">${esc(state.name)} · уровень ${state.level}</div><h3>Настройки</h3></div></div>
    <label class="switch" for="largeType"><span>Крупный текст</span><input type="checkbox" id="largeType"${document.documentElement.classList.contains("largeType")?" checked":""}></label>
    <label class="switch" for="tipsToggle"><span>Обучающие подсказки<small>Советы в бою, пока вы осваиваете умения</small></span><input type="checkbox" id="tipsToggle"${state.tips !== false ? " checked" : ""}></label>
    <label class="switch" for="pixelToggle"><span>Пиксельный герой</span><input type="checkbox" id="pixelToggle"${state.heroStyle !== "smooth" ? " checked" : ""}></label>
    <label class="switch" for="soundToggle"><span>Звук</span><input type="checkbox" id="soundToggle"${sndOn() ? " checked" : ""}></label>
    <label class="switch" for="musicToggle"><span>Музыка</span><input type="checkbox" id="musicToggle"${state.music !== false ? " checked" : ""}></label>
    <label class="switch" for="seasonSel"><span>Время года</span><select id="seasonSel"${state.mode==="combat"?" disabled":""}><option value="">Как в календаре</option>${SEASONS.map(x => `<option value="${x.key}"${state.seasonPick === x.key ? " selected" : ""}>${x.name}</option>`).join("")}</select></label>${state.mode==="combat"?'<p class="note">Сменить время года можно после боя.</p>':""}
    <label class="switch" for="volRange"><span>Громкость <output for="volRange" id="volValue"></output></span><input type="range" id="volRange" min="0" max="100" step="5" value="${Math.round((state.vol ?? .6) * 100)}"></label>
    <details class="sound-settings"><summary id="mixBtn">Звуки по отдельности</summary>${levels}<button type="button" class="btn" id="mixReset">Все на 100%</button></details>
    <label class="switch" for="hapticsToggle"><span>Вибрация при ударах</span><input type="checkbox" id="hapticsToggle"${state.haptics ? " checked" : ""}></label>
    ${tg && tg.requestFullscreen && tg.isVersionAtLeast && tg.isVersionAtLeast("8.0") ? `<label class="switch" for="fullToggle"><span>Полный экран</span><input type="checkbox" id="fullToggle"${tg.isFullscreen ? " checked" : ""}></label>` : ""}
    <p class="note">${ONLINE ? "Герой живёт на сервере игры: откройте её на любом своём устройстве и продолжайте с того же места." : cloudStore() ? `Прогресс сохраняется в облаке Telegram — он привязан к аккаунту и доступен на всех ваших устройствах.${CLOUD.ok ? " Последнее сохранение отправлено." : CLOUD.tries ? " Сейчас облако не отвечает, игра сохраняется на этом устройстве и отправит всё позже." : ""}` : "Прогресс сохраняется на этом устройстве."}</p>
    <details><summary>Авторы графики и шрифта</summary><p class="note">Благодарности: значки зелий — «90 Free Potions» by Alex (CC BY 4.0); оружие и монеты — «DungeonTileset II» by 0x72 (CC0); герой — пак «Tiny Characters»; шрифт — «Pizel» by SurrealEmber (CC0); ледники — «Glacial Mountains» by Vicente Nitti (CC BY 4.0); пейзажи и небо — бесплатные паки Craftpix.</p></details>
    ${TEST ? '<button type="button" class="btn" id="settingsTest">Проверка</button>' : ""}
    <details class="reset"><summary>Сброс прогресса</summary><p>Вы потеряете вещи и весь пройденный путь.</p><button type="button" class="btn danger" id="restartGame">Начать заново</button></details>
    <footer class="settings-foot"><span id="settingsStatus" role="status"></span><button class="btn primary" type="button" id="applySettings" disabled>Применить</button></footer>`, []);
  bindSettings($("#ov"));
}
/* Inputs are the draft: it is only tried on (tryOn). Nothing is saved or sent before Apply; the season and the full screen also wait for it. */
function bindSettings(overlay){
  const find = sel => overlay.querySelector(sel);
  const panel = find(".sheet"), apply = find("#applySettings"), status = find("#settingsStatus");
  const full = find("#fullToggle");
  panel.classList.add("settings");
  function read(){
    return {
      sound:find("#soundToggle").checked, music:find("#musicToggle").checked,
      haptics:find("#hapticsToggle").checked, heroStyle:find("#pixelToggle").checked?"pixel":"smooth",
      vol:Number(find("#volRange").value)/100, fullscreen:full?.checked,
      large:find("#largeType").checked, tips:find("#tipsToggle").checked, season:find("#seasonSel").value||null,
      mix:Object.fromEntries(MIX.map(([key])=>[key,Number(find("#mix-"+key).value)/100]))
    };
  }
  let base=read(), pending=false, lastFocus=null;
  const dirty=()=>JSON.stringify(read())!==JSON.stringify(base);
  function refresh(message=""){
    find("#volValue").textContent=find("#volRange").value+"%";
    for(const el of panel.querySelectorAll("[data-mix]")) el.nextElementSibling.textContent=el.value;
    apply.disabled=pending || !dirty();
    if(overlay.isConnected && (TRY || dirty()))tryOn({...read(),base});
    status.textContent=message;
  }
  function lock(value){
    pending=value;
    panel.setAttribute("aria-busy",String(value));
    for(const el of panel.querySelectorAll("button:not(.ux-close),input,select")){ /* the cross always works: the answer may be long in coming */
      if(value && !el.disabled){el.disabled=true;el.dataset.saving="1";}
      if(!value && el.dataset.saving){el.disabled=false;delete el.dataset.saving;}
    }
    refresh(value?"Применяем…":"");
  }
  function commitDraft(after){
    if(pending)return;
    if(!dirty()){if(after)after();return;}
    const draft=read();
    if(draft.season!==base.season && (busy || CLOUD.adopting || CLOUD.kicked || (ONLINE && !NET.ready))){
      refresh("Сейчас нельзя сменить сезон. Повторите через пару секунд.");return;
    }
    lock(true);
    const finish=ok=>{
      const open=overlay.isConnected; /* closed while waiting: what was applied still counts */
      if(!open && !ok)return;
      lock(false);
      if(!ok){refresh("Не удалось сменить сезон. Изменения пока не применены.");return;}
      for(const k of ["sound","music","haptics","vol","heroStyle","mix","tips"]){
        if(JSON.stringify(draft[k])!==JSON.stringify(base[k]))state[k]=draft[k];
      }
      if(draft.large!==base.large){
        try{localStorage.setItem("ux.big",draft.large?"1":"0");}catch{}
      }
      let fullscreenFailed=false;
      if(full && draft.fullscreen!==base.fullscreen){
        try{
          if(draft.fullscreen)tg.requestFullscreen();else tg.exitFullscreen();
          state.fullscreen=draft.fullscreen;fullPick(draft.fullscreen);
        }catch{
          fullscreenFailed=true;
          full.checked=draft.fullscreen=base.fullscreen;
        }
      }
      if(!open)showPrefs(base,draft); /* the trial has ended with the window */
      base=draft;
      save();
      if(fullscreenFailed){refresh("Полный экран недоступен. Остальные настройки сохранены.");return;}
      refresh("Изменения применены");
      if(after && open)after();
    };
    if(draft.season!==base.season)send({k:"season",v:draft.season},finish);
    else finish(true);
  }
  function askBeforeLeaving(after){
    if(pending)return closeSheet();
    if(!dirty()){after();return;}
    const y=panel.scrollTop;
    lastFocus=panel.contains(document.activeElement)?document.activeElement:find(".ux-close");
    const restore=()=>{
      $("#overlayRoot").replaceChildren(overlay); $("#app").inert=true;
      panel.scrollTop=y;lastFocus?.focus({preventScroll:true});
    };
    openSheet(sheetHead("gear","Настройки","Сохранить изменения?")+
      '<p>Если выйти без сохранения, останутся прежние настройки.</p>',[
        {label:"Сохранить",cls:"primary",fn:()=>{restore();commitDraft(after);return true;}},
        {label:"Не сохранять",fn:()=>{tryEnd();after();return true;}}
      ],null,true);
    const prompt=$("#ov");prompt.onDismiss=restore;
    prompt.querySelector(".ux-close").setAttribute("aria-label","Вернуться к настройкам");
  }
  overlay.onDismiss=()=>askBeforeLeaving(closeSheet);
  apply.onclick=()=>commitDraft();
  find("#mixReset").onclick=()=>{
    for(const el of panel.querySelectorAll("[data-mix]"))el.value=100;
    refresh();
  };
  find("#restartGame").onclick=()=>askBeforeLeaving(confirmRestart);
  const test=find("#settingsTest");if (test)test.onclick=()=>askBeforeLeaving(showTest);
  for(const type of ["input","change"])panel.addEventListener(type,()=>refresh());
  panel.addEventListener("change",e=>{ /* a sample of what is not heard or felt by itself */
    if(e.target.id==="volRange" || e.target.id==="mix-sfx")snd("click");
    if(e.target.id==="hapticsToggle" && e.target.checked)haptic("hit",true);
  });
  refresh();
}
