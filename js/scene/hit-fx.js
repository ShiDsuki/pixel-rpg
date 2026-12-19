"use strict";
/* ================= spell & hit effects (DOM sparks over the arena) ================= */
function fxEl(cls, x, y, vars){
  const el = document.createElement("span");
  el.className = "fx " + cls; el.style.left = x + "%"; el.style.top = y + "%";
  if (vars) for (const k in vars) el.style.setProperty(k, vars[k]);
  $("#arena").appendChild(el);
  setTimeout(() => el.remove(), 1600);
  return el;
}
function burst(x, y, kind){
  fxEl("fx-burst " + kind, x, y);
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * 6.283, d = 28 + Math.random() * 46;
    fxEl("fx-spark " + kind, x, y, {"--dx":Math.cos(a) * d + "px", "--dy":Math.sin(a) * d + "px"});
  }
}
/* arrows: the string is let go at BOW_REL, the arrow lands at BOW_HIT (ms after the shot begins) */
const BOW_REL = 300, BOW_HIT = 450, ARROW_PX = "assets/fx/arrow.png";
const isBow = () => !!state.equip.weapon && ITEMS[state.equip.weapon].vis === "bow";
function fxArrow(){
  snd("bow");
  const [fx, fy] = foeXY(), side = $("#arena").dataset.pose === "side";
  const el = fxEl("fx-arrow", heroX() + (side ? 7 : 4), fy + (side ? 4 : 10), {"--x1":(fx - 3) + "%", "--y1":(fy + 2) + "%"});
  el.style.backgroundImage = `url(${ARROW_PX})`; setTimeout(() => el.remove(), BOW_HIT - BOW_REL + 30);
}
function fxFire(){ const [fx, fy] = foeXY(); fxEl("fx-orb", heroX() + 6, fy + 8, {"--x1":fx + "%", "--y1":fy + "%"}); setTimeout(() => burst(fx, fy, "fire"), 380); }
function fxIce(){
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + Math.random() * .4, r = 70 + Math.random() * 20;
    const [fx, fy] = foeXY(); fxEl("fx-shard", fx, fy, {"--dx":Math.cos(a) * r + "px", "--dy":Math.sin(a) * r + "px", "--rot":(a * 57.3 + 90) + "deg", "animation-delay":(i * 30) + "ms"});
  }
  setTimeout(() => { const [fx, fy] = foeXY(); burst(fx, fy, "ice"); }, 420);
}
function fxHeal(){
  const x = heroX();
  fxEl("fx-ring", x, $("#arena").dataset.pose === "side" ? sideY(80) : 88);
  for (let i = 0; i < 14; i++) fxEl("fx-mote", x + (Math.random() - .5) * 26, 45 + Math.random() * 42, {"animation-delay":(Math.random() * .45) + "s"});
}
