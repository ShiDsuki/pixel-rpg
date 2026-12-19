"use strict";
/* ================= sound: everything synthesised with Web Audio, no files ================= */
const SND = {ctx:null, lvl:{}, key:"", k:1};
/* the sound mixer: every ambient layer and effect group has its own volume (Settings → Sounds one by one) */
const MIX = [
  ["wind", "Ветер", "шум ветра на улице, за окном таверны в метель"],
  ["rain", "Дождь", "ливень на улице, приглушённый стук за окном"],
  ["drone", "Низкий гул", "фоновый тон под землёй и в локациях"],
  ["dread", "Тревога", "низкий диссонанс во время боя"],
  ["fire", "Гул огня", "ровный шум камина и костра"],
  ["crackle", "Треск огня", "щелчки поленьев"],
  ["chatter", "Голоса", "неразборчивый говор в таверне"],
  ["clink", "Звон кружек", "редкий звон в таверне"],
  ["drip", "Капли", "капель в пещерах и склепах"],
  ["music", "Музыка", "мелодии локаций"],
  ["sfx", "Эффекты", "удары, шаги, кнопки, страницы"],
];
const mix = k => { const v = state.mix && state.mix[k]; return v == null ? 1 : v; };
const sndOn = () => state.sound !== false;
const sndVol = () => (state.vol ?? .6) * .45; /* master trim: synth layers sum loud */
function sndInit(){
  if (SND.ctx || !sndOn()) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = SND.ctx = new AC(), sr = c.sampleRate;
  const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
  SND.master = c.createGain(); SND.master.gain.value = sndVol(); SND.master.connect(comp);
  SND.sfx = c.createGain(); SND.sfx.connect(SND.master);
  SND.amb = c.createGain(); SND.amb.gain.value = .35; SND.amb.connect(SND.master);
  const nb = c.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  SND.noise = nb;
  /* reverb: a dark hall made of decaying noise */
  const len = Math.round(sr * 2.8), ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; a[i] = lp * Math.pow(1 - i / len, 3); } }
  SND.verb = c.createConvolver(); SND.verb.buffer = ir; SND.verb.connect(SND.master);
  sndLayers();
  sndAmbient(true);
  setInterval(sndTick, 110);
}
function sndOut(node, wet = .3, bus){
  node.connect(bus || SND.sfx);
  if (wet) { const g = SND.ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(SND.verb); }
}
function sndEnv(g, t, a, peak, dur){
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
}
/* a single voice: oscillator with pitch slide, optional lowpass */
function tone({f, f2, type = "sine", dur = .3, vol = .1, a = .005, t = 0, wet = .3, lp}){
  const c = SND.ctx, T = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + dur);
  sndEnv(g, T, a, Math.max(.00011, vol * SND.k), dur);
  let n = o; if (lp) { const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); sndOut(g, wet); o.start(T); o.stop(T + dur + .05);
}
/* a burst of filtered noise: steps, whooshes, thuds, crackles */
function hiss({type = "lowpass", f = 800, f2, q = .8, dur = .2, vol = .2, a = .005, t = 0, wet = .25, bus}){
  const c = SND.ctx, T = c.currentTime + t, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  src.buffer = SND.noise; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, T); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, T + dur);
  sndEnv(g, T, a, Math.max(.00011, vol * SND.k), dur);
  src.connect(fl); fl.connect(g); sndOut(g, wet, bus); src.start(T, Math.random() * 1.5, dur + .05);
}
const vary = (v, k = .08) => v * (1 + (Math.random() * 2 - 1) * k);
const SFX = {
  click(){ tone({f:vary(480), f2:300, type:"triangle", dur:.06, vol:.05, wet:.08}); },
  page(){
    hiss({type:"bandpass", f:vary(1400), f2:3600, q:1.2, dur:.09, vol:.05, a:.01, wet:.06});
    hiss({type:"bandpass", f:vary(3000), f2:900, q:1.2, dur:.1, vol:.035, a:.005, t:.08, wet:.06});
    tone({f:vary(660, .04), f2:990, type:"square", dur:.035, vol:.008, wet:0, lp:2400});
  },
  step(){
    const L = loc(), snow = /snow|blizzard|frost/.test(state.weather) && !L.under;
    hiss({f:vary(340), f2:110, dur:.13, vol:.2, wet:L.under ? .5 : .12});
    hiss({type:"bandpass", f:vary(snow ? 2600 : 1700, .2), q:snow ? .6 : 1.4, dur:snow ? .16 : .06, vol:snow ? .07 : .035, a:.01, wet:.1});
  },
  bow(){ tone({f:190, f2:120, type:"triangle", dur:.16, vol:.07, a:.002, wet:.1}); hiss({type:"bandpass", f:1800, f2:900, q:1.6, dur:.14, vol:.1, a:.01, wet:.1}); },
  whoosh(){ hiss({type:"bandpass", f:500, f2:2400, q:1.3, dur:.24, vol:.16, a:.09, wet:.15}); },
  hit(){
    SFX.whoosh();
    hiss({f:900, f2:180, dur:.2, vol:.38, t:.13, wet:.25});
    tone({f:120, f2:45, dur:.22, vol:.35, t:.13, wet:.2});
  },
  crit(){
    SFX.hit();
    tone({f:70, f2:32, dur:.5, vol:.45, t:.14, wet:.4});
    [880, 1318].forEach((f, i) => tone({f, type:"triangle", dur:.5, vol:.04, t:.15 + i * .02, wet:.6}));
  },
  hurt(){
    tone({f:170, f2:55, dur:.32, vol:.42, wet:.25});
    tone({f:95, f2:58, type:"sawtooth", dur:.26, vol:.07, lp:500, wet:.2});
    hiss({f:650, f2:150, dur:.22, vol:.28, wet:.2});
  },
  guard(){ hiss({f:400, f2:160, dur:.18, vol:.14, a:.03, wet:.2}); tone({f:220, f2:180, type:"triangle", dur:.12, vol:.06, t:.06, wet:.25}); },
  block(){
    hiss({type:"highpass", f:2600, dur:.05, vol:.16, wet:.2});
    [[620, .12], [1490, .06], [2310, .04], [3150, .02]].forEach(([f, v]) => tone({f:vary(f, .02), dur:.9, vol:v, wet:.55}));
  },
  fire(){
    hiss({type:"bandpass", f:280, f2:1900, q:1, dur:.6, vol:.3, a:.06, wet:.35});
    tone({f:80, f2:170, type:"sawtooth", dur:.5, vol:.06, lp:700, wet:.3});
    hiss({f:1200, f2:200, dur:.4, vol:.25, t:.42, wet:.35});
  },
  ice(){
    [1760, 2637, 3520, 2093].forEach((f, i) => tone({f, dur:1.1, vol:.045, t:i * .06, wet:.75}));
    hiss({type:"highpass", f:4000, f2:9000, dur:.55, vol:.06, a:.05, wet:.5});
  },
  heal(){ [440, 523.3, 659.3, 880].forEach((f, i) => tone({f, type:"triangle", dur:1.5, vol:.05, a:.15, t:i * .09, wet:.75})); },
  drink(){ [0, .13, .26].forEach(t => tone({f:vary(260), f2:vary(480), dur:.1, vol:.08, t, wet:.15})); },
  loot(){ tone({f:987.8, type:"triangle", dur:.9, vol:.07, wet:.6}); tone({f:1318.5, type:"triangle", dur:1.1, vol:.055, t:.12, wet:.6}); },
  gold(){ for (let i = 0; i < 3; i++) { const f = vary(2700, .15); tone({f, type:"triangle", dur:.14, vol:.045, t:i * .075, wet:.3}); tone({f:f * 1.98, dur:.08, vol:.015, t:i * .075, wet:.3}); } },
  combat(){
    tone({f:72, f2:36, dur:.8, vol:.55, wet:.45}); hiss({f:220, dur:.45, vol:.22, wet:.4});
    [55, 58.3].forEach(f => tone({f, type:"sawtooth", dur:1.8, vol:.08, a:.35, lp:320, t:.05, wet:.5}));
  },
  win(){ [293.7, 349.2, 440, 587.3].forEach((f, i) => tone({f, type:"triangle", dur:1.4, vol:.06, a:.02, t:i * .14, wet:.65})); },
  level(){ [440, 554.4, 659.3, 880, 1108.7].forEach((f, i) => tone({f, dur:1.6, vol:.055, a:.03, t:.9 + i * .1, wet:.7})); },
  death(){
    [[196, .14], [293.7, .07], [466, .035], [622, .02]].forEach(([f, v]) => tone({f, dur:4.2, vol:v, a:.005, wet:.85}));
    tone({f:110, f2:41, type:"sawtooth", dur:3.4, vol:.1, a:.4, lp:380, wet:.6});
    hiss({f:500, f2:90, dur:.35, vol:.3, t:.5, wet:.4});
  },
  camp(){ hiss({type:"bandpass", f:200, f2:900, q:.7, dur:1.3, vol:.2, a:.35, wet:.3}); },
  door(){ tone({f:150, f2:96, type:"sawtooth", dur:.4, vol:.045, lp:650, wet:.3}); hiss({f:320, f2:110, dur:.22, vol:.3, t:.38, wet:.35}); },
  sleep(){ [220, 261.6, 329.6].forEach((f, i) => tone({f, type:"triangle", dur:2.4, vol:.045, a:.5, t:i * .2, wet:.8})); },
  thunder(){
    const t = .25 + Math.random() * .9;
    hiss({type:"highpass", f:1400, dur:.18, vol:.14, t, wet:.4, bus:SND.amb});
    hiss({f:320, f2:45, dur:3.2, vol:.55, a:.04, t:t + .05, wet:.6, bus:SND.amb});
  },
};
function snd(k){
  const c = SND.ctx; if (!c || !sndOn() || c.state !== "running" || !SFX[k]) return;
  SND.k = mix("sfx"); if (!SND.k) return;
  try { SFX[k](); } catch (e) { console.warn("snd", k, e); } finally { SND.k = 1; }
}
/* ambience: looping layers whose levels follow the scene */
function sndLayers(){
  const c = SND.ctx, L = SND.L = {};
  const loopNoise = () => { const n = c.createBufferSource(); n.buffer = SND.noise; n.loop = true; n.start(); return n; };
  const layer = (name, head, wet = .3) => { const g = c.createGain(); g.gain.value = 0; head.connect(g); sndOut(g, wet, SND.amb); L[name] = g; };
  const lfo = (hz, depth, param) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); };
  /* wind: band-passed noise that breathes */
  { const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 300; f.Q.value = .9; loopNoise().connect(f);
    lfo(.07, 140, f.frequency); const sw = c.createGain(); sw.gain.value = .5; lfo(.11, .3, sw.gain); f.connect(sw); layer("wind", sw, .2); }
  /* rain */
  { const h = c.createBiquadFilter(), l = c.createBiquadFilter(); h.type = "highpass"; h.frequency.value = 1100; l.type = "lowpass"; l.frequency.value = 6500; SND.rainHP = h; SND.rainLP = l;
    loopNoise().connect(h); h.connect(l); const g = c.createGain(); g.gain.value = .35; l.connect(g); layer("rain", g, .15); }
  /* low drone: a hollow fifth, very quiet */
  { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 240;
    [[55, "triangle"], [82.6, "triangle"], [55.25, "sine"]].forEach(([hz, ty]) => { const o = c.createOscillator(); o.type = ty; o.frequency.value = hz; o.connect(f); o.start(); });
    const g = c.createGain(); g.gain.value = .16; lfo(.05, .06, g.gain); f.connect(g); layer("drone", g, .5); }
  /* dread: dissonant low rub under combat */
  { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 180;
    [43.65, 46.25].forEach(hz => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.connect(f); o.start(); });
    const g = c.createGain(); g.gain.value = .1; lfo(.9, .04, g.gain); f.connect(g); layer("dread", g, .4); }
  /* fire: warm rumble; crackles come from sndTick */
  { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 380; loopNoise().connect(f);
    const g = c.createGain(); g.gain.value = .5; lfo(.6, .15, g.gain); f.connect(g); layer("fire", g, .2); }
  /* tavern murmur: a few voiced "speakers" (buzz through two vowel formants), muffled as if from the next tables;
     syllables and pauses are scheduled by voicesTick */
  { const g = c.createGain(); g.gain.value = 1; const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1300; lp.Q.value = .5; lp.connect(g);
    /* breath: a little noise under every voice, so the murmur has no clear pitch and never sounds like a second tune */
    const br = c.createBiquadFilter(); br.type = "lowpass"; br.frequency.value = 2400; loopNoise().connect(br);
    SND.voices = [105, 128, 160, 205].map((base, i) => {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = base; o.start();
      /* pitch jitter: two uneven wobbles keep the buzz from settling on a note */
      lfo(5.3 + i * .7, base * .05, o.frequency); lfo(8.9 - i * .6, base * .035, o.frequency);
      const ex = c.createGain(), bg = c.createGain(); ex.gain.value = .45; bg.gain.value = 1.6; o.connect(ex); br.connect(bg);
      const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = "bandpass"; f1.Q.value = 5; f2.Q.value = 7; f1.frequency.value = 600; f2.frequency.value = 1100;
      const g2 = c.createGain(), a = c.createGain(); g2.gain.value = .5; a.gain.value = 0;
      ex.connect(f1); ex.connect(f2); bg.connect(f1); bg.connect(f2); f1.connect(a); f2.connect(g2); g2.connect(a);
      const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      if (pan) { pan.pan.value = [-.6, .35, -.15, .6][i]; a.connect(pan); pan.connect(lp); } else a.connect(lp);
      return {o, f1, f2, a, base, left:0, next:0, peak:[.9, .75, .7, .55][i]};
    });
    layer("chatter", g, .06); }
}
const NOTE = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * Math.pow(2, ("C D EF G A B".indexOf(m[1]) + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12); };
