"use strict";
/* ================= pixel scene painter =================
   Every scene is drawn with canvas paths at ~150 art pixels wide, posterized with ordered
   (Bayer) dithering, then scaled up without smoothing: pixel art made entirely by code. */
const PHASES = [
  {key:"dawn", name:"Рассвет", sky:["#40557a","#b98a7a","#f0c08a"], light:[1,.88,.78], amb:.9, sun:[.16,.62], sunC:"#ffd8a0", haze:"#cfa088"},
  {key:"day", name:"День", sky:["#2e6274","#7ea7aa","#d6d6b4"], light:[1,1,.95], amb:1, sun:[.8,.18], sunC:"#fff4d6", haze:"#b4c6bd"},
  {key:"dusk", name:"Закат", sky:["#2b2d52","#8e4c58","#e8935a"], light:[1,.74,.6], amb:.8, sun:[.86,.64], sunC:"#ffae68", haze:"#b8765e"},
  {key:"night", name:"Ночь", sky:["#0a0d1b","#141c34","#28324e"], light:[.42,.5,.72], amb:.62, moon:[.74,.2], sunC:"#dfe2f2", haze:"#232b45"},
];
const phase = () => PHASES[state.time || 0];
const hhmm = h => String(h).padStart(2, "0") + ":00";
const restLeft = () => Math.max(0, (state.restUntil || 0) - clock());
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const CLOUDY = {overcast:.55, rain:.72, storm:.85, fog:.6, snow:.5, blizzard:.82};

function makePainter(ctx, W, H, seed){
  const L = loc(), P = phase(), w = wxKey();
  const cloud = CLOUDY[w] || 0, night = P.key === "night";
  const light = P.light, amb = P.amb * (1 - cloud * .28);
  const greyT = w === "snow" || w === "blizzard" ? [200, 205, 215] : w === "storm" ? [52, 58, 70] : w === "fog" ? hx(P.haze) : [118, 128, 130];
  const greyN = night ? mixc(greyT, [20, 24, 36], .75) : greyT;
  const hazeC = mixc(hx(P.haze), greyN, cloud * .7);
  const hazeK = w === "fog" ? .9 : w === "blizzard" ? .95 : (w === "rain" || w === "storm") ? .7 : .55;
  let sky = P.sky.map(h => mixc(hx(h), greyN, cloud));
  if (winter()) sky = sky.map(c => mixc(c, night ? [40, 48, 70] : [196, 204, 220], .2));
  return {ctx, W, H, P, w, cloud, night, sky, r:rng(seed), anchors:{smoke:[], candles:[], fire:null},
    /* base colour lit by time of day, pushed toward the haze with depth (0 = near, 1 = horizon) */
    c(h, depth = 0, k = 1){
      const b = hx(h), c = [b[0] * light[0] * amb * k, b[1] * light[1] * amb * k, b[2] * light[2] * amb * k];
      return rgb(mixc(c, hazeC, Math.min(1, depth * hazeK)));
    }};
}
const pk = (S, a) => a[Math.floor(S.r() * a.length)];

function ridgeF(S, y0, amp, seed, sharp){
  const r = rng(seed), a = [r() * 6, r() * 6, r() * 6], W = S.W;
  return x => {
    const t = x / W * 6.283;
    const v = sharp ? 1 - Math.abs(Math.sin(t * 1.1 + a[0])) * .6 - Math.abs(Math.sin(t * 2.7 + a[1])) * .4
                    : .55 * Math.sin(t * 1.3 + a[0]) + .3 * Math.sin(t * 3.2 + a[1]) + .15 * Math.sin(t * 7.7 + a[2]);
    return y0 - amp * v;
  };
}
function pFill(S, f, col){
  const {ctx, W, H} = S; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x++) ctx.lineTo(x, f(x));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
}
function pRoundTree(S, x, base, h, leaf, depth){
  const {ctx, r} = S, cr = h * .32, cy = base - h * .62;
  ctx.fillStyle = S.c("#3a2a1c", depth); ctx.fillRect(x | 0, base - h * .45 | 0, Math.max(1, h * .07 | 0), h * .45 + 1 | 0);
  ctx.fillStyle = S.c(leaf, depth, .68);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (r() - .5) * cr * 1.4, cy + (r() - .3) * cr * .8, cr * (.6 + r() * .4), 0, 6.29); ctx.fill(); }
  ctx.fillStyle = S.c(leaf, depth, 1.12);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - cr * .25 + (r() - .5) * cr, cy - cr * .3 + (r() - .5) * cr * .4, cr * (.35 + r() * .25), 0, 6.29); ctx.fill(); }
}
function pPine(S, x, base, h, col, depth, snow){
  const {ctx} = S, w = h * .34;
  ctx.fillStyle = S.c("#2a2018", depth); ctx.fillRect(x | 0, base - 2, 1, 3);
  for (let k = 0; k < 3; k++) {
    const top = base - h + k * h * .22, bw = w * (.55 + k * .25), bot = top + h * .45;
    ctx.fillStyle = S.c(col, depth); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - bw, bot); ctx.lineTo(x + bw, bot); ctx.fill();
    if (snow) { ctx.fillStyle = S.c("#dfe4ee", depth); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - bw * .5, top + h * .2); ctx.lineTo(x + bw * .3, top + h * .17); ctx.fill(); }
  }
}
function pDeadTree(S, x, base, h, depth){
  const {ctx, r} = S; ctx.strokeStyle = S.c("#2a2219", depth); ctx.lineCap = "round";
  const br = (x0, y0, len, ang, w, d) => {
    if (d === 0 || len < 2) return;
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    for (let i = 0; i < 2; i++) br(x1, y1, len * (.6 + r() * .2), ang + (r() - .5) * 1.3, Math.max(1, w * .6), d - 1);
  };
  br(x, base, h * .4, -Math.PI / 2 + (r() - .5) * .2, Math.max(1, h * .07), 5);
}
function pGrass(S, top, base, tip){
  const {ctx, W, H, r} = S; ctx.fillStyle = S.c(base, .1); ctx.fillRect(0, top, W, H - top);
  for (let i = 0; i < 600; i++) {
    const t = r(), y = top + (H - top) * t, h = 1 + t * 4;
    ctx.fillStyle = S.c(r() < .5 ? base : tip, (1 - t) * .2, .75 + r() * .45);
    ctx.fillRect(r() * W | 0, Math.max(top, y - h | 0), 1, Math.max(1, h | 0)); /* nothing above the ground: this picture stands still, the ground does not */
  }
}


const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(ctx, W, H, step){
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * step;
    for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round((d[i + k] + t) / step) * step));
    d[i + 3] = d[i + 3] > 127 ? 255 : 0;
  }
  ctx.putImageData(img, 0, 0);
}
function artSize(){
  const a = $("#arena"), w = a.clientWidth - 8, h = a.clientHeight - 8;
  if (w <= 0 || h <= 0) return {W:0, H:0, px:0};
  const AW = SIDE_W;
  return {W:AW, H:Math.max(40, Math.round(AW * h / w)), px:w / AW};
}
let bgKey = "";
function paintBg(){
  const {W, H} = artSize(); if (!W) return;
  const L = loc(), scene = state.inn && L.town ? "sideinn" : atFire() ? "sidecamp" : "side";
  const spot = state.place ? state.place.id : 0, key = [scene, L.key, L.stub, wxKey(), L.main ? "m" : spot, state.time, state.weather, season().key, state.stats.days || 0, W, H].join("|");
  if (key === bgKey) return;
  const c = $("#bg"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const S = makePainter(ctx, W, H, 17 + (L.main ? 0 : spot * 37 + L.key.length * 101));
  sideBuild(S);
  try { dither(ctx, W, H, 22); } catch {}
  if (scene === "side") sideGround(S);
  WXFX.anchors = S.anchors;
  if (bgKey) anim(c, "fade");
  bgKey = key; SKY.dirty = true;
}
