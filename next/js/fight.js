"use strict";
/* ================= the fight on this screen: sends moves to core/combat.js and tells the events it returns ================= */
let techOpen = false; /* the list of three techniques is on the buttons; opening it costs nothing */
function startCombat(key, n, o = {}){
  const b = ENEMIES[key], s = state;
  s.seen[key] = 1; endTrip(); techOpen = false;
  X.begin(s, key, n || (s.place ? s.place.frontier : P.reach(s)), dice, o);
  s.enemy.uid = Date.now(); snd("combat");
  say("title", b.boss ? "Последний бой" : b.elite ? "Элитный враг!" : "Бой начался!", {icon:"swords", mood:"bad"});
  say("lore", b.intro);
  if (o.surprise) say("warn", "Вас застали врасплох! Враг бьёт первым.");
  if (!s.toldFight) { s.toldFight = true; say("lore", "Над кнопками видно, что готовит враг. От тяжёлого удара лучше закрыться или отскочить, рывок и замах можно сорвать."); }
  s.view = "scene"; if (s.logTab === "chat") setLogTab("events");
  haptic("hit");
  commit();
  if (o.surprise) foeAnswer();
}

/* --- what is shown --- */
function showHurt(n){
  pop("hero", "−" + n, "hurt"); anim($("#hero"), "hit"); heroPose("hurt", 300); snd("hurt");
  if (state.view === "sheet") anim($("#stage"), "shake");
  const hpS = $("#hpStat"); hpS.classList.add("flash"); setTimeout(() => hpS.classList.remove("flash"), 500);
  haptic("hurt");
}
function showFoeHurt(n, crit, delay){
  const show = () => { pop("foe", crit ? n + "!" : String(n), "deal"); anim($("#foeFig"), "hit"); };
  delay ? setTimeout(show, delay) : show();
}
function hurtPlayer(n){ R.damageHero(state, n); showHurt(n); }
const tellFalter = e => say("warn", `${e.name} ${g(e, "дрогнул", "дрогнула")}, но продолжает атаку!`);
const BLOW = {sword:"Вы рубите мечом", dagger:"Вы бьёте кинжалом", axe:"Вы обрушиваете секиру", great:"Вы бьёте двуручным мечом с плеча", bow:"Стрела находит цель"};
const TECH_BLOW = {
  feint:"Вы показываете удар с одной стороны и бьёте с другой", rim:"Вы бьёте кромкой щита", halfsword:"Короткий точный удар в сочленение", slash:"Кинжал чертит по ноге врага",
  rend:"Вы режете с оттягом", gap:"Короткий укол", aim:"Вы задерживаете дыхание и спускаете тетиву", legshot:"Стрела бьёт в ногу", counter:"И тут же отвечаете",
};
function tellStrike(v, e, later){
  const lead = TECH_BLOW[v.tech] || (v.bow && v.far ? "Вы стреляете издали" : BLOW[state.equip.weapon && ITEMS[state.equip.weapon].vis] || "Вы бьёте кулаком");
  say("deal", `${v.crit ? v.bow ? "Меткий выстрел! " : "Сокрушительный удар! " : ""}${lead}. ${e.name} получает ${N(v.dmg, "deal")} урона.${v.heavy ? " Замах удался." : ""}${v.shut ? " Поднятая защита приняла половину удара." : ""}`);
  haptic("hit");
  const act = () => {
    heroStrike();
    if (v.bow) { setTimeout(fxArrow, BOW_REL); showFoeHurt(v.dmg, v.crit, BOW_HIT); setTimeout(() => snd(v.crit ? "crit" : "hit"), BOW_HIT); }
    else { anim($("#hero"), "lunge"); showFoeHurt(v.dmg, v.crit); snd(v.crit ? "crit" : "hit"); }
  };
  later ? setTimeout(act, later) : act();
  if (v.falters) tellFalter(e);
}
function tellSpell(v, e){
  const note = v.mod > 1 ? " Погода усиливает чары." : v.mod < 1 ? " Погода гасит часть силы." : "";
  anim($("#hero"), "cast"); snd(v.id);
  if (v.id === "heal") { fxHeal(); pop("hero", "+" + v.heal, "heal"); say("heal", `Тёплый свет окутывает раны. ${N("+" + v.heal, "heal")} здоровья.${note}`); haptic("good"); return; }
  if (v.id === "fire") { fxFire(); say("magic", `Огненная стрела срывается с пальцев. ${e.name} получает ${N(v.dmg, "deal")} урона.${note}`); showFoeHurt(v.dmg, false, 400); }
  if (v.id === "ice") { fxIce(); say("magic", `Иней сковывает врага: ${N(v.dmg, "deal")} урона, ${e.name} не может двигаться${v.turns > 1 ? " два хода" : ""}.${note}`); showFoeHurt(v.dmg, false, 440); }
  haptic("hit"); if (v.falters) tellFalter(e);
}
function tellMiss(v, e){
  say("wx", v.why === "back" ? "Удар рассекает воздух там, где вы только что стояли." : v.why === "dodge" ? `Вы уходите в сторону. ${e.name} промахивается.`
    : `${e.name} бьёт наугад: ${state.weather === "fog" ? "туман" : "метель"} скрывает вас. Промах!`);
  pop("hero", "Промах", "deal", true); snd("whoosh");
}
const TELL = {
  strike:(v, e) => tellStrike(v, e, v.tech === "counter" ? 260 : 0),
  spell:tellSpell, miss:tellMiss,
  raise:v => { snd("guard"); say("deal", v.shield ? "Вы поднимаете щит и ждёте удара." : "Вы закрываетесь и ждёте удара."); },
  bulwark:() => { snd("guard"); say("deal", "Вы уходите за щит целиком."); },
  deflectReady:() => { snd("guard"); say("deal", "Вы выставляете клинок и ловите движение врага."); },
  windup:() => { snd("guard"); say("deal", "Вы заносите оружие. Следующий удар будет сокрушительным."); },
  wound:() => say("deal", "Рана кровоточит."),
  stop:(v, e) => say("deal", {heavy:`Замах сорван! ${e.name} теряет ход.`, rush:`Рывок остановлен! ${e.name} теряет ход.`, close:`${e.name} не может подойти.`}[v.plan]),
  back:() => { snd("whoosh"); say("deal", "Вы отскакиваете назад."); },
  bandage:v => { fxHeal(); snd("heal"); pop("hero", "+" + v.n, "heal"); say("heal", `Вы стягиваете рану бинтом: ${N("+" + v.n, "heal")} здоровья.`); },
  marked:() => say("wx", "Вы замираете и слушаете. Шаги, дыхание, хруст ветки. Теперь ясно, где враг."),
  drink:v => tellDrink(v.id, v.n),
  caught:() => say("warn", "Сбежать не вышло!"),
  fled:v => { snd("whoosh"); say("lore", `Вы скрываетесь${{fog:" в тумане", blizzard:" в метели"}[state.weather] || state.time === 3 && " в темноте" || ""}. ${v.name} теряет вас из виду.`); },
  frozen:(v, e) => say("magic", `${e.name} ${g(e, "скован", "скована")} льдом и пропускает ход.`),
  foeGuard:(v, e) => say("lore", `${e.name} закрывается и выжидает.`),
  close:(v, e) => say("warn", `${e.name} подходит вплотную.`),
  foeWait:(v, e) => say("lore", `${e.name} топчется рядом, выбирая момент.`),
  parry:(v, e) => { sheetPlay($("#foeFig"), "attack"); say("deal", `${e.name} ${v.verb}, но клинок отводит удар в сторону.`); pop("hero", "Отвод", "deal", true); snd("block"); },
  block:(v, e) => { sheetPlay($("#foeFig"), "attack"); say("deal", `${e.name} ${v.verb}, но щит принимает удар целиком!`); pop("hero", "Блок", "deal", true); haptic("hit"); snd("block"); },
  guard:(v, e) => { sheetPlay($("#foeFig"), "attack"); snd("block"); say("hurt", `${v.shield ? "Щит" : "Защита"} смягчает удар: ${e.name} ${v.verb} — ${N(v.dmg)} урона.`); showHurt(v.dmg); },
  hit:(v, e) => { sheetPlay($("#foeFig"), "attack"); say("hurt", `${v.through ? "Отвод не удержал. " : ""}${{heavy:"Тяжёлый удар! ", rush:"Рывок! "}[v.plan] || ""}${e.name} ${v.verb} — ${N(v.dmg)} урона!`); showHurt(v.dmg); },
  windupLost:() => say("warn", "Удар сбил ваш замах."),
  grit:v => { fxHeal(); pop("hero", "+" + v.n, "heal"); say("heal", `Второе дыхание! ${N("+" + v.n, "heal")} здоровья.`); },
  bleed:(v, e) => { say("deal", `${e.name} теряет кровь: ${N(v.dmg, "deal")} урона.`); setTimeout(() => pop("foe", String(v.dmg), "deal", true), 250); },
  open:(v, e) => { say("deal", `Рана раскрывается на бегу: ${N(v.dmg, "deal")} урона!`); showFoeHurt(v.dmg, true, 150); },
};
const tellAll = (ev, e) => ev.forEach(v => TELL[v.t](v, e));
function tellLearned(ids){
  for (const id of ids) { say("title", `Вы освоили: ${X.SKILLS[id].name}`, {icon:X.SKILLS[id].icon, mood:"good"}); say("lore", `${X.SKILLS[id].desc} Выбрать можно у огня, в «Подготовке».`); snd("level"); haptic("good"); }
}

/* --- the turn: the hero's move, then the enemy's answer after a beat --- */
function fight(what){
  if (busy) return;
  const e = state.enemy, ev = X.move(state, what, dice); if (!ev) return;
  techOpen = false; tellAll(ev, e);
  commit(); /* saved with state.owes: closing the game does not spare the hero the answer */
  if (state.mode === "combat") foeAnswer();
}
const setBusy = on => { busy = on; $("#actions").classList.toggle("busy", on); };
function foeAnswer(){
  setBusy(true);
  /* the killing blow: let the swing land before the foe falls */
  if (state.enemy.hp <= 0) { setTimeout(() => { setBusy(false); win(); commit(); }, isBow() ? BOW_HIT + 120 : 380); return; }
  setTimeout(() => {
    const s = state, e = s.enemy;
    tellAll(X.reply(s, dice), e);
    if (s.hp <= 0) die(); else if (e.hp > 0) weatherTick();
    if (s.mode === "combat" && e.hp <= 0) win();
    setBusy(false); commit();
  }, 650);
}
function win(){
  const s = state, e = s.enemy, {mult, gold, xp, drop} = R.reward(s, dice);
  say("title", `${e.name} ${g(e, "повержен", "повержена")}!`, {icon:"skull", mood:"good"});
  say("loot", `Опыт ${N("+" + xp, "deal")}${gold ? `, золото ${N("+" + gold, "gold")}` : ""}${mult > 1 ? " — кровавая луна удваивает добычу" : ""}.`);
  const learned = X.finish(s);
  s.gold += gold; s.mode = "explore"; s.enemy = null; s.defending = false; foeExit = "dead"; snd("win"); s.owes = false;
  questProgress("kill", e.key);
  s.kills[e.key] = (s.kills[e.key] || 0) + 1; s.stats.kills++; s.stats.gold += gold;
  haptic("good");
  lootDrop(drop, e.frontier);
  gainXp(xp); tellLearned(learned);
  if (e.errand && P.openGate(s)) say("lore", "Старик выходит во двор, долго смотрит на крысу и крякает. «Ну, вот и поспим». Он гремит ключами, и тяжёлый засов ложится на землю. Двор открыт.");
}
function die(){
  state.mode = "dead"; state.enemy = null; state.fight = null; state.owes = false; heroDeathStart(); snd("death");
  say("title", "Тьма смыкается…", {icon:"skull", mood:"bad"});
  say("lore", "Фонарь выпадает из руки, но не гаснет.");
}
/* weather acts at the end of every round */
function weatherTick(){
  const s = state, e = s.enemy, W = wx();
  if (s.mode !== "combat" || !e) return;
  if (W.mana && s.mp < maxMp()) { const m = Math.min(W.mana, maxMp() - s.mp); s.mp += m; pop("hero", "+" + m, "mana", true); }
  if (W.chill) {
    say("wx", `Метель пробирает до костей: ${N("−" + W.chill)} здоровья вам и врагу.`);
    e.hp -= W.chill; hurtPlayer(W.chill);
    if (s.hp <= 0) return die();
  }
  if (W.lightning && chance(W.lightning)) {
    const B = BALANCE.storm, onFoe = chance(B.onFoe), d = rnd(B.low, B.high);
    strike(onFoe ? .72 : (heroX() / 100), .7);
    haptic("hit");
    if (onFoe) { say("wx", `Удар молнии! ${e.name} получает ${N(d, "deal")} урона.`); if (R.damageEnemy(s, d)) tellFalter(e); showFoeHurt(d, false, 60); }
    else { say("wx", `Молния бьёт рядом с вами — ${N(d)} урона!`); hurtPlayer(d); if (s.hp <= 0) return die(); }
  }
}

/* --- the buttons of a fight --- */
const INTENT = {
  hit:["sword", "Обычный удар"], heavy:["swords", "Тяжёлый замах"], rush:["run", "Готовит рывок"], close:["boots", "Подходит ближе"], guard:["shield", "Закрывается"],
};
function intentHTML(){
  const s = state, e = s.enemy, [ic, t] = e.frozen ? ["snow", "Пропустит ход"] : INTENT[e.plan];
  const f = s.fight, extra = [f.windup && "замах готов", !f.windup && f.next > 1 && "ваш удар усилен", f.gust && "порыв ветра", X.hidden(s) && "в тумане"].filter(Boolean)[0];
  return `<div class="intent ${e.frozen ? "" : e.plan}" role="status">${icon(ic)}<span>${t}</span><em>${extra ? extra + " · " : ""}${e.far ? "далеко" : "вплотную"}</em></div>`;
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
  attack(){ fight("attack"); }, guard(){ fight("guard"); }, flee(){ fight("flee"); },
  techs(){ techOpen = !techOpen; renderActions(); const l = $("#log"); l.scrollTop = l.scrollHeight; },
});
