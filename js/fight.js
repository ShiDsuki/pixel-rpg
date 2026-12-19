"use strict";
/* ================= the buttons of a fight ================= */
let techOpen = false; /* the list of three techniques is on the buttons; opening it costs nothing */
const INTENT = {
  hit:["sword", "Обычный удар"], heavy:["swords", "Тяжёлый замах"], rush:["run", "Готовит рывок"], close:["boots", "Подходит ближе"], guard:["shield", "Закрывается"], rest:["star", "Открыт для удара"], aim:["torch", "Целится"], shot:["swords", "Готов выстрелить"],
};
function intentHTML(){
  const s = state, e = s.enemy, [ic, t] = e.frozen ? ["snow", "Пропустит ход"] : INTENT[e.plan], own = !e.frozen && (ENEMIES[e.key].tell || {})[e.plan];
  const f = s.fight, extra = [f.windup && "замах готов", !f.windup && f.next > 1 && "ваш удар усилен", f.gust && "порыв ветра", X.hidden(s) && "в тумане"].filter(Boolean)[0];
  return `<div class="intent ${e.frozen ? "" : e.plan}" role="status">${icon(ic)}<span>${own || t}</span><em>${extra ? extra + " · " : ""}${e.far ? "далеко" : "вплотную"}</em></div>`;
}
/* what a technique costs and what the moment means for it */
function techHTML(id){
  const t = TECH[id], why = X.block(state, id), h = X.hint(state, id), mod = t.spell ? wxMul(id) : 1;
  const note = why || (mod > 1 ? "Погода усиливает. " : mod < 1 ? "Погода ослабляет. " : "") + (h ? h[0] : t.desc.split(". ")[0].replace(/\.$/, ""));
  const cost = t.spell ? SPELLS[id].cost + " маны" : id === "bandage" ? "×" + count("bandage") : "";
  return `<button class="btn tech" data-act="tech:${id}"${why ? " disabled" : ""}>${icon(t.icon)}<span>${t.name}</span><small class="${!why && h && h[1] ? "good" : ""}">${note}</small>${cost ? `<b class="cost">${cost}</b>` : ""}</button>`;
}
function fightHTML(){
  const s = state, hp = count("hp_potion"), mp = count("mp_potion");
  if (techOpen) return intentHTML() + X.prepared(s).filter(Boolean).map(techHTML).join("") + BTN("techs", "chev", "Назад", {cls:"back"});
  let h = intentHTML() + BTN("attack", "swords", "Атака", {cls:"primary"}) + BTN("guard", "shield", "Защита") + BTN("techs", "star", "Приёмы") + BTN("flee", "run", "Сбежать", {dis:s.enemy.boss});
  const chips = (hp ? CHIP("use:hp_potion", "potion", "Зелье ×" + hp) : "") + (mp ? CHIP("use:mp_potion", "potion", "Мана ×" + mp) : "");
  return h + (chips ? `<div class="chips">${chips}</div>` : "");
}
Object.assign(ACTIONS, {
  techs(){ techOpen = !techOpen; renderActions(); const l = $("#log"); l.scrollTop = l.scrollHeight; },
});
