"use strict";
/* ================= pixel scene painter =================
   Every scene is drawn with canvas paths at ~150 art pixels wide, posterized with ordered
   (Bayer) dithering, then scaled up without smoothing: pixel art made entirely by code. */
const ART_W = 150;
const PHASES = [
  {key:"dawn", name:"Рассвет", sky:["#40557a","#b98a7a","#f0c08a"], light:[1,.88,.78], amb:.9, sun:[.16,.62], sunC:"#ffd8a0", haze:"#cfa088"},
  {key:"day", name:"День", sky:["#2e6274","#7ea7aa","#d6d6b4"], light:[1,1,.95], amb:1, sun:[.8,.18], sunC:"#fff4d6", haze:"#b4c6bd"},
  {key:"dusk", name:"Закат", sky:["#2b2d52","#8e4c58","#e8935a"], light:[1,.74,.6], amb:.8, sun:[.86,.64], sunC:"#ffae68", haze:"#b8765e"},
  {key:"night", name:"Ночь", sky:["#0a0d1b","#141c34","#28324e"], light:[.42,.5,.72], amb:.62, moon:[.74,.2], sunC:"#dfe2f2", haze:"#232b45"},
];
const phase = () => PHASES[state.time || 0];
/* each phase is six game hours, one per step on the road: dawn 05:00, day 11:00, dusk 17:00, night 23:00 */
const HSTART = [5, 11, 17, 23];
const gameHour = () => (HSTART[state.time || 0] + Math.min(5, state.clock || 0)) % 24;
const hhmm = h => String(h).padStart(2, "0") + ":00";
const restLeft = () => Math.max(0, (state.restUntil || 0) - Date.now());
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const CLOUDY = {overcast:.55, rain:.72, storm:.85, fog:.6, snow:.5, blizzard:.82};

function makePainter(ctx, W, H, seed){
  const L = loc(), under = !!L.under, P = phase(), w = state.weather;
  const cloud = under ? 0 : (CLOUDY[w] || 0), night = !under && P.key === "night";
  const light = under ? [.62, .64, .72] : P.light, amb = under ? 1 : P.amb * (1 - cloud * .28);
  const greyT = w === "snow" || w === "blizzard" ? [200, 205, 215] : w === "storm" ? [52, 58, 70] : w === "fog" ? hx(P.haze) : [118, 128, 130];
  const greyN = night ? mixc(greyT, [20, 24, 36], .75) : greyT;
  const hazeC = under ? [20, 22, 28] : mixc(hx(P.haze), greyN, cloud * .7);
  const hazeK = w === "fog" ? .9 : w === "blizzard" ? .95 : (w === "rain" || w === "storm") ? .7 : .55;
  let sky = P.sky.map(h => mixc(hx(h), greyN, cloud));
  if (w === "bloodmoon") sky = sky.map(c => mixc(c, [120, 22, 26], .38));
  if (winter() && !under && L.key !== "tundra") sky = sky.map(c => mixc(c, night ? [40, 48, 70] : [196, 204, 220], .2));
  return {ctx, W, H, P, w, cloud, night, under, sky, r:rng(seed), anchors:{smoke:[], candles:[], crystals:[], fire:null},
    /* base colour lit by time of day, pushed toward the haze with depth (0 = near, 1 = horizon) */
    c(h, depth = 0, k = 1){
      const b = hx(h), c = [b[0] * light[0] * amb * k, b[1] * light[1] * amb * k, b[2] * light[2] * amb * k];
      return rgb(mixc(c, hazeC, Math.min(1, depth * hazeK)));
    }};
}
const pk = (S, a) => a[Math.floor(S.r() * a.length)];

function pSky(S, hor){
  const {ctx, W, P} = S, g = ctx.createLinearGradient(0, 0, 0, hor);
  g.addColorStop(0, rgb(S.sky[0])); g.addColorStop(.55, rgb(S.sky[1])); g.addColorStop(1, rgb(S.sky[2]));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor + 1);
  if (S.night && S.cloud < .6) for (let i = 0; i < 45; i++) { ctx.fillStyle = `rgba(230,232,250,${.3 + S.r() * .6})`; ctx.fillRect(S.r() * W | 0, S.r() * hor * .8 | 0, 1, 1); }
  const pos = P.moon || P.sun;
  if (S.cloud < .8) {
    const blood = S.w === "bloodmoon", x = pos[0] * W, y = pos[1] * hor * 1.12;
    const col = blood ? [215, 64, 52] : hx(P.sunC), R = P.moon ? (blood ? 7 : 4.5) : 5.5;
    const gl = ctx.createRadialGradient(x, y, 0, x, y, R * 6);
    gl.addColorStop(0, rgb(col, .5 * (1 - S.cloud))); gl.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = gl; ctx.fillRect(x - R * 6, y - R * 6, R * 12, R * 12);
    ctx.fillStyle = rgb(col, 1 - S.cloud * .7); ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
    if (P.moon) { ctx.fillStyle = rgb(mixc(col, [0, 0, 0], .22)); ctx.fillRect(x - 2 | 0, y - 1 | 0, 2, 2); ctx.fillRect(x + 1 | 0, y + 2 | 0, 1, 1); }
  }
}
function pClouds(S, hor){
  const {ctx, W, r, P} = S, n = Math.round(3 + S.cloud * 10), big = .75 + S.cloud * .8;
  const sunX = (P.moon || P.sun)[0] * W;
  const lit0 = S.night ? mixc(S.sky[1], [150, 160, 190], .35) : mixc(hx(P.sunC), S.sky[2], .2);
  const lit = mixc(lit0, S.w === "storm" ? [70, 76, 88] : [130, 136, 140], S.cloud * .55);
  const shade = mixc(S.sky[0], S.night ? [30, 34, 50] : [72, 80, 92], .35 + S.cloud * .25);
  for (let i = 0; i < n; i++) {
    const cx = r() * W * 1.2 - W * .1, cy = hor * (.1 + r() * .6), w = (14 + r() * 26) * big, puffs = [];
    for (let j = 0; j < 7; j++) puffs.push([cx + (r() - .5) * w, cy + (r() - .4) * w * .22, w * (.14 + r() * .18)]);
    const dir = cx < sunX ? 1 : -1;
    ctx.fillStyle = rgb(shade); for (const [x, y, rr] of puffs) { ctx.beginPath(); ctx.arc(x, y + rr * .3, rr, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = rgb(lit); for (const [x, y, rr] of puffs) { ctx.beginPath(); ctx.arc(x + dir * rr * .25, y - rr * .22, rr * .78, 0, 6.29); ctx.fill(); }
  }
}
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
function pTop(S, f, col){
  const {ctx, W} = S; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0);
  for (let x = 0; x <= W; x++) ctx.lineTo(x, f(x));
  ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
}
function pMountains(S, y0, amp, seed, rock, snow, depth){
  const f = ridgeF(S, y0, amp, seed, true), line = y0 - amp * .55;
  pFill(S, f, S.c(snow, depth));
  pFill(S, x => f(x) < line ? Math.max(f(x) + 3, line + Math.sin(x * .9) * 1.5) : f(x), S.c(rock, depth));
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
function pCastle(S, cx, base, s, depth, flags){
  const {ctx} = S, col = S.c("#5e544a", depth), dark = S.c("#3a332e", depth), lit = S.c("#857868", depth, 1.1);
  const late = S.P.key === "dusk" || S.P.key === "night";
  ctx.fillStyle = dark; ctx.fillRect(cx - 34 * s | 0, base - 10 * s | 0, 82 * s | 0, 10 * s + 2 | 0);
  for (const [dx, w, h] of [[-34,10,24],[-22,16,17],[-6,9,38],[4,8,50],[14,18,22],[30,9,30],[40,8,19]]) {
    const x = cx + dx * s, y = base - h * s, ww = w * s;
    ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, Math.ceil(ww), Math.ceil(h * s) + 1);
    ctx.fillStyle = lit; ctx.fillRect(x | 0, y | 0, Math.max(1, ww * .3 | 0), Math.ceil(h * s));
    ctx.fillStyle = col; for (let k = 0; k < ww - .5; k += 2) ctx.fillRect(x + k | 0, y - 1 | 0, 1, 1);
    if (late && h > 20) { ctx.fillStyle = "rgba(245,190,110,.95)"; ctx.fillRect(x + ww / 2 | 0, y + h * s * .35 | 0, 1, 1); }
    if (flags && h > 28 && !late) {
      ctx.fillStyle = S.c("#2a2622", depth); ctx.fillRect(x + ww / 2 | 0, y - 5 | 0, 1, 5);
      ctx.fillStyle = S.c(dx < 0 ? "#a03a30" : "#3a5a8a", depth); ctx.fillRect(x + ww / 2 + 1 | 0, y - 5 | 0, 3, 2);
    }
  }
}
function pTown(S, cx, base, s, depth){
  const {ctx, r} = S, late = S.P.key === "dusk" || S.P.key === "night";
  for (const [dx, w, h, church] of [[-40,12,9],[-27,10,12],[-15,13,10],[0,9,20,1],[10,12,11],[23,10,8],[33,13,10]]) {
    const x = cx + dx * s, ww = w * s, hh = h * s, y = base - hh;
    ctx.fillStyle = S.c(church ? "#6e665c" : "#86705a", depth); ctx.fillRect(x | 0, y | 0, Math.ceil(ww), Math.ceil(hh) + 1);
    ctx.fillStyle = S.c(church ? "#3f3a38" : "#7a3e2a", depth);
    ctx.beginPath(); ctx.moveTo(x - 1, y + .5); ctx.lineTo(x + ww / 2, y - (church ? 16 : 6) * s); ctx.lineTo(x + ww + 1, y + .5); ctx.fill();
    if (!church) { ctx.fillStyle = S.c("#4a3a2e", depth); ctx.fillRect(x + ww * .72 | 0, y - 5 * s | 0, 1, 4 * s | 0); S.anchors.smoke.push([x + ww * .72 + .5, y - 5 * s]); }
    ctx.fillStyle = late ? "rgba(250,200,110,.95)" : S.c("#2a2420", depth);
    ctx.fillRect(x + ww * .3 | 0, y + hh * .45 | 0, 1, 1); if (ww > 9) ctx.fillRect(x + ww * .65 | 0, y + hh * .45 | 0, 1, 1);
  }
  ctx.fillStyle = S.c("#4a3a2a", depth * .9);
  for (let x = cx - 46 * s; x < cx + 48 * s; x += 2) ctx.fillRect(x | 0, base - 3 * s + r() * 1.5 | 0, 1, 4 * s | 0);
}
function pPath(S, vx, vy, bw, col){
  const {ctx, W, H, r} = S, bx = W / 2;
  ctx.fillStyle = S.c(col); ctx.beginPath(); ctx.moveTo(vx - .5, vy);
  ctx.quadraticCurveTo(bx - bw * .12, (vy + H) / 2, bx - bw / 2, H); ctx.lineTo(bx + bw / 2, H);
  ctx.quadraticCurveTo(bx + bw * .2, (vy + H) / 2, vx + .5, vy); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const t = r(), y = vy + (H - vy) * t * t, wd = bw * t * t * .85;
    ctx.fillStyle = S.c(i % 2 ? "#4e4030" : "#9a8466", 0, .9);
    ctx.fillRect(bx + (vx - bx) * (1 - t * t) * .9 + (r() - .5) * wd | 0, y | 0, Math.max(1, t * 3 | 0), 1);
  }
}
function pWheat(S, top){
  const {ctx, W, H, r} = S, g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, S.c("#b8903a", .3)); g.addColorStop(1, S.c("#7a561c"));
  ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
  for (let i = 0; i < 1100; i++) {
    const t = r(), y = top + (H - top) * t, h = 1 + t * t * 10, x = r() * W;
    ctx.fillStyle = S.c(pk(S, ["#e8c068", "#c8983c", "#a87a2a", "#dcaa4a", "#f0d088"]), (1 - t) * .3, .85 + r() * .3);
    ctx.fillRect(x | 0, y - h | 0, 1, Math.max(1, h | 0));
  }
}
function pGrass(S, top, base, tip){
  const {ctx, W, H, r} = S; ctx.fillStyle = S.c(base, .1); ctx.fillRect(0, top, W, H - top);
  for (let i = 0; i < 600; i++) {
    const t = r(), y = top + (H - top) * t, h = 1 + t * 4;
    ctx.fillStyle = S.c(r() < .5 ? base : tip, (1 - t) * .2, .75 + r() * .45);
    ctx.fillRect(r() * W | 0, y - h | 0, 1, Math.max(1, h | 0));
  }
}
function pRays(S, x0, spread){
  if (S.cloud > .5 || S.night) return;
  const {ctx, H, r} = S; ctx.fillStyle = rgb(hx(S.P.sunC), .1);
  for (let i = 0; i < 4; i++) { const x = x0 + (r() - .5) * spread, w = 3 + r() * 5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w + H * .35, H); ctx.lineTo(x + H * .35, H); ctx.fill(); }
}

/* ---------- scenes ---------- */
function sceneTown(S){
  const {W, H, r} = S, hor = H * .5;
  pSky(S, hor); pClouds(S, hor);
  pFill(S, ridgeF(S, hor + 3, 6, 4), S.c("#5e7266", .85));
  const hill = ridgeF(S, H * .62, 4, 8);
  pFill(S, hill, S.c("#56683e", .45));
  pTown(S, W * .5, hill(W * .5) + 1, .9, .4);
  for (let i = 0; i < 5; i++) pRoundTree(S, r() * W * .22, H * .64 + r() * 3, 12 + r() * 8, "#5a6a2a", .35);
  for (let i = 0; i < 5; i++) pRoundTree(S, W * .8 + r() * W * .2, H * .64 + r() * 3, 12 + r() * 8, "#7a6a26", .35);
  pGrass(S, H * .7, "#4e5a2a", "#8a8a3a");
  pPath(S, W * .5, H * .64, W * .3, "#7a6448");
  const {ctx} = S; ctx.fillStyle = S.c("#4a3a2a");
  for (const x of [W * .18, W * .26, W * .74, W * .82]) { ctx.fillRect(x | 0, H * .78 | 0, 1, H * .14 | 0); }
  ctx.fillRect(W * .18 | 0, H * .81 | 0, W * .09 | 0, 1); ctx.fillRect(W * .74 | 0, H * .81 | 0, W * .09 | 0, 1);
}
function sceneFields(S){
  const {W, H, r} = S, hor = H * .5;
  pSky(S, hor); pClouds(S, hor);
  pFill(S, ridgeF(S, hor + 2, 6, 3), S.c("#5f7a6a", .85));
  const hill = ridgeF(S, hor + 11, 6, 5), cx = W * .56;
  pFill(S, x => hill(x) - Math.max(0, 15 - Math.abs(x - cx) * .32), S.c("#4f6a3a", .55));
  pCastle(S, cx, hill(cx) - 13, .4, .62, true);
  for (let i = 0; i < 7; i++) pRoundTree(S, W * .02 + r() * W * .22, H * .67 + r() * 4, 16 + r() * 10, "#b07a28", .28);
  for (let i = 0; i < 7; i++) pRoundTree(S, W * .76 + r() * W * .24, H * .67 + r() * 4, 16 + r() * 10, "#a8721f", .28);
  pFill(S, ridgeF(S, H * .67, 1.5, 9), S.c("#5a6a2e", .25));
  pWheat(S, H * .67);
  pPath(S, W * .53, H * .67, W * .32, "#7a6448");
}
function sceneForest(S){
  const {ctx, W, H, r} = S, hor = H * .6;
  pSky(S, hor); pClouds(S, hor);
  for (const [depth, n, tw, cy, col] of [[.8, 16, 1, .42, "#34442e"], [.5, 10, 2, .3, "#2a3a24"], [.2, 6, 4, .16, "#1e2a1a"]]) {
    pTop(S, ridgeF(S, H * cy, H * .08, 7 + n), S.c(col, depth));
    ctx.fillStyle = S.c("#2e261e", depth);
    for (let i = 0; i < n; i++) { const x = r() * W, w = tw + r() * tw; ctx.fillRect(x | 0, H * cy * .6 | 0, Math.max(1, w | 0), H); }
    pFill(S, ridgeF(S, hor + (1 - depth) * 10, 2, n), S.c("#3a3a22", depth));
  }
  pRays(S, W * .55, W * .4);
  pGrass(S, H * .78, "#3a4424", "#5e6a2e");
  pPath(S, W * .5, hor + 4, W * .3, "#5a4a36");
  for (let i = 0; i < 6; i++) { ctx.fillStyle = S.c("#3e5a2a", 0, .9 + r() * .3); const x = (r() < .5 ? r() * W * .3 : W * .7 + r() * W * .3), y = H * .85 + r() * H * .12; ctx.beginPath(); ctx.ellipse(x, y, 5 + r() * 4, 2 + r() * 2, 0, 0, 6.29); ctx.fill(); }
}
function sceneCave(S){
  const {ctx, W, H, r} = S;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, S.c("#2a2e36")); g.addColorStop(1, S.c("#3a3632"));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * .5, H * .5, 0, W * .5, H * .5, W * .35);
  glow.addColorStop(0, "rgba(80,150,160,.28)"); glow.addColorStop(1, "rgba(80,150,160,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0c0d10"; ctx.beginPath(); ctx.ellipse(W * .5, H * .52, W * .1, H * .14, 0, 0, 6.29); ctx.fill();
  for (const [k, col] of [[.0, "#33353a"], [.1, "#26272b"], [.22, "#1a1a1d"]]) {
    for (const side of [0, 1]) {
      ctx.fillStyle = S.c(col); ctx.beginPath();
      const edge = y => (side ? W - 1 : 0) + (side ? -1 : 1) * (W * (.3 - k) + Math.sin(y * .23 + k * 9) * 4 + r() * 3);
      ctx.moveTo(side ? W : 0, 0);
      for (let y = 0; y <= H; y += 3) ctx.lineTo(edge(y), y);
      ctx.lineTo(side ? W : 0, H); ctx.fill();
    }
  }
  ctx.fillStyle = S.c("#1c1c20");
  for (let i = 0; i < 12; i++) { const x = r() * W, h = 4 + r() * 12, w = 2 + r() * 3; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x, h); ctx.fill(); }
  pFill(S, ridgeF(S, H * .8, 2, 6), S.c("#2e2c2a"));
  ctx.fillStyle = "rgba(90,140,170,.35)"; ctx.beginPath(); ctx.ellipse(W * .62, H * .9, W * .14, 2.5, 0, 0, 6.29); ctx.fill();
  for (const [x, y] of [[W * .12, H * .72], [W * .86, H * .66], [W * .3, H * .86], [W * .78, H * .9]]) {
    ctx.fillStyle = "#6fd0d6"; for (let i = 0; i < 4; i++) { const h = 3 + r() * 6, dx = (i - 1.5) * 2; ctx.beginPath(); ctx.moveTo(x + dx - 1, y); ctx.lineTo(x + dx + r() * 2 - 1, y - h); ctx.lineTo(x + dx + 1.5, y); ctx.fill(); }
    S.anchors.crystals.push([x, y - 3]);
  }
}
function sceneCrypt(S){
  const {ctx, W, H, r} = S, floor = H * .7;
  ctx.fillStyle = S.c("#4a4440"); ctx.fillRect(0, 0, W, floor);
  ctx.fillStyle = S.c("#3a3532");
  for (let y = 2; y < floor; y += 4) { ctx.fillRect(0, y, W, 1); for (let x = (y / 4 % 2) * 4; x < W; x += 8) ctx.fillRect(x, y - 3, 1, 3); }
  const arch = (x, w, top) => { ctx.fillStyle = "#121012"; ctx.beginPath(); ctx.moveTo(x, floor); ctx.lineTo(x, top + w * .6); ctx.quadraticCurveTo(x, top + w * .1, x + w / 2, top); ctx.quadraticCurveTo(x + w, top + w * .1, x + w, top + w * .6); ctx.lineTo(x + w, floor); ctx.fill(); };
  arch(W * .1, W * .2, H * .2); arch(W * .4, W * .2, H * .12); arch(W * .7, W * .2, H * .2);
  ctx.fillStyle = S.c("#5a524c"); for (const x of [W * .06, W * .33, W * .63, W * .92]) ctx.fillRect(x | 0, 0, 4, floor);
  ctx.fillStyle = S.c("#2e2a28"); ctx.fillRect(0, floor, W, H - floor);
  ctx.strokeStyle = S.c("#403a36"); ctx.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 4, floor); ctx.lineTo(W / 2 + i * 26, H); ctx.stroke(); }
  for (let y = floor + 3, k = 3; y < H; y += k, k += 2) ctx.fillRect(0, y | 0, W, 1);
  ctx.fillStyle = S.c("#5e5650"); ctx.fillRect(W * .4 | 0, floor - 6 | 0, W * .2 | 0, 8); ctx.fillStyle = S.c("#706660"); ctx.fillRect(W * .39 | 0, floor - 8 | 0, W * .22 | 0, 3);
  for (const [x, y] of [[W * .2, floor - 1], [W * .5, H * .18 + 18], [W * .8, floor - 1], [W * .37, floor - 8], [W * .63, floor - 8]]) {
    ctx.fillStyle = "#d8ccb0"; ctx.fillRect(x | 0, y - 2 | 0, 1, 3); S.anchors.candles.push([x, y - 3]);
  }
}
function sceneTundra(S){
  const {ctx, W, H, r} = S, hor = H * .55;
  pSky(S, hor);
  if (S.night && S.cloud < .5) {
    for (let k = 0; k < 3; k++) for (let x = 0; x < W; x++) {
      const y = hor * (.22 + k * .1) + Math.sin(x * .05 + k * 2) * 5 + Math.sin(x * .13) * 2, a = .1 + .1 * Math.sin(x * .07 + k);
      const g = ctx.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, `rgba(110,240,170,${a})`); g.addColorStop(1, "rgba(110,240,170,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, 1, 12);
    }
  }
  pClouds(S, hor);
  pMountains(S, hor + 4, 26, 13, "#55607a", "#e2e6f0", .7);
  pMountains(S, hor + 8, 14, 17, "#4a5268", "#d6dbe8", .45);
  pFill(S, ridgeF(S, hor + 10, 1.5, 4), S.c("#cfd4e0", .35));
  ctx.fillStyle = rgb(mixc(S.sky[1], [120, 140, 160], .4)); ctx.beginPath(); ctx.ellipse(W * .3, H * .7, W * .22, 3, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 6; i++) pDeadTree(S, r() * W, H * (.66 + r() * .1), 6 + r() * 8, .3);
  const cx = W * .82, cy = H * .82; ctx.fillStyle = S.c("#5a5a62");
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + (r() - .5) * 2, cy - k * 3, 5 - k, 2, 0, 0, 6.29); ctx.fill(); }
  pFill(S, ridgeF(S, H * .84, 2, 11), S.c("#e8eaf2"));
  ctx.fillStyle = S.c("#a8b0c4");
  for (let t = .05; t < 1; t += .07) { const y = H * .66 + (H * .34) * t * t, x = W * .5 + Math.sin(t * 7) * 6 * t; ctx.fillRect(x - t * 3 | 0, y | 0, 1, 1); ctx.fillRect(x + t * 3 | 0, y + 1 | 0, 1, 1); }
}
function sceneCastle(S){
  const {ctx, W, H, r} = S, hor = H * .48;
  pSky(S, hor); pClouds(S, hor);
  pFill(S, ridgeF(S, hor + 4, 8, 21), S.c("#58665e", .85));
  const cx = W * .44, hill = x => H * .6 - Math.max(0, 26 - Math.abs(x - cx) * .42) + Math.sin(x * .2) * 1.5;
  pFill(S, hill, S.c("#4a5e36", .4));
  pCastle(S, cx, hill(cx) - 2, .82, .32, true);
  for (let i = 0; i < 6; i++) pRoundTree(S, r() * W * .2, H * .7 + r() * 6, 14 + r() * 10, "#3e5a2a", .2);
  ctx.fillStyle = S.c("#5a564e");
  for (let x = W * .66; x < W; x += 3 + r() * 3) { const h = 10 + r() * 28, w = 3 + r() * 3; ctx.fillRect(x | 0, H * .82 - h | 0, w | 0, h | 0); ctx.fillStyle = S.c("#7a746a"); ctx.fillRect(x | 0, H * .82 - h | 0, 1, h | 0); ctx.fillStyle = S.c("#5a564e"); }
  pGrass(S, H * .78, "#3e4a26", "#6a7a34");
  const vx = cx, vy = H * .62;
  ctx.fillStyle = S.c("#6a645a"); ctx.beginPath(); ctx.moveTo(vx - 1, vy); ctx.lineTo(W * .32, H); ctx.lineTo(W * .7, H); ctx.lineTo(vx + 1, vy); ctx.fill();
  ctx.fillStyle = S.c("#4a463e");
  for (let y = vy + 2, k = 1; y < H; y += k, k += .6) { const t = (y - vy) / (H - vy), x0 = vx + (W * .32 - vx) * t, x1 = vx + (W * .7 - vx) * t; ctx.fillRect(x0 | 0, y | 0, x1 - x0 | 0, 1); for (let x = x0 + (k * 3 % 4); x < x1; x += 3 + t * 6) ctx.fillRect(x | 0, y - k | 0, 1, k | 0); }
}
function sceneCamp(S){
  const {ctx, W, H, r} = S, L = loc(), snow = L.key === "tundra", hor = H * .5;
  if (S.under) { ctx.fillStyle = S.c("#26272b"); ctx.fillRect(0, 0, W, H); ctx.fillStyle = S.c("#1c1c20"); for (let i = 0; i < 10; i++) { const x = r() * W, h = 4 + r() * 10; ctx.beginPath(); ctx.moveTo(x - 3, 0); ctx.lineTo(x + 3, 0); ctx.lineTo(x, h); ctx.fill(); } }
  else {
    pSky(S, hor); pClouds(S, hor);
    for (let i = 0; i < 16; i++) { const x = r() * W; snow ? pPine(S, x, hor + 14 + r() * 6, 14 + r() * 14, "#1e2a24", .3, true) : pPine(S, x, hor + 14 + r() * 6, 16 + r() * 16, "#1e2a1e", .3); }
  }
  const ground = snow ? "#cfd4e0" : S.under ? "#3a3632" : "#3e4426";
  pFill(S, ridgeF(S, H * .62, 2, 5), S.c(ground));
  if (!S.under && !snow) pGrass(S, H * .7, "#3e4426", "#5a6430");
  ctx.fillStyle = S.c("#8a7a58", 0, .9); ctx.beginPath(); ctx.moveTo(W * .66, H * .74); ctx.lineTo(W * .8, H * .5); ctx.lineTo(W * .96, H * .74); ctx.fill();
  ctx.fillStyle = S.c("#1a1612"); ctx.beginPath(); ctx.moveTo(W * .78, H * .74); ctx.lineTo(W * .8, H * .58); ctx.lineTo(W * .83, H * .74); ctx.fill();
  const fx = W * .56, fy = H * .86;
  ctx.fillStyle = S.c("#5a5048"); for (let a = 0; a < 6.28; a += .8) ctx.fillRect(fx + Math.cos(a) * 6 | 0, fy + Math.sin(a) * 2 | 0, 2, 1);
  ctx.fillStyle = S.c("#4a3424"); ctx.fillRect(fx - 5 | 0, fy - 1 | 0, 10, 2);
  S.anchors.fire = [fx, fy - 1];
}
const SCENE_FN = {town:sceneTown, fields:sceneFields, forest:sceneForest, cave:sceneCave, crypt:sceneCrypt, tundra:sceneTundra, castle:sceneCastle};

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
  const AW = sideOn() ? SIDE_W : ART_W;
  return {W:AW, H:Math.max(40, Math.round(AW * h / w)), px:w / AW};
}
let bgKey = "";
function paintBg(){
  const {W, H} = artSize(); if (!W) return;
  const L = loc(), side = sideOn(), scene = side ? (state.inn && L.town ? "sideinn" : atFire() ? "sidecamp" : "side") : state.mode === "camp" ? "camp" : L.key;
  const spot = state.place ? state.place.id : 0, key = [scene, L.key, L.main ? "m" : spot, state.time, state.weather, season().key, state.stats.days || 0, W, H].join("|");
  if (key === bgKey) return;
  const c = $("#bg"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const S = makePainter(ctx, W, H, 17 + (L.main ? 0 : spot * 37 + L.key.length * 101) + (scene === "camp" ? 7 : 0));
  if (side) sideBuild(S); else (scene === "camp" ? sceneCamp : SCENE_FN[L.key])(S);
  try { dither(ctx, W, H, 22); } catch {}
  WXFX.anchors = S.anchors;
  if (bgKey) anim(c, "fade");
  bgKey = key; SKY.dirty = true;
}
