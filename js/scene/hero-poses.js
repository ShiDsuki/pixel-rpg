"use strict";
/* ================= hero art: image poses (512 sheet cropped to 112..400 × 112..488) ================= */
const HERO_IMG = {front:"assets/hero/pose_front.webp", side:"assets/hero/pose_side.webp", back:"assets/hero/pose_back.webp", rest:"assets/hero/pose_rest.webp", attack:"assets/hero/pose_attack.webp", defend:"assets/hero/pose_defend.webp", hurt:"assets/hero/pose_hurt.webp", walkL:"assets/hero/pose_walkL.webp", walkR:"assets/hero/pose_walkR.webp", fall:"assets/hero/pose_fall.webp", death:"assets/hero/pose_death.webp"};
/* every pose crop lives on one shared 512×512 grid (feet on y≈480): origin of the crop + fist grip */
const HERO_POSE = {front:{o:[112,112]}, side:{o:[112,112], grip:[370,298]}, back:{o:[112,112]}, rest:{o:[69,128]}, attack:{o:[79,109], grip:[437,294]}, defend:{o:[91,127], grip:[208,350]}, hurt:{o:[93,139]}, walkL:{o:[106,112]}, walkR:{o:[112,112]}, fall:{o:[111,230]}, death:{o:[71,291]}}; /* walkL nudged 6px left so the pack lines up with the back pose */
const HERO_FRAME = [70, 100, 480, 388]; /* grid region shown in the combat slot: room for the weapon on the right */
/* short-lived combat poses (attack, hurt) override the stance; defend holds while guarding */
let heroFlash = {k:null, until:0};
function heroPose(k, ms){
  heroFlash = {k, until:performance.now() + ms};
  const h = $("#hero"); if (h) h._key = null; renderArena();
  setTimeout(() => { const h = $("#hero"); if (h) h._key = null; renderArena(); }, ms + 20);
}
const HERO_ATK_MS = 560;
const heroStrike = () => heroPose("attack", HERO_ATK_MS);
/* walk cycle (back view): left → back → right → back, only while moving along the road */
const WALK = {seq:["walkL", "back", "walkR", "back"], ms:260, start:0, until:0, raf:0};
const walkBob = [[0, 0], [0, -1], [0, 0], [0, -1]]; /* art-pixel sway/bob per frame: passing poses ride highest */
function heroWalk(cycles = 1){
  if (reduceMotion) return;
  const now = performance.now(), cyc = WALK.seq.length * WALK.ms;
  if (now >= WALK.until) WALK.start = now;
  WALK.until = WALK.start + Math.ceil((Math.max(now, WALK.until) + cycles * cyc - WALK.start) / cyc) * cyc;
  heroImg("walkL"); heroImg("walkR");
  if (!WALK.raf) WALK.raf = requestAnimationFrame(walkTick);
}
/* stop walking at once: a fight, a talk, an arrival */
function endTrip(){ WALK.until = 0; cancelAnimationFrame(WALK.raf); WALK.raf = 0; walkTick(); }
function heroWalkFor(ms){
  if (reduceMotion) return;
  const now = performance.now(), cyc = WALK.seq.length * WALK.ms;
  WALK.start = now; WALK.until = now + Math.ceil(ms / cyc) * cyc;
  heroImg("walkL"); heroImg("walkR");
  if (!WALK.raf) WALK.raf = requestAnimationFrame(walkTick);
}
function walkFrame(){
  const now = performance.now();
  return now < WALK.until ? Math.floor((now - WALK.start) / WALK.ms) % WALK.seq.length : -1;
}
function walkTick(){
  const h = $("#heroBack"), f = walkFrame(), {px} = artSize();
  if (f !== WALK.lf) { WALK.lf = f; if (f === 0 || f === 2) snd("step"); }
  if (h) {
    const [dx, dy] = f < 0 ? [0, 0] : walkBob[f];
    h.style.setProperty("--wx", dx * px + "px"); h.style.setProperty("--wy", dy * px + "px");
    h.classList.toggle("walking", f >= 0);
    spriteImg(h, f < 0 ? "back" : WALK.seq[f], {frame:[112, 112, 288, 376]});
  }
  WALK.raf = f < 0 ? 0 : requestAnimationFrame(walkTick);
}
/* death: hurt → fall (220 ms) → lying pose that fades away (CSS .hero.down) */
const DEATH_SEQ = [["hurt", 260], ["fall", 220]];
let deathT0 = 0;
function heroDeathStart(){
  deathT0 = performance.now(); heroImg("fall"); heroImg("death");
  let t = 0;
  for (const [, ms] of DEATH_SEQ) { t += ms; setTimeout(() => { const h = $("#hero"); if (h) h._key = null; renderArena(); }, t + 10); }
}
function heroCombatPose(){
  if (state.mode === "dead") {
    let t = deathT0 ? performance.now() - deathT0 : Infinity;
    for (const [k, ms] of DEATH_SEQ) { if (t < ms) return k; t -= ms; }
    return "death";
  }
  if (performance.now() < heroFlash.until) return heroFlash.k;
  return state.defending ? "defend" : "side";
}
const heroImgs = {};
function heroImg(k){
  if (!heroImgs[k]) {
    const i = new Image();
    i.onload = () => { ["#hero", "#heroBack", "#heroCamp"].forEach(q => { const h = $(q); if (h) h._key = null; }); renderArena(); };
    i.src = HERO_IMG[k]; heroImgs[k] = i;
  }
  return heroImgs[k];
}
/* weapon drawn into the empty fist of the side pose; units are source-image pixels */
function drawWeapon(x, vis, gx, gy, s){
  x.save(); x.translate(gx, gy); x.rotate(-Math.PI / 4); x.scale(s, s); x.lineCap = "round"; x.lineJoin = "round";
  const line = (x0, y0, x1, y1, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  const OUT = "#1a1210";
  if (vis === "bow") {
    x.rotate(Math.PI / 4);
    x.strokeStyle = OUT; x.lineWidth = 12; x.beginPath(); x.arc(-40, 0, 90, -1.05, 1.05); x.stroke();
    x.strokeStyle = "#8a5a32"; x.lineWidth = 7; x.beginPath(); x.arc(-40, 0, 90, -1.05, 1.05); x.stroke();
    const ex = -40 + 90 * Math.cos(1.05), ey = 90 * Math.sin(1.05);
    x.strokeStyle = "#e6dccb"; x.lineWidth = 2; x.beginPath(); x.moveTo(ex, -ey); x.lineTo(ex, ey); x.stroke();
  } else if (vis === "axe") {
    line(-24, 0, 128, 0, 12, OUT); line(-24, 0, 128, 0, 7, "#6a4a30");
    x.beginPath(); x.moveTo(96, -4); x.quadraticCurveTo(110, -40, 134, -36); x.quadraticCurveTo(130, -12, 136, 6); x.quadraticCurveTo(116, 4, 96, 6); x.closePath();
    x.fillStyle = "#b8b4c2"; x.strokeStyle = OUT; x.lineWidth = 4; x.fill(); x.stroke();
    line(110, -30, 130, -30, 2, "#e6e3ee");
  } else {
    const L = vis === "dagger" ? 70 : 140;
    line(-22, 0, 10, 0, 12, OUT); line(-22, 0, 10, 0, 7, "#5a3a26");
    x.beginPath(); x.moveTo(10, -6); x.lineTo(L - 10, -6); x.lineTo(L + 6, 0); x.lineTo(L - 10, 6); x.lineTo(10, 6); x.closePath();
    x.fillStyle = vis === "dagger" ? "#d9ccb4" : "#c4c0ce"; x.strokeStyle = OUT; x.lineWidth = 4; x.fill(); x.stroke();
    line(14, -1, L - 8, -1, 2, "#eeebf4");
    line(10, -16, 10, 16, 11, OUT); line(10, -15, 10, 15, 6, "#b08a4a");
    x.fillStyle = "#b08a4a"; x.strokeStyle = OUT; x.lineWidth = 3; x.beginPath(); x.arc(-25, 0, 6, 0, 7); x.fill(); x.stroke();
  }
  x.restore();
}
/* draw a hero pose into its host canvas: art-pixel scale ("pixel") or device scale ("smooth") */
function spriteImg(host, k, opts = {}){
  if (!host) return;
  const img = heroImg(k); if (!img.complete || !img.naturalWidth) return;
  const {px} = artSize(), r = host.getBoundingClientRect();
  if (!px || !r.width) return;
  const smooth = pref("heroStyle") === "smooth", sc = smooth ? Math.min(3, devicePixelRatio || 1) : 1 / px;
  const w = Math.max(6, Math.round(r.width * sc)), h = Math.max(6, Math.round(r.height * sc)), key = [k, w, h, smooth, opts.weapon || "", opts.frame ? 1 : 0].join("|");
  if (host._key === key) return;
  host._key = key;
  let c = host.querySelector("canvas");
  if (!c) { c = document.createElement("canvas"); host.appendChild(c); }
  c.width = w; c.height = h; c.classList.toggle("sm", smooth);
  const x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  const P = HERO_POSE[k], [fx, fy, fw, fh] = opts.frame || [P.o[0], P.o[1], img.naturalWidth, img.naturalHeight];
  const s = Math.min(w / fw, h / fh), gx = (w - fw * s) / 2 - fx * s, gy = h - (fy + fh) * s; /* grid → canvas */
  if (opts.weapon && P.grip) drawWeapon(x, opts.weapon, gx + P.grip[0] * s, gy + P.grip[1] * s, s);
  x.drawImage(img, gx + P.o[0] * s, gy + P.o[1] * s, img.naturalWidth * s, img.naturalHeight * s);
}
