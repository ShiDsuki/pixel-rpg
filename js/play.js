"use strict";
/* ================= cues: what core/world.js says has happened, shown and sounded on this screen ================= */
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
const PLAY = {
  say(m){ if (m.t === "chat") state.chat.push(m); appendMsg(m); },
  snd:k => snd(k), haptic:k => haptic(k), endTrip:() => endTrip(), glow:() => fxHeal(),
  pop(who, text, kind, small, delay){ delay ? setTimeout(() => pop(who, text, kind, small), delay) : pop(who, text, kind, small); },
  toScene(){ techOpen = false; state.view = "scene"; if (state.logTab === "chat") setLogTab("events"); },
  hurt:showHurt, foeHurt:showFoeHurt,
  strike(dmg, crit, bow, later){
    const act = () => {
      heroStrike();
      if (bow) { setTimeout(fxArrow, BOW_REL); showFoeHurt(dmg, crit, BOW_HIT); setTimeout(() => snd(crit ? "crit" : "hit"), BOW_HIT); }
      else { anim($("#hero"), "lunge"); showFoeHurt(dmg, crit); snd(crit ? "crit" : "hit"); }
    };
    later ? setTimeout(act, later) : act();
  },
  cast(id){ anim($("#hero"), "cast"); ({heal:fxHeal, fire:fxFire, ice:fxIce})[id]?.(); },
  foeDead(){ foeExit = "dead"; },
  heroDeath:() => heroDeathStart(),
  lightning:onFoe => strike(onFoe ? .72 : heroX() / 100, .7),
  restart(){ bgKey = ""; state.log = []; renderLog(); },
};
/* plays the list; a "beat" shows the hero as he is at that moment and waits, so the enemy's answer comes after a pause */
function playCues(cues, end){
  let i = 0; setBusy(true);
  const go = () => {
    while (i < cues.length) {
      const [k, ...a] = cues[i++];
      if (k === "beat") { Object.assign(state, a[0]); techOpen = false; commit(); setTimeout(go, a[1]); return; }
      try { PLAY[k] && PLAY[k](...a); } catch (e) { console.error(e); } /* a failed effect must never stop the game */
    }
    setBusy(false); end();
  };
  go();
}
