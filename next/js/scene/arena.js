"use strict";
/* ================= arena (top scene) ================= */
let foeUid = null, foeExit = null;
function anim(el, cls){ if (!el) return; if (cls === "hit" && el._sheet) sheetPlay(el, "hurt"); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
const heroX = () => ({back:50, camp:30, side:37}[$("#arena").dataset.pose] || 26);
const foeNear = () => state.mode === "combat" && state.enemy && !state.enemy.far;
const foeXY = () => $("#arena").dataset.pose === "side" ? [foeNear() ? 64 : 76, 62] : [72, 48];
function pop(who, text, kind, small){
  if (state.view === "sheet") return;
  const p = document.createElement("span");
  p.className = `pop n-${kind}${small ? " small" : ""}`;
  p.textContent = text;
  const side = $("#arena").dataset.pose === "side";
  p.style.left = ((who === "foe" ? (side ? foeXY()[0] : 70) : heroX()) + (Math.random() - .5) * 14) + "%";
  p.style.top = ((side ? 40 : 30) + Math.random() * 16) + "%";
  $("#arena").appendChild(p);
  setTimeout(() => p.remove(), 1200);
}
function renderArena(){
  const s = state, e = s.enemy, fight = s.mode === "combat" && !!e, ar = $("#arena");
  if (ar.hidden) return;
  const pose = sideOn() ? "side" : fight || s.mode === "dead" ? "front" : s.mode === "camp" ? "camp" : "back";
  ar.dataset.pose = pose; ar.dataset.wx = s.weather;
  ar.classList.toggle("calm", !fight); ar.classList.toggle("fight", fight);
  paintBg();
  spriteImg($("#hero"), heroCombatPose(), {weapon:s.equip.weapon && ITEMS[s.equip.weapon].vis, frame:HERO_FRAME});
  { const f = walkFrame(); spriteImg($("#heroBack"), f < 0 ? "back" : WALK.seq[f], {frame:[112, 112, 288, 376]}); }
  spriteImg($("#heroCamp"), "rest");
  $("#hero").classList.toggle("guard", fight && !!s.defending);
  $("#hero").classList.toggle("down", s.mode === "dead");
  const W = wx(), L = loc(), wIcon = s.weather === "clear" && s.time !== 3 ? "sun" : W.icon;
  const rest = Math.ceil(restLeft() / 60000), inn = s.inn && L.town;
  $("#plateL").innerHTML = `<span class="sub">${L.name}${inn ? " · трактир" : ""}</span><b>${esc(s.name)}</b><span class="sub">${whereLine()}</span><button class="wx-chip" data-wx-info aria-label="Погода: ${W.name}">${icon(wIcon)}${L.under ? "" : phase().name + " · " + hhmm(gameHour()) + " · "}${W.name}</button>${rest ? `<span class="buff" title="Бонус за отдых в трактире">${icon("star")}+5% опыта · ${rest} мин</span>` : ""}`;
  const sc = $("#sleepClock"); sc.hidden = !(s.sleeping && (inn || atFire()));
  if (!sc.hidden) sc.innerHTML = `<b>${hhmm(gameHour())}</b><span>сон до ${hhmm(s.restTo ?? 7)}</span>`;
  if (fight) {
    const uid = e.uid || e.key;
    if (foeUid !== uid) {
      const art = enemyArt(e.key);
      $("#foeSlot").innerHTML = `<div class="foe-fig enter${e.boss ? " boss" : ""}${art.float ? " float" : ""}" id="foeFig" style="--rim:${art.rim}"></div>`;
      $("#plateR").innerHTML = `<b>${e.name}</b><div class="bar"><i id="foeHpBar"></i></div><span class="sub" id="foeHpNum"></span><span class="tag" id="foeTag"></span>`;
      foeUid = uid;
    }
    if (!(sideOn() && bgKey.startsWith("side") && foePixel($("#foeFig"), e.key))) sprite($("#foeFig"), enemySVG(e.key));
    $("#foeHpBar").style.width = Math.max(0, e.hp / e.max * 100) + "%";
    $("#foeHpNum").textContent = `${Math.max(0, e.hp)} / ${e.max}`;
    if (fight) ar.classList.toggle("near", !e.far);
    $("#foeTag").textContent = e.frozen ? "скован льдом" : e.bleed ? "истекает кровью" : ENEMIES[e.key].elite ? "элита" : ENEMIES[e.key].stub ? "рисунок: " + ENEMIES[e.key].stub : "";
    $("#foeFig").classList.toggle("frozen", !!e.frozen);
  } else {
    const f = $("#foeFig");
    if (f && !f.dataset.out) {
      f.dataset.out = "1"; f.removeAttribute("id");
      const exit = foeExit || "leave";
      if (f._sheet && exit === "dead") { f.classList.remove("enter", "frozen"); sheetPlay(f, "die"); setTimeout(() => f.classList.add("fade"), 1800); setTimeout(() => f.remove(), 2700); }
      else { setTimeout(() => { f.classList.remove("enter", "hit", "frozen"); f.classList.add(exit); }, exit === "dead" ? 380 : 0); setTimeout(() => f.remove(), 1400); }
      setTimeout(() => { if (!foeUid) $("#plateR").innerHTML = ""; }, exit === "dead" ? 900 : 300);
    } else if (!f) $("#plateR").innerHTML = "";
    foeUid = null; foeExit = null;
  }
}
