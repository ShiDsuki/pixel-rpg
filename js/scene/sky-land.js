"use strict";
/* ================= layered pixel skies (Craftpix "free sky backgrounds"), picked by hour, weather and season =================
   each set: back-to-front layers 576×324; [uri, static] — static layers (a sun, a moon) do not drift */
const SKY_SETS = {"dawn":[["assets/sky/dawn_1.png",0],["assets/sky/dawn_2.png",1],["assets/sky/dawn_3.png",0],["assets/sky/dawn_4.png",0],["assets/sky/dawn_5.png",0]],"day":[["assets/sky/day_1.png",0],["assets/sky/day_2.png",0],["assets/sky/day_3.png",0],["assets/sky/day_4.png",0]],"dayc":[["assets/sky/dayc_1.png",0],["assets/sky/dayc_2.png",0],["assets/sky/dayc_3.png",0],["assets/sky/dayc_4.png",0]],"dusk":[["assets/sky/dusk_1.png",0],["assets/sky/dusk_2.png",0],["assets/sky/dusk_3.png",0],["assets/sky/dusk_4.png",0],["assets/sky/dusk_5.png",0]],"duskc":[["assets/sky/duskc_1.png",0],["assets/sky/duskc_2.png",1],["assets/sky/duskc_3.png",0],["assets/sky/duskc_4.png",0],["assets/sky/duskc_5.png",0],["assets/sky/duskc_6.png",0]],"night":[["assets/sky/night_1.png",0],["assets/sky/night_2.png",1],["assets/sky/night_3.png",0],["assets/sky/night_4.png",0]],"nightc":[["assets/sky/nightc_1.png",0],["assets/sky/nightc_2.png",1],["assets/sky/nightc_3.png",0],["assets/sky/nightc_4.png",0]],"storm":[["assets/sky/storm_1.png",0],["assets/sky/storm_2.png",0],["assets/sky/storm_3.png",0]],"winterc":[["assets/sky/winterc_1.png",0],["assets/sky/winterc_2.png",0],["assets/sky/winterc_3.png",0],["assets/sky/winterc_4.png",0]]};
const SKY_IMG = {}, SKY = {key:null, off:[], acc:0};
function skyImgs(k){ return SKY_IMG[k] || (SKY_IMG[k] = SKY_SETS[k].map(([u, st]) => { const im = new Image(); im.src = u; return {im, st}; })); }
function skyKey(){
  const L = loc(), s = state;
  if (s.inn && L.town) return null;
  const ph = phase().key, w = s.weather, wet = /rain|storm|blizzard/.test(w), cloudy = /overcast|fog|snow|frost/.test(w);
  if (ph === "night") return wet || cloudy ? "nightc" : "night";
  if (wet) return "storm";
  if (ph === "dawn") return cloudy ? (winter() ? "winterc" : "dayc") : "dawn";
  if (ph === "dusk") return cloudy ? "duskc" : "dusk";
  return /snow|frost/.test(w) || (cloudy && winter()) ? "winterc" : cloudy ? "dayc" : "day";
}
function skyTint(){
  const w = state.weather, ph = phase().key, t = [];
  if (w === "fog") t.push("rgba(168,174,178,.45)");
  if (w === "blizzard") t.push("rgba(210,216,228,.4)");
  if (w === "storm") t.push("rgba(14,18,28,.38)");
  if (winter() && ph !== "night") t.push("rgba(214,222,236,.14)");
  if (ph === "night") t.push("rgba(6,8,20,.18)");
  return t;
}
function skyFrame(dt, walkV, W, H){
  const c = $("#sky"), key = SIDE.skyOn && sideOn() ? skyKey() : null;
  c.classList.toggle("on", !!key);
  if (!key) return;
  SKY.acc += dt; if (SKY.key === key && SKY.acc < 1 / 30 && c.width && !SKY.dirty) return;
  SKY.dirty = false;
  const step = SKY.acc; SKY.acc = 0;
  const imgs = skyImgs(key); if (imgs.some(o => !o.im.complete)) return;
  const CW = 576, CH = Math.round(CW * H / W);
  if (c.width !== CW || c.height !== CH) { c.width = CW; c.height = CH; }
  if (SKY.key !== key) { SKY.key = key; SKY.off = imgs.map(() => Math.random() * 1152); }
  const x = c.getContext("2d"), y0 = Math.round(SIDE.gy / H * CH) + 6 - 324;
  x.imageSmoothingEnabled = false;
  if (y0 > 0) x.drawImage(imgs[0].im, 0, 0, 576, 1, 0, 0, CW, y0 + 1);
  x.drawImage(imgs[0].im, 0, 323, 576, 1, 0, y0 + 323, CW, Math.max(1, CH - y0 - 323));
  imgs.forEach((o, i) => {
    if (i === 0 || o.st) { x.drawImage(o.im, 0, y0); return; }
    SKY.off[i] = (SKY.off[i] + (1.4 * i + walkV * 9 * i) * step) % 1152;
    /* tiles alternate mirrored, so any layer wraps without a seam */
    for (let tx = -SKY.off[i], j = 0; tx < CW; tx += 576, j++) {
      if (j % 2) { x.save(); x.translate(Math.round(tx) + 576, y0); x.scale(-1, 1); x.drawImage(o.im, 0, 0); x.restore(); }
      else x.drawImage(o.im, Math.round(tx), y0);
    }
  });
  const land = landFor();
  if (land && SIDE.S) {
    /* trees, mountains and clouds drawn up to the picture's edge must reach the top of a tall scene: such a landscape is enlarged */
    const gy = Math.round(SIDE.gy / H * CH), k = LAND_TALL.has(land.layers[0][0].slice(12, 14)) ? Math.max(1, gy / land.g) : 1, tw = Math.round(576 * k), ly = gy - Math.round(land.g * k), lit = rgb(mixc(SIDE.S.c("#ffffff").match(/\d+/g).map(Number), [255, 255, 255], .2));
    SKY.land = SKY.land || {};
    land.layers.forEach(([u, par], i) => {
      const img = landLayer(u, lit, tw); if (!img) return;
      const id = SKY.key + "|" + i, o = SKY.land[id] = ((SKY.land[id] ?? Math.random() * 1152) + PACE.land * CW / W * par * walkV * step) % 1152;
      for (let tx = -o * k, j = 0; tx < CW; tx += tw, j++) {
        if (j % 2) { x.save(); x.translate(Math.round(tx) + tw, ly); x.scale(-1, 1); x.drawImage(img, 0, 0); x.restore(); }
        else x.drawImage(img, Math.round(tx), ly);
      }
    });
    /* under the road: solid ground, so nothing of the sky shows while the scene fades in */
    const gyC = Math.round(SIDE.gy / H * CH); x.fillStyle = SIDE.S.c(land.snow ? "#e8eaf2" : land.grd[0]); x.fillRect(0, gyC, CW, CH - gyC);
  }
  for (const t of skyTint()) { x.fillStyle = t; x.fillRect(0, 0, CW, CH); }
}
/* a landscape layer lit by the hour: multiplied by the scene light, cached per colour */
const LAND_IMG = {}, LAND_LIT = {}, LAND_TALL = new Set(["N2", "P4", "WF", "WB", "S6", "A3"]);
function landLayer(u, lit, w = 576){
  let im = LAND_IMG[u]; if (!im) { im = LAND_IMG[u] = new Image(); im.src = u; }
  if (!im.complete || !im.naturalWidth) return null;
  const k = u.length + "|" + u.slice(-40) + lit + w; if (LAND_LIT[k]) return LAND_LIT[k];
  if (Object.keys(LAND_LIT).length > 40) for (const q in LAND_LIT) delete LAND_LIT[q];
  const c = document.createElement("canvas"); c.width = w; c.height = Math.round(im.naturalHeight * w / im.naturalWidth);
  const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
  x.globalCompositeOperation = "multiply"; x.fillStyle = lit; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0, c.width, c.height);
  return LAND_LIT[k] = c;
}
function sideFrame(now){
  requestAnimationFrame(sideFrame);
  const c = $("#side"); if (!c) return;
  const on = sideOn() && !!SIDE.layers && bgKey.startsWith("side");
  c.classList.toggle("on", on); const fc = $("#front"); fc.classList.toggle("on", on);
  const dt = Math.min(.05, (now - (SIDE.t || now)) / 1000); SIDE.t = now;
  if (!on || document.hidden || state.view === "sheet") return;
  const {W, H} = artSize(); if (!W) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (fc.width !== W || fc.height !== H) { fc.width = W; fc.height = H; }
  const x = c.getContext("2d"), front = fc.getContext("2d"), k = reduceMotion ? 0 : dt, walking = now < WALK.until, R = Math.random;
  SIDE.v += ((walking ? 1 : 0) - SIDE.v) * Math.min(1, dt * 5);
  skyFrame(k, SIDE.v, W, H);
  x.clearRect(0, 0, W, H);
  /* the ground, the street and the tower behind it */
  SIDE.gone += SIDE.v * k;
  const roll = (img, y, sp, w = img.width) => { const o = Math.round(SIDE.gone * sp) % w; for (let X = -o; X < W; X += w) x.drawImage(img, X, y); };
  if (SIDE.ground) for (const g of SIDE.ground) roll(g.img, g.y, g.sp);
  if (SIDE.street) {
    const T = SIDE.street, at = list => list.flatMap(([ax, ay]) => { let X = (ax - 6 - Math.round(SIDE.gone * PACE.street)) % T.w; if (X < -8) X += T.w; return X < W ? [[X, ay]] : []; });
    let tx = (Math.round(W * .66) - 6 - Math.round(SIDE.gone * PACE.tower)) % (W * 2); if (tx < -13) tx += W * 2; x.drawImage(T.tower, tx, 0);
    const o = (6 + Math.round(SIDE.gone * PACE.street)) % T.w; for (let X = -o; X < W; X += T.w) x.drawImage(T.img, 0, 0, T.w, H, X, 0, T.w, H);
    WXFX.anchors.smoke = at(T.smoke); WXFX.anchors.candles = at(T.candles);
  }
  for (const cl of SIDE.clouds) {
    cl.x -= (cl.v + SIDE.v * 1.5) * k;
    if (cl.x < -cl.img.width) { cl.x = W + R() * 20; cl.y = 4 + R() * SIDE.hor * .55; }
    x.drawImage(cl.img, Math.round(cl.x), Math.round(cl.y));
  }
  if (SIDE.birdsOk && now > SIDE.nextBird) {
    if (SIDE.nextBird) { const y = 6 + R() * SIDE.hor * .5, n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) SIDE.birds.push({x:W + 3 + i * 5, y:y + (i % 2) * 3, v:11 + R() * 4, ph:R() * 6}); }
    SIDE.nextBird = now + 7000 + R() * 14000;
  }
  x.fillStyle = phase().key === "night" ? "#0c0e18" : "#2a2228";
  SIDE.birds = SIDE.birds.filter(b => {
    b.x -= (b.v + SIDE.v * 2) * k; const X = Math.round(b.x), Y = Math.round(b.y + Math.sin(now / 600 + b.ph)), up = Math.sin(now / 110 + b.ph) > 0;
    x.fillRect(X, Y, 1, 1); x.fillRect(X - 1, Y - (up ? 1 : 0), 1, 1); x.fillRect(X + 1, Y - (up ? 1 : 0), 1, 1);
    return b.x > -4;
  });
  const drawLayer = (L, to = x) => {
    if (!L.imgs.length) return;
    for (const it of L.items) it.x -= L.sp * SIDE.v * k;
    while (L.items.length && L.items[0].x + L.items[0].img.width < -2) L.items.shift();
    let last = L.items[L.items.length - 1];
    while (!last || last.x + last.img.width < W + 30) {
      const img = L.imgs[SIDE.rng() * L.imgs.length | 0], nx = last ? last.x + last.img.width + L.gap[0] + SIDE.rng() * (L.gap[1] - L.gap[0]) : W;
      last = {img, x:nx}; L.items.push(last);
    }
    for (const it of L.items) if (it.x < W) to.drawImage(it.img, Math.round(it.x), L.base - it.img.height);
  };
  const mode = state.mode, camp = atFire() && SIDE.camp;
  if (!camp) { drawLayer(SIDE.layers[0]); drawLayer(SIDE.layers[1]); }
  if (SIDE.inn && SIDE.lights) SIDE.lights.forEach(([lx, ly, col], i) => {
    const on = reduceMotion || ((now / 520 + i * 1.7) % 3) < 2; if (!on) { x.fillStyle = "#1a1210"; x.fillRect(lx, ly, 1, 1); return; }
    x.fillStyle = col; x.fillRect(lx, ly, 1, 1); x.globalAlpha = .35; x.fillRect(lx - 1, ly, 3, 1); x.fillRect(lx, ly - 1, 1, 3); x.globalAlpha = 1;
  });
  /* the wanderer: walk frames follow the footstep clock; combat poses follow heroCombatPose() */
  let anim = "idle", fi = Math.floor(now / 220), set = null, alpha = 1, guard = false;
  const hxp = Math.round(W * (camp ? SIDE.campX : SIDE.inn ? SIDE.innX : .3)) - 4, hyp = SIDE.gy - 16;
  if (camp) set = "nw";
  if (SIDE.inn && state.sleeping) alpha = 0;
  else if (mode === "combat" || mode === "dead" || (heroFlash.k === "attack" && now < heroFlash.until)) {
    const k = heroCombatPose(), left = heroFlash.until - now;
    if (mode === "dead") {
      const t = deathT0 ? now - deathT0 : 1e9;
      if (t < 300) { anim = "hit"; fi = Math.floor(t / 60); } else { anim = "death"; fi = Math.floor((t - 300) / 150); if (fi >= TC.death.n) alpha = 0; }
    } else if (k === "attack") { anim = "attack"; const el = HERO_ATK_MS - left; fi = isBow() ? (el < BOW_REL ? Math.floor(el / BOW_REL * 8) : 8 + Math.floor((el - BOW_REL) / 130)) : Math.floor((1 - left / HERO_ATK_MS) * 10); }
    else if (k === "hurt") { anim = "hit"; fi = Math.floor((1 - left / 300) * 5); }
    else guard = k === "defend";
  } else if (walkFrame() >= 0) { anim = "run"; fi = Math.floor(now / 120); }
  const strip = tcStrip(anim, true, set);
  const lx = hxp + 12, ly = hyp + 11, fl = alpha * SIDE.lamp * .8 * (.85 + Math.sin(now / 90) * .05 + R() * .08);
  if (fl > .01) { const g = x.createRadialGradient(lx, ly, 0, lx, ly, 12); g.addColorStop(0, `rgba(255,200,110,${fl})`); g.addColorStop(1, "rgba(255,200,110,0)"); x.fillStyle = g; x.fillRect(lx - 12, ly - 12, 24, 24); }
  if (guard) { x.fillStyle = "rgba(210,170,99,.3)"; x.fillRect(hxp + 13, hyp + 5, 7, 12); }
  if (strip && alpha > 0) { const n = strip.width / 24, f = Math.max(0, Math.min(n - 1, anim === "idle" || anim === "run" ? fi % n : fi)); x.drawImage(strip, f * 24, 0, 24, 24, hxp, hyp, 24, 24); }
  front.clearRect(0, 0, W, H); drawLayer(SIDE.layers[2], front); if (!camp) drawLayer(SIDE.layers[3], front);
}
