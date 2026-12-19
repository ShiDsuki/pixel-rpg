"use strict";
/* ================= pixel weather & ambient layer (same art resolution as the scene) ================= */
const WXFX = {sig:null, parts:[], bolts:[], flash:0, W:0, H:0, t:0, nextStrike:0, anchors:{smoke:[], candles:[], crystals:[], fire:null}, embers:[], puffs:[], lastEmber:0, lastPuff:0};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function wxSeed(){
  const W = WXFX.W, H = WXFX.H, R = Math.random, P = [], w = state.weather, ph = phase().key, L = loc();
  const add = (n, f) => { for (let i = 0; i < n; i++) P.push(f()); };
  if (state.inn && L.town) { add(12, () => ({k:"dust", x:R() * W, y:R() * H, v:1 + R() * 2, ph:R() * 6.3})); WXFX.parts = P; return; }
  if (w === "rain" || w === "storm") add(w === "storm" ? 110 : 70, () => ({k:"rain", x:R() * W * 1.3, y:R() * H, v:150 + R() * 80}));
  if (w === "snow" || w === "frost") add(w === "frost" ? 16 : 55, () => ({k:"snow", x:R() * W, y:R() * H, v:5 + R() * 8, ph:R() * 6.3, big:R() < .2}));
  if (w === "blizzard") add(140, () => ({k:"bliz", x:R() * W, y:R() * H, v:70 + R() * 60, ph:R() * 6.3}));
  if (w === "fog") add(6, () => ({k:"fog", x:R() * W, y:H * (.4 + R() * .55), v:2 + R() * 3, r:26 + R() * 26, a:.14 + R() * .08}));
  if (w === "wisps") add(8, () => ({k:"wisp", x:R() * W, y:H * (.2 + R() * .65), ph:R() * 6.3, sp:.4 + R() * .6}));
  if (w === "still" || w === "gravecold") add(w === "still" ? 16 : 30, () => ({k:"dust", x:R() * W, y:R() * H, v:1.5 + R() * 3, ph:R() * 6.3, cold:w === "gravecold"}));
  if (w === "bloodmoon") add(30, () => ({k:"ash", x:R() * W, y:R() * H, v:4 + R() * 6, ph:R() * 6.3}));
  if ((w === "clear" || w === "overcast") && !L.under && !L.town && (ph === "night" || ph === "dusk") && L.key !== "tundra" && !winter()) add(10, () => ({k:"fly", x:R() * W, y:H * (.5 + R() * .45), ph:R() * 6.3, sp:.3 + R() * .5}));
  if ((w === "clear" || w === "overcast") && !L.under && !sideOn() && (ph === "day" || ph === "dawn")) add(3, () => ({k:"bird", x:R() * W, y:H * (.1 + R() * .25), v:8 + R() * 6, ph:R() * 6.3}));
  WXFX.parts = P;
}
function strike(xFrac, yFrac){
  const W = WXFX.W, H = WXFX.H; if (!W) return;
  const pts = [], tx = W * xFrac, ty = H * (yFrac || .85);
  let x = tx + (Math.random() - .5) * W * .1, y = -2;
  pts.push([x, y]);
  while (y < ty) { y += 3 + Math.random() * 5; x += (tx - x) * .2 + (Math.random() - .5) * 6; pts.push([x, Math.min(y, ty)]); }
  WXFX.bolts.push({pts, life:.3});
  WXFX.flash = .6;
}
function wxFrame(now){
  requestAnimationFrame(wxFrame);
  const dt = Math.min(.05, (now - (WXFX.t || now)) / 1000); WXFX.t = now;
  if (document.hidden || state.view === "sheet") return;
  const c = $("#wx"), {W, H} = artSize(); if (!c || !W) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; WXFX.W = W; WXFX.H = H; WXFX.sig = null; }
  const sig = [state.weather, state.time, state.loc, state.place ? state.place.id : 0, sideOn(), !!state.inn].join("|");
  if (WXFX.sig !== sig) { wxSeed(); WXFX.sig = sig; }
  const ctx = c.getContext("2d"), T = now / 1000, k = reduceMotion ? 0 : dt, R = Math.random;
  const px = (x, y, col, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, w, h); };
  ctx.clearRect(0, 0, W, H);
  const night = phase().key === "night";
  for (const p of WXFX.parts) {
    if (p.k === "rain") {
      const sl = state.weather === "storm" ? .45 : .25;
      p.y += p.v * k; p.x -= p.v * sl * k;
      if (p.y > H) { p.y = -3; p.x = R() * W * 1.3; }
      const col = night ? "rgba(150,165,210,.5)" : "rgba(200,212,235,.55)";
      px(p.x, p.y, col); px(p.x + sl * 2, p.y - 1, col); px(p.x + sl * 4, p.y - 2, col);
    } else if (p.k === "snow") {
      p.y += p.v * k; p.x += Math.sin(T * .9 + p.ph) * 5 * k;
      if (p.y > H) { p.y = -2; p.x = R() * W; }
      px(p.x, p.y, "rgba(240,242,252,.9)", p.big ? 2 : 1, p.big ? 2 : 1);
    } else if (p.k === "bliz") {
      p.x -= p.v * k; p.y += (p.v * .25 + Math.sin(T * 3 + p.ph) * 14) * k;
      if (p.x < -3) { p.x = W + 3; p.y = R() * H; }
      if (p.y > H) p.y = 0;
      px(p.x, p.y, "rgba(244,246,255,.85)", 2, 1);
    } else if (p.k === "fog") {
      p.x += p.v * k; if (p.x - p.r > W) p.x = -p.r;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      const fc = night ? "120,125,150" : "200,196,186";
      g.addColorStop(0, `rgba(${fc},${p.a})`); g.addColorStop(1, `rgba(${fc},0)`);
      ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    } else if (p.k === "wisp" || p.k === "fly") {
      const x = p.x + Math.sin(T * p.sp + p.ph) * 10, y = p.y + Math.cos(T * p.sp * 1.3 + p.ph) * 5;
      const b = p.k === "fly" ? Math.max(0, Math.sin(T * 1.6 + p.ph * 3)) : .8 + Math.sin(T * 3 + p.ph) * .2;
      const col = p.k === "fly" ? "220,235,120" : "120,215,235";
      const g = ctx.createRadialGradient(x, y, 0, x, y, 4); g.addColorStop(0, `rgba(${col},${.5 * b})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - 4, y - 4, 8, 8); px(x, y, `rgba(${col},${b})`);
    } else if (p.k === "dust" || p.k === "ash") {
      p.y += (p.k === "dust" ? -p.v : p.v) * k; p.x += Math.sin(T * .8 + p.ph) * 3 * k;
      if (p.y < 0) { p.y = H; p.x = R() * W; } if (p.y > H) { p.y = 0; p.x = R() * W; }
      px(p.x, p.y, p.k === "ash" ? "rgba(120,40,36,.8)" : p.cold ? "rgba(180,215,240,.6)" : "rgba(210,195,170,.4)");
    } else if (p.k === "bird") {
      p.x += p.v * k; if (p.x > W + 4) { p.x = -4; p.y = H * (.1 + R() * .25); }
      const up = Math.sin(T * 8 + p.ph) > 0 ? 1 : 0, col = "rgba(30,30,34,.85)";
      px(p.x - 1, p.y - up, col); px(p.x, p.y, col); px(p.x + 1, p.y - up, col);
    }
  }
  /* ambient light sources from the painted scene */
  const A = WXFX.anchors, fl = .85 + Math.sin(T * 11) * .08 + Math.sin(T * 17) * .07;
  const glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  const inn = !!state.inn && loc().town;
  if ((atFire() || inn) && A.fire) {
    const [fx, fy] = A.fire, low = inn && state.sleeping ? .5 : 1;
    ctx.globalCompositeOperation = "lighter"; glow(fx, fy - 3, (inn ? 40 : 34) * fl * low, "255,140,60", inn ? .26 : .32); ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 16; i++) {
      const h = R() * (inn ? 9 : 8) * fl * low, x = fx + (R() - .5) * ((inn ? 10 : 6) - h * .5);
      px(x, fy - h, h < 2.5 ? "#fff0b0" : h < 5 ? "#ffb040" : "#e05a28");
    }
    if (!inn && now - WXFX.lastEmber > 120 && !reduceMotion) { WXFX.embers.push({x:fx + (R() - .5) * 4, y:fy - 4, v:8 + R() * 8, life:1.4}); WXFX.lastEmber = now; }
  }
  WXFX.embers = WXFX.embers.filter(e => (e.life -= dt) > 0 && atFire());
  for (const e of WXFX.embers) { e.y -= e.v * dt; e.x += Math.sin(T * 4 + e.v) * 6 * dt; px(e.x, e.y, `rgba(255,170,70,${Math.min(1, e.life)})`); }
  if (A.smoke.length && !reduceMotion && now - WXFX.lastPuff > 350) {
    const [sx, sy] = A.smoke[Math.floor(R() * Math.min(4, A.smoke.length))];
    WXFX.puffs.push({x:sx, y:sy, life:3}); WXFX.lastPuff = now;
  }
  WXFX.puffs = WXFX.puffs.filter(p => (p.life -= dt) > 0 && A.smoke.length);
  for (const p of WXFX.puffs) { p.y -= 3 * dt; p.x += 2.5 * dt; const s = p.life > 2 ? 1 : 2; px(p.x, p.y, `rgba(170,165,160,${p.life / 6})`, s, s); }
  for (const [x, y] of A.candles) { glow(x, y, 7 * fl, "255,190,90", .4); px(x, y, "#ffd890"); }
  for (const [x, y] of A.crystals) glow(x, y, 9 + Math.sin(T * 2 + x) * 2, "110,220,225", .35);
  if (inn && state.sleeping) { ctx.fillStyle = "rgba(6,5,10,.62)"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) { const t = (T * .4 + i / 3) % 1, zx = W * .62 + t * 10 + Math.sin(T * 2 + i) * 2, zy = H * .32 - t * 16, a = Math.sin(t * Math.PI);
      ctx.fillStyle = `rgba(216,204,180,${a})`; ctx.fillRect(zx | 0, zy | 0, 3, 1); ctx.fillRect(zx + 1 | 0, zy + 1 | 0, 1, 1); ctx.fillRect(zx | 0, zy + 2 | 0, 3, 1); } }
  if (state.weather === "storm" && !reduceMotion && !loc().under && !inn && now > WXFX.nextStrike) {
    if (WXFX.nextStrike) { strike(.15 + R() * .7, .45 + R() * .2); snd("thunder"); }
    WXFX.nextStrike = now + 5000 + R() * 7000;
  }
  for (const b of WXFX.bolts) {
    b.life -= dt;
    const a = Math.max(0, b.life / .3);
    ctx.strokeStyle = `rgba(170,190,255,${a * .4})`; ctx.lineWidth = 3; ctx.beginPath();
    b.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    for (let i = 1; i < b.pts.length; i++) {
      const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let j = 0; j <= n; j++) px(x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n, `rgba(250,250,255,${a})`);
    }
  }
  WXFX.bolts = WXFX.bolts.filter(b => b.life > 0);
  if (WXFX.flash > 0) { ctx.fillStyle = `rgba(230,235,255,${WXFX.flash * .45})`; ctx.fillRect(0, 0, W, H); WXFX.flash = Math.max(0, WXFX.flash - dt * 2.4); }
}
