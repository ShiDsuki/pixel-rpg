"use strict";
/* The road: frontiers, places, timed actions, the way onward, the lantern. Like core/rules.js this file knows nothing
   of the screen or the clock: "now" and the dice are handed in, so the server can run it as it is.

   s.record   the farthest frontier ever entered (0 = none yet); never goes down
   s.loc      where the hero stands: "camp", "road" or a kind of place
   s.place    the place being explored {id, kind, frontier, tries, found, open, done, talked} or null
   s.act      the running timed action or null:
                {kind:"explore"|"work", what, start, end, p}        p = chance of finding the way, fixed at the start
                {kind:"road", to, from, dur, done, start, meets}    start = null while a meeting holds the hero up
   s.ask      a choice that has to be made before anything else {id, ...} or null
   s.notes    places left behind, newest first; s.chest = things kept in the main camp */
function makePath({R, B, PLACES, ASKS}){
  const KINDS = Object.keys(PLACES).filter(k => PLACES[k].wild);
  const calm = (s, id) => !!s.skills && s.skills.calm.includes(id);
  const speed = s => s.test && s.test.speed || 1;
  const free = s => !s.act && !s.ask && s.mode === "explore" && !s.sleeping && !s.inn;
  const reach = s => Math.max(1, s.record);
  /* a way-hearth burns at every tenth frontier already entered; the main fire serves everything before the first one */
  const hearths = s => Array.from({length:Math.floor(s.record / B.path.hearthEvery)}, (_, i) => (i + 1) * B.path.hearthEvery);
  const hearthFor = n => Math.floor(n / B.path.hearthEvery) * B.path.hearthEvery;

  function enter(s, n, d, kind){
    s.place = {id:(s.places = (s.places || 0) + 1), kind:kind || d.pick(KINDS), frontier:n, tries:0, found:false, open:false, done:{}, news:false};
    s.place.story = d.pick(PLACES[s.place.kind].stories || [null]);
    s.place.open = !PLACES[s.place.kind].gate;
    s.loc = s.place.kind; s.mode = "explore"; s.lastFrontier = n;
    const first = n > s.record, lit = first && n % B.path.hearthEvery === 0 ? n : 0;
    if (first) s.record = n;
    return {type:"enter", kind:s.place.kind, frontier:n, first, lit};
  }
  /* the story of this place is over for the hero: only a note stays */
  function leave(s, how){
    const p = s.place; if (!p) return;
    s.notes = [{kind:p.kind, frontier:p.frontier, tries:p.tries, found:p.found, open:p.open, done:Object.keys(p.done), how, day:s.stats && s.stats.days || 0}, ...(s.notes || [])].slice(0, B.path.notes);
    s.place = null;
  }

  /* --- timed actions inside a place --- */
  function explore(s, now){
    if (!free(s) || !s.place) return null;
    const ms = PLACES[s.place.kind].seconds * 1000 / speed(s);
    return s.act = {kind:"explore", start:now, end:now + ms, p:s.place.found ? 0 : calm(s, "guide") ? B.calm.guide : B.path.find};
  }
  function work(s, what, now){
    if (!free(s) || !s.place || s.place.open) return null;
    return s.act = {kind:"work", what, start:now, end:now + B.path.work[what] * 1000 / speed(s)};
  }
  function cancel(s){
    if (!s.act || s.act.kind === "road") return false;
    s.act = null; return true;
  }
  function event(s, d){
    const P = PLACES[s.place.kind], p = s.place;
    /* the place's own story opens the first exploration; after that the events repeat and never run dry */
    if (p.story && !p.done[p.story] && !(p.open && p.story === "villager")) { p.done[p.story] = 1; s.ask = {id:p.story}; return {type:"ask", id:p.story}; }
    const w = {...B.path.events, foe:B.path.events.foe + (s.time === 3 ? B.path.nightFoe : 0)};
    let r = d.roll() * Object.values(w).reduce((a, b) => a + b, 0);
    let type = "lore"; for (const [k, v] of Object.entries(w)) { r -= v; if (r < 0) { type = k; break; } }
    if (type === "foe") return {type, key:d.pick(P.enemies)};
    if (type === "item") return {type, id:loot(p.frontier, d)};
    if (type === "coins") return {type, n:Math.round(d.rnd(4, 12) * R.growth(p.frontier))};
    if (type === "trap" && calm(s, "careful") && d.chance(B.calm.careful)) return {type:"spotted"};
    if (type === "trap") return {type, n:Math.round(d.rnd(4, 9) * R.growth(p.frontier))};
    return {type:"lore"};
  }
  function loot(n, d){
    const list = B.loot.filter(x => n >= x.from); let r = d.roll() * list.reduce((a, x) => a + x.w, 0);
    for (const x of list) { r -= x.w; if (r < 0) return x.id; }
    return list[list.length - 1].id;
  }

  /* --- the road to a known fire or to a frontier already reached --- */
  function roadBlock(s, to){
    if (!s.lantern) return "lantern";
    if (!free(s)) return "busy";
    if (to.camp) return s.loc === "camp" ? "here" : null;
    if (!(to.n >= 1 && to.n <= reach(s))) return "closed";
    /* in the field the lantern only leads back toward the fire */
    return s.place && to.n >= s.place.frontier ? "closer" : null;
  }
  function setOut(s, to, now, d){
    if (roadBlock(s, to)) return null;
    const from = s.place ? s.place.frontier : to.n, T = B.path.road, first = !to.camp && !s.record;
    const dur = (to.camp ? T.home : first ? T.first : T.out) * 1000 / speed(s), many = first ? 0 : to.camp ? d.rnd(...T.homeMeets) : d.rnd(...T.outMeets);
    const meets = Array.from({length:many}, (_, i) => ({at:Math.round(dur * (i + .25 + d.roll() * .5) / many), foe:d.chance(T.foe)}));
    leave(s, to.camp ? "home" : "back");
    s.loc = "road"; s.inn = false;
    return s.act = {kind:"road", to:to.camp ? {camp:true} : {n:to.n}, from, dur, done:0, start:now, meets};
  }
  const onHold = s => !!s.act && s.act.kind === "road" && s.act.start == null;
  /* the meeting is over: the rest of the way goes on from the same step */
  function walkOn(s, now){ if (!onHold(s) || !free({...s, act:null})) return false; s.act.start = now; return true; }
  const left = (s, now) => { const a = s.act; if (!a) return 0; return Math.max(0, a.kind === "road" ? a.dur - a.done - (a.start == null ? 0 : now - a.start) : a.end - now); };
  const total = s => s.act ? s.act.kind === "road" ? s.act.dur : s.act.end - s.act.start : 0;

  /* what has come due by "now". One call settles one thing, exactly once: the action is cleared or moved on before
     anything is paid out, so a repeated call, a reload or a double tap finds nothing left to settle */
  function settle(s, now, d){
    const a = s.act; if (!a || a.kind === "road" && a.start == null) return null;
    if (a.kind === "road") {
      const gone = a.done + now - a.start, m = a.meets[0];
      if (m && gone >= m.at) {
        a.meets.shift(); a.done = m.at; a.start = null;
        if (m.foe) return {type:"meet", foe:d.pick(PLACES.road.enemies), frontier:a.from};
        s.ask = {id:d.pick(PLACES.road.asks), frontier:a.from}; return {type:"meet", ask:s.ask.id};
      }
      if (gone < a.dur) return null;
      s.act = null;
      if (a.to.camp) { s.loc = "camp"; return {type:"home"}; }
      return enter(s, a.to.n, d, s.record ? null : "meadow");
    }
    if (now < a.end) return null;
    s.act = null;
    if (a.kind === "work") { s.place.open = true; s.place.done[a.what] = 1; return {type:"work", what:a.what}; }
    s.place.tries++;
    const ev = event(s, d);
    /* one independent roll per finished exploration, whatever the event was and however many failed before */
    const forced = s.test && s.test.find, hit = !s.place.found && (d.chance(a.p) || !!forced);
    if (hit) { s.place.found = true; s.place.news = true; if (forced) s.test.find = false; }
    return {...ev, found:hit, explored:true};
  }
  /* the find is told once, when nothing more urgent is going on */
  function news(s){ if (!s.place || !s.place.news || !free(s)) return false; s.place.news = false; return true; }
  function openGate(s){ if (!s.place || s.place.open) return false; return s.place.open = true; }
  /* the hero's choice in a talk or a find: what it changes, and nothing about how it is told */
  function answer(s, opt, d){
    const q = s.ask; if (!q || !ASKS[q.id].options.some(o => o[0] === opt)) return null;
    s.ask = null; const n = q.frontier || (s.place ? s.place.frontier : 1), out = {id:q.id, opt};
    switch (q.id + "." + opt) {
      case "welcome.take": case "welcome2.take": s.lantern = true; return out;
      case "welcome.who": s.ask = {id:"welcome2"}; return out;
      case "tracks.hunt": return {...out, foe:"wolf", hurt:.25};
      case "shepherd.ravine": return {...out, foe:"bandit"};
      case "shepherd.talk": return {...out, xp:Math.round(6 * R.growth(n))};
      case "villager.rat": s.place.host = true; return {...out, foe:"rat", errand:true};
      case "villager.later": s.place.host = true; return out;
      case "cart.push": return {...out, coins:Math.round(d.rnd(6, 14) * R.growth(n))};
      case "singer.listen": return {...out, rest:.15};
    }
    return out;
  }
  /* the old man asked for help with the rat: the offer stands until the gate is open */
  const errandOpen = s => free(s) && !!s.place && !!s.place.host && !s.place.open;
  const canGo = s => free(s) && !!s.place && s.place.found && s.place.open;
  function goOn(s, d){
    if (!canGo(s)) return null;
    const n = s.place.frontier + 1; leave(s, "onward"); return enter(s, n, d);
  }
  /* defeat: carried back to the main camp; the record and the things worn stay */
  function fall(s){
    leave(s, "fell"); s.act = null; s.ask = null; s.loc = "camp";
    const lost = Math.floor(s.gold * B.path.fallGold); s.gold -= lost; return lost;
  }

  /* --- the chest in the main camp --- */
  function store(s, i){
    const x = s.inv[i]; if (!x) return false;
    const same = s.chest.find(y => y.id === x.id && R.stacks(x.id)); if (!same && s.chest.length >= B.chest) return false;
    s.inv.splice(i, 1); if (same) same.n += x.n; else s.chest.push({id:x.id, n:x.n}); return true;
  }
  function fetch(s, i){
    const x = s.chest[i]; if (!x || !R.addItem(s, x.id, x.n)) return false;
    s.chest.splice(i, 1); return true;
  }
  return {KINDS, free, reach, hearths, hearthFor, enter, leave, explore, work, cancel, loot, roadBlock, setOut, onHold, walkOn, left, total, settle, news, openGate, answer, errandOpen, canGo, goOn, fall, store, fetch};
}
if (typeof module === "object") module.exports = {makePath};
