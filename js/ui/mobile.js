"use strict";
/* UI state is local. Actions still go through press/send and the standard world. */
let heroTab = "kit", lastMode = "", lastAsk = "", lastAction = "", lastSleep = false;
const heroPages = {kit:"Вещи", tech:"Приёмы", skills:"Навыки", sets:"Наборы"};
const pathLabel = () => state.mode === "combat" ? "Бой" : state.sleeping ? "Сон" : state.mode === "camp" ? "Привал" : "Путь";
function goPath(){
  closeSheet();
  state.view = "scene";
  commit();
}
function openHero(tab){
  if (state.mode === "combat" || state.mode === "dead") return;
  closeSheet();
  heroTab = tab;
  state.view = "sheet";
  $("#heroScroll").scrollTop = 0;
  commit();
}
function mobileHero(){
  if (state.view !== "sheet") return;
  const bag = heroTab === "kit", s = state;
  $("#heroTabs").innerHTML = Object.entries(heroPages).map(([k,t]) =>
    '<button data-hero="'+k+'" aria-pressed="'+(heroTab === k)+'">'+t+'</button>').join("");
  $("#kit").hidden = !bag;
  const prep = $("#prepBody"); prep.hidden = bag;
  $("#heroStats").innerHTML = '<div><b>'+esc(s.name)+'</b><small>Опыт '+s.xp+' / '+xpNext()+'</small></div><strong>'+icon("swords")+'Атака '+atk()+'</strong><strong>'+icon("shield")+'Защита '+def()+'</strong>';
  $("#invTitle").textContent = "Сумка · " + s.inv.length + " / " + BALANCE.bag;
  if (bag) return;
  /* a redraw must not wipe the name the player is typing */
  if (prep.dataset.tab === heroTab && prep.contains(document.activeElement) && document.activeElement.matches("[data-name]")) return;
  prep.dataset.tab = heroTab;
  const page = prepContent(heroTab);
  prep.innerHTML = '<h3>'+esc(KITS[X.kit(s)])+'</h3>' + page.html;
  prep.onclick = e => { if (!busy) page.handle(e); };
  prep.onchange = e => {
    const i = e.target.dataset.name;
    if (i !== undefined) send({k:"nameSet", i:+i, name:e.target.value});
  };
}
function compareItem(id){
  if (!ITEMS[id].slot) return {html:state.sleeping ? "<p>Сейчас вы спите.</p>" : ""};
  const copy = {...state, equip:{...state.equip}, inv:state.inv.slice()};
  const exchange = R.equip(copy, copy.inv.findIndex(x => x.id === id));
  if (!exchange) return {full:true,html:'<p class="warn">Сначала освободите ячейку в сумке.</p>'};
  const removed = [exchange.prev, exchange.off?.id].filter(Boolean).map(k => ITEMS[k].name);
  const crit = s=>R.crit(s)+(X.cls(s)==="dagger" ? BALANCE.fight.daggerCrit : 0);
  const pairs = [[R.atk,"Атака"],[R.def,"Защита"],[R.maxMp,"Мана"],[crit,"Крит",true],[R.flee,"Базовый побег",true]];
  const diff = pairs.map(([f,t,p]) => {
    const a=f(state), b=f(copy), fmt=n => p ? Math.round(n*100)+"%" : n;
    return a===b ? "" : '<span>'+t+' '+fmt(a)+' → <b class="'+(a>b?"n-hurt":"n-heal")+'">'+fmt(b)+'</b></span>';
  }).join("");
  return {html:'<div class="comparison">'+(removed.length ? '<p>В сумку уйдёт «'+removed.join("», «")+'».</p>' : '')+diff+(state.sleeping?'<p>Сменить вещи можно после сна.</p>':'')+'</div>'};
}
function mobileNav(){
  const section=$("#bookOv") ? "book" : $("#ov [data-lamp]") ? "map" : "";
  const app=$("#app");
  const wasSection=app.classList.contains("sectionOpen");
  app.classList.toggle("sectionOpen",!!section);
  if (wasSection && !section)requestAnimationFrame(fitScene);
  if (section) {
    app.inert=false;
    $("#overlayRoot").firstElementChild.classList.add("section-screen");
    $("#overlayRoot [role=dialog]")?.setAttribute("aria-modal","false");
  }
  const sheet = !section && state.view === "sheet";
  for(const [id,active] of [["#mapBtn",section==="map"],["#journalBtn",section==="book"],["#dockSheet",sheet]]){
    $(id).classList.toggle("on",active); $(id).setAttribute("aria-pressed",String(active));
  }
  const path = $("#pathBtn");
  path.classList.toggle("on", !sheet && !section);
  path.setAttribute("aria-pressed", String(!sheet && !section));
  path.querySelector("span").textContent = pathLabel();
  if (!sheet || state.mode !== "camp" || state.sleeping) napFrom = false;
  $("#liveTask").hidden = !(sheet || section) || !(state.act || state.sleeping || napFrom);
  liveTask();
  sectionEdges();
}
function sectionEdges(){
  if(!$("#app").classList.contains("sectionOpen"))return;
  const el=$("#overlayRoot").firstElementChild;
  if(!el)return;
  const top=$("#liveTask").hidden ? $(".status") : $("#liveTask");
  el.style.top=Math.ceil(top.getBoundingClientRect().bottom+6)+"px";
  el.style.bottom=Math.ceil(innerHeight-$(".dock").getBoundingClientRect().top+6)+"px";
}
/* gone from the choice of sleep to the preparation: the same bar leads back */
let napFrom = false;
function napBack(on){ napFrom = on; mobileNav(); }
function liveTask(){
  const out = $("#liveTask");
  if (!out.hidden) out.textContent = napFrom ? "← К выбору сна" : napping() ? "Сон · ещё "+mins(napLeft())+" · К пути →" : state.sleeping ? "Сон до "+hhmm(state.restTo ?? 5)+" · К пути →" :
    state.act && working() ? actLeft(P.left(state,clock()))+" · К пути →" : state.act ? (state.act.kind==="road"?"Дорога":state.act.kind==="work"?"Работа":"Исследование")+" · "+secs(P.left(state,clock()))+" · К пути →" : "";
}
function mobileTransitions(){
  const s=state, alert = s.mode==="combat" || s.mode==="dead" || s.ask || P.threat(s);
  const ask = s.ask?.id || (P.threat(s) ? "ambush" : "");
  const changed = s.mode!==lastMode || ask!==lastAsk;
  if (alert && changed) {
    $("#sayInput").blur();
    closeSheet(); s.view="scene"; s.logTab="events"; UI.unread.events=0;
    STICK["#log"]=true; renderLtabs();
    requestAnimationFrame(()=>{ $("#log").scrollTop=$("#log").scrollHeight; });
  }
  if (s.mode==="combat" || s.mode==="dead") s.view="scene";
  if (lastAction && !s.act && $("#ov")?.dataset.confirmAct==="stop") closeSheet();
  if ((lastAction && !s.act || lastSleep && !s.sleeping) && $("#ov [data-lamp]")) closeSheet();
  if (lastMode && (changed || !!s.act!==!!lastAction || lastSleep!==!!s.sleeping)) lockTransition();
  lastMode=s.mode; lastAsk=ask; lastAction=s.act?.kind || ""; lastSleep=!!s.sleeping;
}
let guardUntil = 0;
function lockTransition(){ guardUntil = performance.now()+300; }
function confirmExit(act, title, text, button){
  const key = state.enemy?.uid, action = state.act?.start, place=state.place?.id;
  const opened=performance.now(), left=P.kept(state);
  openSheet(sheetHead(act==="flee"?"run":"torch",loc().name,title)+'<p>'+text+'</p>',[
    {label:"Остаться",cls:act==="onward" && P.kept(state) ? "primary" : "",fn:()=>{}},
    {label:button,cls:"danger",fn:()=>{
      if (performance.now()-opened<300) return true;
      if (!busy && key===state.enemy?.uid && action===state.act?.start && place===state.place?.id && left===P.kept(state)) press(act);
    }}
  ]);
  $("#ov").dataset.confirmAct=act;
}
function commandGuard(e){
  const b=e.target.closest("[data-act]"); if (!b || b.disabled || busy) return;
  const a=b.dataset.act;
  if (performance.now()<guardUntil) { e.stopImmediatePropagation(); return; }
  if (a==="flee"){
    e.stopImmediatePropagation();
    const p=Math.min(100, Math.max(0,Math.round(100*(R.flee(state)+(R.weather(state).flee||0)+(state.enemy.far?BALANCE.fight.fleeFar:0)))));
    confirmExit(a,"Попытаться сбежать?", "Шанс побега "+p+"%. Если не получится, враг сделает ход.","Сбежать");
  } else if (a==="stop"){
    e.stopImmediatePropagation();
    const h=state.act && working();
    if (h) confirmExit(a,"Прервать "+(state.act.kind==="hunt"?"охоту":"сбор")+"?", `Завершено: ${tries(state.act.done)}, ${low(h.sum)}: ${state.act.got}. Начатая попытка не засчитается и останется в запасе.`,"Прервать и забрать");
    else confirmExit(a,"Остановиться?", "Текущее действие закончится без результата.","Прервать");
  } else if (a==="onward" && P.canGo(state)){
    e.stopImmediatePropagation();
    confirmExit(a,"Покинуть место?", "На рубеже "+(state.place.frontier+1)+" откроется новое место. Вернуться именно сюда уже не получится.</p>"+keptNote()+"<p>",P.kept(state) ? leaveLabel() : "Дальше");
  }
}
function mobileLayout(){
  const s=state, app=$("#app"), box=$("#actions");
  app.classList.toggle("battling",s.mode==="combat");
  app.classList.toggle("fallen",s.mode==="dead");
  mobileNav();
  const btn=k=>box.querySelector('[data-act="'+k+'"]');
  const last=(...keys)=>keys.forEach(k=>{const b=btn(k); if(b)box.append(b);});
  if (s.mode!=="combat" && s.mode!=="dead"){
    if (napping()) btn("wake")?.classList.remove("wide");
    else if (s.sleeping){
      btn("noop")?.classList.remove("wide"); btn("wake")?.classList.remove("wide");
      if(btn("noop"))btn("noop").querySelector("span").textContent = "Сон · "+hhmm(gameHour());
    } else if (s.mode==="camp"){
      last("breakcamp","rest","prep","reflect","cook");
    } else if (s.ask) {
      box.insertAdjacentHTML("afterbegin",'<div class="decision">'+esc(ASKS[s.ask.id]?.title||"Решите, как поступить")+'</div>');
    } else if (s.act){
      if(working()) btn("stop")?.classList.remove("wide");
      else if(btn("stop")){ btn("stop").classList.remove("wide"); box.querySelector(".trip").classList.add("half");
        const name=box.querySelector(".trip span");
        if (s.act.kind==="explore")name.textContent="Поиск"; }
    } else if (btn("lantern")) last("lantern","prep");
    else if (btn("room")) last("room","leaveInn","rumor");
    else if (btn("explore") || btn("delve")){
      last("explore","delve","camp");
      const onward=btn("onward");
      if(onward && !P.canGo(s))onward.disabled=true;
      const note=box.querySelector(".way-note");
      if(note && btn("explore")) note.textContent="Выход пока не найден"+(loc().gate && !s.place.open ? " · "+loc().gate.short : "");
    } else if (P.threat(s)){
      const note=box.querySelector(".way-note"); if(note){note.textContent="Впереди засада. Выберите действие";box.prepend(note);}
    }
  }
  app.classList.toggle("dense", box.children.length>4 || !!s.ask || !!box.querySelector(".services"));
  fitScene(); syncEnd();
}
function fitScene(){
  const app=$("#app");
  if(app.classList.contains("sectionOpen")){sectionEdges();return;}
  if(app.classList.contains("sheeting"))return;
  const h=app.clientHeight, top=app.querySelector(".top");
  const style=getComputedStyle(app), gap=parseFloat(style.rowGap);
  const visible=[...app.children].filter(b=>b.offsetHeight && b!==top && b!==$("#stage"));
  const occupied=visible.reduce((n,b)=>n+b.offsetHeight,0)+(visible.length+1)*gap+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
  const room=h-occupied;
  const minLog=app.classList.contains("chatting")?186:Math.min(172,Math.max(128,room*.41));
  const scene=Math.min(room-minLog, Math.min(app.clientWidth*.76,h*.345),room*(app.classList.contains("chatting") ? .34 : .47));
  app.style.setProperty("--scene",Math.max(96,Math.round(scene))+"px");
  app.classList.toggle("noArt",room < (state.mode==="combat" ? 261 : 215));
}
/* A symmetric mark, independent of the platform font's baseline. */
const closeMark = '<svg class="close-mark" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>';
function prepareDialog(){
  const el=$("#ov .sheet"); if(!el)return;
  $("#app").inert=true;
  el.setAttribute("aria-label", el.querySelector("h3")?.textContent || "Действия");
  const bar=document.createElement("div");
  bar.className="dialog-bar";
  const heading=el.querySelector(":scope > .sheet-head");
  if (heading) bar.append(heading);
  bar.insertAdjacentHTML("beforeend",'<button type="button" class="ux-close" aria-label="Закрыть">'+closeMark+'</button>');
  bar.querySelector(".ux-close").onclick=requestSheetClose;
  el.prepend(bar);
  if(el.querySelector("[data-lamp]"))el.classList.add("lamp-window");
  mobileNav();
  el.querySelectorAll("[data-rest]").forEach(b=>b.closest(".quest").classList.add("rest-row"));
}
function confirmRestart(){
  openSheet(sheetHead("gear","Настройки","Удалить героя?")+"<p>Прогресс будет стёрт. Это действие нельзя отменить.</p>",[
    {label:"Отмена",fn:()=>{}},{label:"Удалить",cls:"danger",fn:()=>send({k:"restart"})}]);
}
function mobileBook(){
  $("#app").inert=true;
  mobileNav();
  const root=$("#bookOv .book");
  const labels={quests:"Задачи",beasts:"Враги",map:"Места",skills:"Умения",notes:"Записи"};
  root.querySelectorAll(".ribbon").forEach(b=>{if(!b.querySelector("span")) b.insertAdjacentHTML("beforeend","<span>"+labels[b.dataset.jtab]+"</span>");});
  if(BOOK.tab!=="beasts")return;
  const unseen=[...root.querySelectorAll(".pages .jrow.unk")];
  if(unseen.length){
    const details=document.createElement("details");
    details.innerHTML='<summary>Ещё не встречены · '+unseen.length+'</summary>';
    unseen[0].before(details);
    unseen.forEach((b,i)=>{b.querySelector("b").textContent="Силуэт "+(i+1);b.querySelector("small").textContent="Узнать места обитания"; details.append(b);});
  }
}
function syncEnd(){
  const log=state.logTab==="chat"?$("#chatLog"):$("#log");
  $("#toEnd").hidden=!log.clientHeight || log.scrollHeight-log.scrollTop-log.clientHeight<25;
}
function initMobile(){
  try{document.documentElement.classList.toggle("largeType", localStorage.getItem("ux.big")==="1");}catch{}
  $("#pathBtn").onclick=()=>{goPath();if(state.logTab==="chat")setLogTab("events");}; $("#liveTask").onclick=()=>{ const back=napFrom; goPath(); if(back) showRest("camp"); };
  $("#heroTabs").onclick=e=>{const b=e.target.closest("[data-hero]"); if(b && !busy)openHero(b.dataset.hero);};
  $("#leaveChat").addEventListener("pointerdown",e=>e.preventDefault());
  $("#leaveChat").onclick=()=>{ $("#sayInput").blur(); setLogTab("events"); };
  $("#figure").onkeydown=e=>{if (e.key==="Enter"||e.key===" "){e.preventDefault();showLook();}};
  $("#actions").addEventListener("click",commandGuard,true);
  $("#toEnd").onclick=()=>{const sel=state.logTab==="chat"?"#chatLog":"#log"; STICK[sel]=true; $(sel).scrollTop=$(sel).scrollHeight;syncEnd();};
  for(const log of [$("#log"),$("#chatLog")])log.addEventListener("scroll",syncEnd,{passive:true});
  const editChat=()=>{
    const focus=document.activeElement===$("#sayInput");
    $("#app").classList.toggle("typing",focus);
    $("#leaveChat").textContent = state.mode==="combat" ? "К бою" : "К пути";
    $("#app").style.setProperty("--keyboard",focus && window.visualViewport ? visualViewport.height+"px" : "100dvh");
    if(focus && state.mode==="combat")$("#sayInput").placeholder="Идёт бой · Сообщение…";
    else $("#sayInput").placeholder="Написать…";
    fitScene();
  };
  $("#sayInput").addEventListener("focus",editChat); $("#sayInput").addEventListener("blur",()=>requestAnimationFrame(editChat));
  window.visualViewport?.addEventListener("resize",editChat);
  if(window.ResizeObserver){
    const observer=new ResizeObserver(()=>{fitScene();syncEnd();sectionEdges();});
    for(const sel of ["#app","#actions",".status",".dock"])observer.observe($(sel));
    new ResizeObserver(()=>{if(!$("#arena").hidden && $("#arena").offsetHeight)renderArena();}).observe($("#arena"));
  }
  new MutationObserver(()=>{if(!$("#overlayRoot").firstChild) $("#app").inert=false;}).observe($("#overlayRoot"), {childList:true});
  setInterval(liveTask,500);
}
