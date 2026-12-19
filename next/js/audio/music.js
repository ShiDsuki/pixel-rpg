"use strict";
/* ================= music: a short looping tune per place =================
   mel: "note beats" pairs, bars split by |, R = rest. bass: one root per bar.
   bassMode: hold (one long note), oompah (root + two fifths, 3/4), arp (root-fifth-octave-fifth), pulse (root on every beat). */
const parseMel = str => str.replace(/\|/g, " ").trim().split(/\s+/).reduce((a, t, i) => (i % 2 ? a[a.length - 1].push(+t) : a.push([t]), a), []);
function makeTune(o){
  const ev = []; let at = 0;
  for (const [n, d] of parseMel(o.mel)) { if (n !== "R") ev.push({at, f:NOTE(n), d, lead:1}); at += d; }
  const bar = o.bar, bass = o.bass.split(" ");
  bass.forEach((n, i) => {
    const f = NOTE(n), t = i * bar;
    if (o.bassMode === "oompah") { ev.push({at:t, f, d:bar - .4}); for (let k = 1; k < bar; k++) ev.push({at:t + k, f:f * 1.5, d:.8, soft:1}); }
    else if (o.bassMode === "arp") [1, 1.5, 2, 1.5].slice(0, bar).forEach((m, k) => ev.push({at:t + k, f:f * m, d:.9, soft:k > 0}));
    else if (o.bassMode === "pulse") for (let k = 0; k < bar; k++) ev.push({at:t + k, f, d:.7, soft:k > 0});
    else ev.push({at:t, f, d:bar * .95});
  });
  return {...o, ev:ev.sort((a, b) => a.at - b.at), len:Math.max(at, bass.length * bar), beat:60 / o.bpm};
}
const TUNES = {
  /* «Сухой брод»: the tavern jig, A minor 3/4 */
  inn:makeTune({bpm:112, bar:3, lead:"square", lv:.026, bv:.06, lp:2600, wet:.22, bassMode:"oompah",
    mel:"A4 1 C5 .5 B4 .5 A4 1|E4 1 A4 1 B4 1|C5 1 D5 .5 C5 .5 B4 1|A4 2 G4 1|A4 1 C5 .5 B4 .5 A4 1|E5 1.5 D5 .5 C5 1|B4 1 G4 1 B4 1|A4 3|" +
        "C5 1 E5 .5 D5 .5 C5 1|G5 1.5 F5 .5 E5 1|D5 1 F5 .5 E5 .5 D5 1|C5 1 B4 1 G4 1|A4 1 C5 .5 B4 .5 A4 1|E5 1 D5 1 C5 1|B4 1 E4 1 G#4 1|A4 3",
    bass:"A2 E2 F2 A2 A2 C3 G2 A2 C3 C3 D3 G2 A2 C3 E2 A2"}),
  /* Winter street: a music-box waltz in G with sleigh bells */
  townNY:makeTune({bpm:100, bar:3, lead:"sine", lv:.055, bv:.03, wet:.45, bassMode:"oompah", bells:1, chime:1,
    mel:"D5 1 G5 1 B5 1|A5 2 G5 1|E5 1 G5 1 C6 1|B5 3|A5 1 B5 .5 A5 .5 G5 1|E5 1 F#5 1 G5 1|A5 1 D5 1 F#5 1|G5 3|" +
        "B5 1 C6 .5 B5 .5 A5 1|G5 1 E5 1 C5 1|D5 1 G5 1 B5 1|A5 3|C6 1 B5 1 A5 1|G5 1 F#5 1 E5 1|D5 1 A5 1 F#5 1|G5 3",
    bass:"G2 C3 C3 G2 D3 C3 D3 G2 G2 C3 G2 D3 A2 C3 D3 G2", gap:2}),
  /* «Сухой брод» под Новый год: a quick festive reel in C with bells */
  innNY:makeTune({bpm:128, bar:2, lead:"square", lv:.022, bv:.055, lp:2600, wet:.22, bassMode:"oompah", bells:1,
    mel:"C5 .5 E5 .5 G5 .5 E5 .5|F5 .5 A5 .5 G5 1|E5 .5 G5 .5 C6 .5 G5 .5|A5 .5 G5 .5 E5 1|D5 .5 F5 .5 A5 .5 F5 .5|G5 .5 F5 .5 E5 .5 D5 .5|C5 .5 E5 .5 D5 .5 B4 .5|C5 2|" +
        "E5 .5 E5 .5 E5 1|E5 .5 E5 .5 E5 1|E5 .5 G5 .5 C5 .75 D5 .25|E5 2|F5 .5 F5 .5 F5 .5 F5 .5|F5 .5 E5 .5 E5 .5 E5 .5|E5 .5 D5 .5 D5 .5 E5 .5|D5 1 G5 1",
    bass:"C3 F2 C3 F2 D3 G2 G2 C3 C3 C3 C3 C3 F2 C3 G2 G2", gap:2}),
  /* Street: a quiet street song, D dorian, soft flute-like triangle */
  town:makeTune({bpm:84, bar:4, lead:"triangle", lv:.05, bv:.035, wet:.3, bassMode:"hold",
    mel:"D5 1 E5 .5 F5 .5 A5 1 G5 1|F5 1.5 E5 .5 D5 2|C5 1 D5 .5 E5 .5 F5 1 E5 1|D5 3 R 1|A4 1 D5 1 E5 1 F5 1|G5 1.5 F5 .5 E5 1 C5 1|D5 1 F5 .5 E5 .5 C5 1 A4 1|D5 4",
    bass:"D3 D3 C3 D3 D3 C3 A2 D3"}),
  /* Золотые поля: a pastoral waltz turning sad, E minor 3/4 */
  fields:makeTune({bpm:96, bar:3, lead:"triangle", lv:.05, bv:.03, wet:.3, bassMode:"arp",
    mel:"E5 2 G5 1|F#5 1 E5 1 D5 1|B4 2 D5 1|E5 3|G5 2 A5 1|B5 1 A5 1 G5 1|F#5 1 D5 1 F#5 1|E5 3",
    bass:"E2 D3 G2 E2 C3 G2 D3 E2"}),
  /* Гнилой лес: slow and crooked, A minor with a raised fourth */
  forest:makeTune({bpm:70, bar:4, lead:"square", lv:.014, bv:.04, lp:1300, wet:.45, bassMode:"hold",
    mel:"A4 2 C5 1 B4 1|A4 1 D#5 1 E5 2|R 1 C5 1 B4 1 G4 1|A4 4|E5 2 F5 1 E5 1|D#5 1 E5 1 C5 2|B4 1 A4 1 G#4 1 B4 1|A4 4",
    bass:"A2 A2 A2 A2 F2 E2 E2 A2", gap:4}),
  /* Пещера Шёпота: drops of sound in the dark */
  cave:makeTune({bpm:60, bar:4, lead:"sine", lv:.05, bv:.04, stac:.5, wet:.85, bassMode:"hold",
    mel:"E5 .5 R 1.5 B4 .5 R 1.5|G5 .5 R 1 F#5 .5 R 2|E5 .5 R .5 D5 .5 R 2.5|B4 1 R 3",
    bass:"E2 E2 C2 B1", gap:2}),
  /* Склеп Безымянных: a chromatic descent, E minor 3/4 */
  crypt:makeTune({bpm:66, bar:3, lead:"triangle", lv:.05, bv:.04, wet:.7, bassMode:"hold",
    mel:"E4 2 D#4 1|D4 2 C#4 1|C4 1 D#4 1 F#4 1|E4 3|G4 2 F#4 1|F4 2 E4 1|D#4 1 F#4 1 B3 1|E4 3",
    bass:"E2 E2 A2 E2 E2 D2 B1 E2", gap:3}),
  /* Мёрзлая тундра: long cold notes, D minor */
  tundra:makeTune({bpm:72, bar:4, lead:"sine", lv:.045, bv:.035, a:.08, wet:.75, bassMode:"hold",
    mel:"A5 3 G5 1|F5 2 E5 2|D5 3 E5 1|A4 4|F5 2 G5 1 A5 1|C6 2 A5 2|G5 2 E5 1 F5 1|D5 4",
    bass:"D3 A#2 G2 A2 D3 F2 C3 D3", gap:4}),
  /* Чёрный замок: an ominous march, C harmonic minor */
  castle:makeTune({bpm:76, bar:4, lead:"square", lv:.018, bv:.05, lp:1800, wet:.5, bassMode:"pulse",
    mel:"C5 1 D#5 1 G5 2|F5 1 D#5 1 D5 2|C5 1 D5 .5 D#5 .5 F5 1 D#5 1|D5 3 R 1|G5 1 G#5 1 G5 1 F5 1|D#5 1 D5 1 C5 2|B4 1 D5 1 F5 1 D5 1|C5 4",
    bass:"C2 C2 G#1 G1 C2 G#1 G1 C2"}),
};
/* which tune fits the moment: none in a fight, in death or asleep */
function musicKey(){
  const s = state, L = loc();
  if (s.music === false || s.mode === "combat" || s.mode === "dead" || s.sleeping) return null;
  if (s.inn && L.town) return winter() ? "innNY" : "inn";
  if (L.town && winter()) return "townNY";
  if (L.main) return "town";
  return TUNES[L.key] ? L.key : null;
}
function sndTune(){
  const c = SND.ctx, key = musicKey();
  if (!key) { SND.mus = null; return; }
  if (!SND.mus || SND.mus.key !== key) SND.mus = {key, i:0, t0:c.currentTime + (SND.mus ? 1.6 : .8)};
  const M = SND.mus, TU = TUNES[key], B = TU.beat, now = c.currentTime;
  const k = mix("music") * (atFire() ? .65 : 1) * (phase().key === "night" && !loc().under ? .8 : 1);
  for (let n = 0; n < 16; n++) {
    const e = TU.ev[M.i], T = M.t0 + e.at * B; if (T > now + .5) break;
    if (T >= now - .05) {
      if (e.lead) {
        tone({f:e.f, type:TU.lead, dur:e.d * B * (TU.stac || .92), vol:TU.lv * k, a:TU.a || .004, t:T - now, wet:TU.wet ?? .25, lp:TU.lp});
        if (TU.chime) tone({f:e.f * 2, type:"sine", dur:Math.min(.5, e.d * B * .6), vol:TU.lv * .28 * k, a:.002, t:T - now, wet:.5});
      } else {
        tone({f:e.f, type:"triangle", dur:e.d * B * .9, vol:(e.soft ? TU.bv * .4 : TU.bv) * k, a:.004, t:T - now, wet:.15});
        /* sleigh bells: a short bright shake on every beat */
        if (TU.bells) hiss({type:"highpass", f:6800, dur:.06, vol:(e.soft ? .012 : .02) * k, a:.002, t:T - now, wet:.2});
      }
    }
    if (++M.i >= TU.ev.length) { M.i = 0; M.t0 += (TU.len + (TU.gap ?? 3)) * B; }
  }
}
function sndAmbient(force){
  const c = SND.ctx; if (!c) return;
  const s = state, L = loc(), W = s.weather, out = !L.under, m = s.mode;
  const key = [m, s.loc, W, s.time, !!s.inn, !!s.sleeping].join("|"); if (key === SND.key && !force) return; SND.key = key;
  const v = {wind:0, rain:0, drone:0, dread:0, fire:0, chatter:0};
  if (m === "dead") v.drone = .5;
  else if (s.inn && L.town) {
    /* indoors: the hearth, the room's voices, the weather only as a muffled hiss on the shutters */
    /* the hearth's low rumble read as wind through the window: kept faint, the crackles carry the fire */
    v.fire = s.sleeping ? .12 : .28; v.chatter = s.sleeping ? .04 : .38;
    /* through walls and shutters: rain becomes a low, distant patter */
    if (W === "rain" || W === "storm") v.rain = s.sleeping ? .05 : .08; if (/blizzard|storm/.test(W)) v.wind = .04;
  }
  else {
    v.drone = L.under ? 1 : s.time === 3 ? .8 : .45;
    if (out) v.wind = W === "blizzard" ? 1.6 : /snow|frost|storm/.test(W) ? 1.1 : W === "still" ? .15 : L.town ? .35 : .75;
    if (out && W === "rain") v.rain = .8; if (out && W === "storm") v.rain = 1.1;
    if (m === "combat") { v.dread = 1; v.drone *= .7; }
    if (atFire()) { v.fire = 1; v.wind *= .4; }
  }
  v.wind *= .1; /* wind trimmed three times on request: a faint background breath, never louder than the music */
  v.drone *= .55; /* the low hum, trimmed on request */
  { const inn = !!(s.inn && L.town && m !== "dead"), T = c.currentTime;
    SND.rainHP.frequency.setTargetAtTime(inn ? 180 : 1100, T, .3); SND.rainLP.frequency.setTargetAtTime(inn ? 700 : 6500, T, .3); }
  for (const k in v) { SND.lvl[k] = v[k]; SND.L[k].gain.setTargetAtTime(v[k] * .5 * mix(k), c.currentTime, force ? .3 : 1.4); }
}
function sndTick(){
  const c = SND.ctx; if (!c || c.state !== "running") return;
  try { sndTickInner(); } finally { SND.k = 1; }
}
/* rough vowel formants (F1, F2) for the tavern murmur */
const VOWELS = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870], [400, 2000], [640, 1190]];
function voicesTick(c){
  const now = c.currentTime;
  for (const v of SND.voices || []) {
    if (v.next > now + .15) continue;
    const t = Math.max(v.next, now + .02);
    if (v.left <= 0) {
      /* between phrases: silence, then a new phrase of a few syllables */
      v.left = 3 + Math.floor(Math.random() * 8); v.tone = v.base * vary(1.05, .12);
      v.a.gain.setTargetAtTime(0, t, .05); v.next = t + .5 + Math.random() * 2.8; continue;
    }
    const dur = vary(.17, .35), [F1, F2] = pick(VOWELS), last = v.left === 1;
    v.f1.frequency.setTargetAtTime(F1 * vary(1, .08), t, .025); v.f2.frequency.setTargetAtTime(F2 * vary(1, .08), t, .025);
    /* intonation: a slight wander, falling at the end of the phrase */
    v.o.frequency.setTargetAtTime(v.tone * vary(1, .16) * (last ? .84 : 1), t, .03);
    v.a.gain.setTargetAtTime(v.peak * vary(1, .3) * .6, t, .02);
    v.a.gain.setTargetAtTime(.08, t + dur * .65, .03);
    v.left--; v.next = t + dur;
  }
}
function sndTickInner(){
  if (SND.lvl.chatter) voicesTick(SND.ctx);
  if (SND.lvl.fire && mix("crackle") && Math.random() < .3) hiss({type:"highpass", f:vary(2200, .4), dur:vary(.025, .5), vol:vary(.05, .7) * mix("crackle"), wet:.15, bus:SND.amb});
  sndTune();
  if (state.inn && !state.sleeping && mix("clink") && Math.random() < .018) { SND.k = mix("clink"); const f = vary(2300, .25); tone({f, type:"triangle", dur:.22, vol:.03, wet:.45}); tone({f:f * 1.49, dur:.16, vol:.014, t:.05, wet:.45}); }
  SND.k = 1;
  if (loc().under && state.mode !== "dead" && mix("drip") && Math.random() < .012) { SND.k = mix("drip"); const f = vary(1300, .25); tone({f, f2:f * .55, dur:.12, vol:.05, wet:.9}); }
}
/* only one copy of the game plays sound: the one the player touched last silences the others
   (an old Mini App window left in the background, a second browser tab) */
const SND_ID = Math.random().toString(36).slice(2);
const SND_BC = "BroadcastChannel" in window ? new BroadcastChannel("rpg-next-audio") : null;
if (SND_BC) SND_BC.onmessage = e => { if (e.data && e.data.claim && e.data.claim !== SND_ID && SND.ctx) SND.ctx.suspend(); };
function sndResume(){
  if (!SND.ctx || !sndOn() || document.hidden) return;
  if (SND.ctx.state !== "running") SND.ctx.resume();
  if (SND_BC) SND_BC.postMessage({claim:SND_ID});
}
function sndApply(){
  if (sndOn()) { sndInit(); if (SND.ctx) { sndResume(); SND.master.gain.setTargetAtTime(sndVol(), SND.ctx.currentTime, .05); } }
  else if (SND.ctx) SND.ctx.suspend();
}
/* browsers only allow audio after a user gesture */
["pointerdown", "keydown"].forEach(ev => window.addEventListener(ev, () => { if (!sndOn()) return; sndInit(); sndResume(); }, {capture:true}));
document.addEventListener("visibilitychange", () => { if (!SND.ctx) return; document.hidden ? SND.ctx.suspend() : sndResume(); });
window.addEventListener("pagehide", () => { if (SND.ctx) SND.ctx.suspend(); });
