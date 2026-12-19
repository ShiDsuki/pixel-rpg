"use strict";
/* ================= the buttons of a fight ================= */
let techOpen = false; /* legacy reset in play.js */
const INTENT = {
  hit:["sword", "Обычный удар"], heavy:["swords", "Тяжёлый замах"], rush:["run", "Готовит рывок"], close:["boots", "Подходит ближе"], guard:["shield", "Закрывается"], rest:["star", "Открыт для удара"], aim:["torch", "Целится"], shot:["swords", "Готов выстрелить"],
};
/* the advice of the moment: the words stand by the enemy's intention, the button gets a golden rim */
const tipNow = () => X.lesson({...state, tips:pref("tips")});
function intentHTML(){
  const s = state, e = s.enemy, tip = tipNow(), [ic, t] = e.frozen ? ["snow", "Пропустит ход"] : INTENT[e.plan], own = !e.frozen && (ENEMIES[e.key].tell || {})[e.plan];
  const f = s.fight, extra = [f.windup && "замах готов", !f.windup && f.next > 1 && "ваш удар усилен", !tip && X.firstStep(s) && "атакуйте", f.gust && "порыв ветра", X.hidden(s) && "в тумане"].filter(Boolean)[0];
  return `<div class="intent ${e.frozen ? "" : e.plan}" role="status">${icon(ic)}<span>${own || t}${tip ? `<small>${tip.text}</small>` : ""}</span><em>${extra ? extra + " · " : ""}${e.far ? "далеко" : "вплотную"}</em></div>`;
}
function compactHint(id, h){
  if (!h) return "Готово";
  const [tip,good]=h;
  if (id==="aim") return good ? "Сильнее вдали" : state.enemy.far ? "Помеха" : "Без бонуса";
  if (id==="legshot") return good ? state.enemy.plan==="aim" ? "Срыв прицела" : "Остановит" : "Только урон";
  if (id==="stepback" && good) return "Уйти от удара";
  if (id==="stepback" && state.enemy.plan==="rush")return "Рывок догонит";
  if (tip.length<18) return tip;
  return ({deflect:good?"Отвод удара":"Не поможет",feint:good?state.enemy.plan==="guard"&&!state.enemy.frozen?"Пробьёт блок":"После отвода":"Чуть слабее",rim:"Срыв удара",halfsword:"Сквозь защиту",gap:good?"Есть брешь":"Без бонуса",windup:"Собьют замах",slash:good?"Ослабит рывок":"Уже ранен",rend:"Уже ранен",bulwark:"Нет удара",stepback:"Нет удара"})[id] || "Готово";
}
function quickTech(id, tip){
  if (!id) return '<button class="quick" disabled>Пусто</button>';
  const t=TECH[id], why=X.block(state,id), h=X.hint(state,id);
  const n=state.fight.cd[id]||0;
  const detail=why ? n ? "Ещё "+n+" х." : why.replace("Враг и так далеко","Уже далеко").replace("Враг далеко, щитом не достать","Слишком далеко").replace("Здоровье полное","Полное ОЗ") :
    t.spell ? SPELLS[id].cost+" маны"+(wxMul(id)>1?" ↑":wxMul(id)<1?" ↓":"") : id==="bandage" ? "Бинты ×"+count(id) : compactHint(id,h);
  return '<button class="quick'+(tip===id?' teach':'')+'" data-act="tech:'+id+'" '+(why?'disabled':'')+'><b>'+t.name+'</b><small class="'+(!why&&h&&h[1]?'good':'')+'">'+detail+'</small></button>';
}
function fightHTML(){
  const s=state;
  const potion=(id,label)=>BTN("use:"+id,"potion",label+" ×"+count(id),{dis:!count(id)});
  const ids=X.prepared(s), tip=(tipNow()||{}).id;
  return '<div class="signal">'+intentHTML()+'<button data-act="techs" aria-label="Подсказки приёмов">?</button></div>'+
    '<div class="quickbar">'+[0,1,2].map(i=>quickTech(ids[i],tip)).join("")+'</div>'+
    BTN("attack","swords","Атака",{cls:tip==="attack"?"primary teach":tip?"":"primary"})+BTN("guard","shield","Защита",{cls:tip==="guard"?"teach":""})+
    '<div class="fight-row">'+potion("hp_potion","Жизнь")+potion("mp_potion","Мана")+
    BTN("flee","run",s.enemy.boss?"Босс · без побега":"Сбежать",{dis:s.enemy.boss})+'</div>';
}
ACTIONS.techs=()=>{
  const list=X.prepared(state).filter(Boolean).map(id=>{
    const t=TECH[id], h=X.hint(state,id), why=X.block(state,id);
    const cost=t.spell ? " · "+SPELLS[id].cost+" маны" : "";
    const cd=BALANCE.tech[id]?.cd;
    return '<div class="quest"><b>'+icon(t.icon)+t.name+cost+'</b><p>'+t.desc+(cd?" Отдых "+cd+" х.":"")+'</p><p><em>'+(why || (h && h[0]) || "Готово")+'</em></p></div>';
  }).join("");
  openSheet(sheetHead("swords","Просмотр не тратит ход","Приёмы")+list,[]);
};
