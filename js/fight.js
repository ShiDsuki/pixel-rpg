"use strict";
/* ================= the buttons of a fight ================= */
let techOpen = false; /* legacy reset in play.js */
const INTENT = {
  hit:["sword", "Обычный удар"], heavy:["swords", "Тяжёлый замах"], rush:["run", "Готовит рывок"], close:["boots", "Подходит ближе"], guard:["shield", "Закрывается"], rest:["star", "Открыт для удара"], aim:["torch", "Целится"], shot:["swords", "Готов выстрелить"],
};
/* the advice of the moment: the words stand by the enemy's intention, the button gets a golden rim */
const tipNow = () => X.lesson({...state, tips:pref("tips")});
/* "take over" may be pressed while the hero's own move is being shown: it is sent as soon as that move is over */
ACTIONS.take = () => {
  const b = $('[data-act="take"] span'); if (b) b.textContent = "Сейчас…"; clearInterval(takeWait);
  takeWait = setInterval(() => { if (!(WORLD.raid(state) || {}).auto) return clearInterval(takeWait); if (!busy) { clearInterval(takeWait); send({k:"take"}); } }, 60);
};
let takeWait = 0;
/* attacked in his sleep: the hero waits for the player a little, then defends himself */
const selfLeft = () => "сам через " + secs(WORLD.raid(state).next - clock());
function intentHTML(){
  const s = state, n = WORLD.raid(s), e = s.enemy, tip = n && n.auto ? null : tipNow(), [ic, t] = e.frozen ? ["snow", "Пропустит ход"] : INTENT[e.plan], own = !e.frozen && (ENEMIES[e.key].tell || {})[e.plan];
  const f = s.fight, extra = [f.windup && "замах готов", !f.windup && f.next > 1 && "ваш удар усилен", !tip && X.firstStep(s) && "атакуйте", f.gust && "порыв ветра", X.hidden(s) && "в тумане"].filter(Boolean)[0];
  return `<div class="intent ${e.frozen ? "" : e.plan}" role="status">${icon(ic)}<span>${own || t}${tip ? `<small>${tip.text}</small>` : ""}</span><em>${n && !n.auto ? `<i id="selfLeft">${selfLeft()}</i> · ` : extra ? extra + " · " : ""}${e.far ? "далеко" : "вплотную"}</em></div>`;
}
function compactHint(id, h){
  if (!h) return "Готово";
  const [tip,good]=h;
  if (id==="aim") return good ? "Сильнее вдали" : state.enemy.far ? "Помеха" : "Без бонуса";
  if (id==="legshot") return good ? state.enemy.plan==="aim" ? "Срыв прицела" : "Остановит" : "Только урон";
  if (id==="stepback" && good) return "Уйти от удара";
  if (id==="stepback" && state.enemy.plan==="rush")return "Рывок догонит";
  if (tip.length<18) return tip;
  return ({deflect:good?"Парирует удар":"Не поможет",feint:good?state.enemy.plan==="guard"&&!state.enemy.frozen?"Пробьёт блок":"Ударит сильнее":"Чуть слабее",rim:"Срыв удара",halfsword:"Сквозь защиту",gap:good?"Есть брешь":"Без бонуса",windup:"Собьют замах",slash:good?"Ослабит рывок":"Уже ранен",rend:"Уже ранен",bulwark:"Нет удара",stepback:"Нет удара"})[id] || "Готово";
}
function quickTech(id, tip){
  if (!id) return '<button class="quick" disabled>Пусто</button>';
  const t=TECH[id], why=X.block(state,id), h=X.hint(state,id);
  const n=state.fight.cd[id]||0;
  const detail=why ? n ? "Ещё "+R.turns(n) : why.replace("Враг и так далеко","Уже далеко").replace("Враг далеко, щитом не достать","Слишком далеко") :
    t.spell ? SPELLS[id].cost+" маны"+(wxMul(id)>1?" ↑":wxMul(id)<1?" ↓":"") : id==="bandage" ? "Бинты ×"+count(id) : compactHint(id,h);
  return '<button class="quick'+(tip===id?' teach':'')+'" data-act="tech:'+id+'" '+(why?'disabled':'')+'><b>'+t.name+'</b><small class="'+(!why&&h&&h[1]?'good':'')+'">'+detail+'</small></button>';
}
/* the pouch opened in place of the skills; it shuts by itself with the next round and with the next enemy */
let pouchAt = "";
const roundKey = () => state.stats.kills + ":" + state.fight.round + ":" + state.places;
ACTIONS.pouch = () => { pouchAt = pouchAt === roundKey() ? "" : roundKey(); snd("click"); renderActions(); };
function quickScroll(id){
  const it=ITEMS[id], p=X.scrollPower(state,id), why=X.scrollBlock(state,id), heal=it.spell==="heal";
  return '<button class="quick" data-act="use:'+id+'"'+(why?' disabled':'')+'><b>'+it.short+' ×'+R.atHand(state,id)+'</b><small>'+(why||(it.spell==="ice"?"Враг теряет ход":(heal?"+":"")+p.low+"–"+p.high+(heal?" здоровья":" урона")))+'</small></button>';
}
/* only what lies in the pouch is shown; empty places just fill the row */
function pouchRow(s){
  const a=[...R.pouch(s).slice(1).filter(Boolean).map(quickPotion),...R.belt(s).filter(Boolean).map(quickScroll)];
  while(a.length<3)a.push('<button class="quick" disabled>Пусто</button>'); return a.join("");
}
function quickPotion(id){
  if (!id) return '<button class="quick" disabled>Пусто</button>';
  const n=R.atHand(state,id), it=ITEMS[id];
  return '<button class="quick" data-act="use:'+id+'"'+(n?'':' disabled')+'><b>'+(it.short||it.name)+' ×'+n+'</b><small>'+"+"+it.power+(it.use==="heal"?" здоровья":" маны")+'</small></button>';
}
function fightHTML(){
  const s=state;
  if((WORLD.raid(s)||{}).auto) return '<div class="signal">'+intentHTML()+'<button data-act="techs" aria-label="Подсказки умений">?</button></div>'+
    '<p class="self-note">Герой защищается сам · '+(WORLD.raid(s).style ? WATCH[WORLD.raid(s).style].name+(WORLD.raid(s).potions ? " · зелий\u00a0"+(WORLD.raid(s).drunk||0)+"\u00a0из\u00a0"+WORLD.raid(s).potions : " · без зелий") : "осторожно, без зелий")+'</p>'+BTN("take","swords","Взять управление",{cls:"wide primary"});
  const belt=R.pouch(s), first=belt[0], open=pouchAt===roundKey();
  const ids=X.prepared(s), tip=(tipNow()||{}).id;
  return '<div class="signal">'+intentHTML()+'<button data-act="techs" aria-label="Подсказки умений">?</button></div>'+
    BTN("attack","swords","Атака",{cls:tip==="attack"?"primary teach":tip?"":"primary"})+BTN("guard","shield","Защита",{cls:tip==="guard"?"teach":""})+
    '<div class="quickbar">'+(open ? pouchRow(s) : [0,1,2].map(i=>quickTech(ids[i],tip)).join(""))+'</div>'+
    '<div class="fight-row">'+(first ? BTN("use:"+first,"potion",(ITEMS[first].short||ITEMS[first].name)+" ×"+R.atHand(s,first),{dis:!R.atHand(s,first)}) : BTN("noPotion","potion","Пусто",{dis:true}))+
    BTN("pouch",open?"swords":"chest",open?"Умения":"Подсумок")+
    BTN("flee","run",s.enemy.boss?"Сильный враг · не сбежать":"Сбежать",{dis:s.enemy.boss})+'</div>';
}
ACTIONS.techs=()=>{
  const list=X.prepared(state).filter(Boolean).map(id=>{
    const t=TECH[id], h=X.hint(state,id), why=X.block(state,id);
    const cost=t.spell ? " · "+SPELLS[id].cost+" маны" : "";
    const cd=BALANCE.tech[id]?.cd;
    return '<div class="quest"><b>'+icon(t.icon)+t.name+cost+'</b><p>'+t.desc+(cd?" Восстановление: "+R.turns(cd)+".":"")+'</p><p><em>'+(why || (h && h[0]) || "Готово")+'</em></p></div>';
  }).join("");
  openSheet(sheetHead("swords","Просмотр не тратит ход","Умения")+list,[]);
};
