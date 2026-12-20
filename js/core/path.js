"use strict";
/* The road: frontiers, places, timed actions, the way onward, the lantern. Like core/rules.js this file knows nothing
   of the screen or the clock: "now" and the dice are handed in, so the server can run it as it is.

   s.record   the farthest frontier ever entered (0 = none yet); never goes down
   s.loc      where the hero stands: "camp", "road", "haven" (a settlement with a known fire) or a kind of place
   s.place    the place being explored {id, kind, frontier, tries, found, open, done, story, host, help, den, fire, and its grounds} or null
                den  = the side dungeon here {id, seen, in, step, rooms, done}: rooms[step] is the next room
                fire = the old hearth here {kind, name, met, known}
                glade, herbs = a ground for peaceful work, see GROUNDS {seen, left, hold}: left = attempts it still bears, hold = what is not yet in the bag {item: n}
   s.fires    hearths the lantern remembers {id, kind, name, frontier}; s.haven = the id of the one the hero is at
   s.signs    keepsakes {tag:1}
   s.act      the running timed action or null:
                {kind:"explore"|"work"|"delve", what, start, end, p}        p = chance of finding the way, fixed at the start
                {kind:"road", to:{n}|{camp}|{fire}, from, dur, done, start, meets}    start = null while a meeting holds the hero up
                {kind:"hunt"|"herbs", n, done, step, got, start, end}       n attempts of "step" each; got = the catch so far (it lies in the hold of the ground)
   s.ask      a choice that has to be made before anything else {id, ...} or null
   s.notes    places left behind, newest first; s.chest = things kept in the main camp */
function makePath({R, B, PLACES, ASKS, DENS, HAVENS, GROUNDS = {}}){
  const KINDS = Object.keys(PLACES).filter(k => PLACES[k].wild);
  const E = B.path, inside = R.below, placeOf = s => PLACES[s.place.kind], denOf = s => DENS[s.place.den.id];
  const pickBy = (o, d) => { const a = Object.entries(o); let r = d.roll() * a.reduce((x, [, w]) => x + w, 0); for (const [k, w] of a) { r -= w; if (r < 0) return k; } return a[a.length - 1][0]; };
  const kinds = n => KINDS.filter(k => (PLACES[k].from || 1) <= n);
  const asks = (list, n) => (list || []).filter(a => (ASKS[a].from || 1) <= n);
  const calm = (s, id) => !!s.skills && s.skills.calm.includes(id);
  const speed = s => s.test && s.test.speed || 1;
  const free = s => !s.act && !s.ask && s.mode === "explore" && !s.sleeping && !s.inn;
  const reach = s => Math.max(1, s.record);
  /* a way-hearth burns at every tenth frontier already entered; the main fire serves everything before the first one */
  const hearths = s => Array.from({length:Math.floor(s.record / B.path.hearthEvery)}, (_, i) => (i + 1) * B.path.hearthEvery);
  const hearthFor = n => Math.floor(n / B.path.hearthEvery) * B.path.hearthEvery;

  function enter(s, n, d, kind){
    const last = s.notes && s.notes[0] && s.notes[0].kind;
    kind = kind || pickBy(Object.fromEntries(kinds(n).map(k => [k, (PLACES[k].w || 1) * (k === last ? E.again : 1)])), d);
    const L = PLACES[kind], p = s.place = {id:(s.places = (s.places || 0) + 1), kind, frontier:n, tries:0, found:false, open:!L.gate, done:{}, news:false};
    p.story = d.pick(L.stories ? asks(L.stories, n) : [null]);
    for (const [id, w] of Object.entries(L.dens || {})) if (!p.den && (DENS[id].from || 1) <= n && d.chance(w)) p.den = newDen(id, d);
    if (p.story === "oven" && !(p.den && p.den.id === "cellar")) p.den = newDen("cellar", d);
    if (p.story === "captive" && !p.den) p.den = newDen("arsenal", d);
    for (const [k, w] of Object.entries(L.fire || {})) { const free = HAVENS[k].names.filter(x => !s.fires.some(f => f.name === x)); if (free.length && d.chance(w)) p.fire = {kind:k, name:d.pick(free), met:false, known:false}; }
    for (const g of SLOTS) if (L[g] && d.chance(L[g])) p[g] = newGround(g);
    s.loc = kind; s.mode = "explore"; s.lastFrontier = n; s.haven = 0;
    const first = n > s.record, lit = first && n % E.hearthEvery === 0 ? n : 0;
    if (first) s.record = n;
    return {type:"enter", kind, frontier:n, first, lit, fire:!!p.fire};
  }
  /* grounds: g is always a key of GROUNDS, its numbers are in B under the name of its action */
  const SLOTS = Object.keys(GROUNDS), workOf = g => B[GROUNDS[g].act], slotOf = a => a && SLOTS.find(g => GROUNDS[g].act === a.kind) || null;
  const newGround = g => ({seen:false, left:workOf(g).tries, hold:{}}), newGlade = () => newGround("glade");
  const groundText = (g, kind) => ({...GROUNDS[g], ...(GROUNDS[g].kinds || {})[kind]});
  function newDen(id, d){
    const D = DENS[id], w = {foe:E.den.foe, loot:E.den.loot, trap:E.den.trap, lore:E.den.lore}, rooms = Array.from({length:d.rnd(...D.rooms)}, () => pickBy(w, d));
    if (!rooms.includes("foe")) rooms[0] = "foe";
    if (d.chance(E.den.fork)) rooms.splice(d.rnd(1, rooms.length), 0, "fork");
    if (D.chest && d.chance(E.den.chest)) rooms.splice(d.rnd(1, rooms.length), 0, "chest");
    return {id, seen:false, in:false, step:0, rooms:[...rooms, "end"], done:false};
  }
  /* the story of this place is over for the hero: only a note stays */
  function leave(s, how){
    const p = s.place; if (!p) return;
    s.notes = [{kind:p.kind, frontier:p.frontier, tries:p.tries, found:p.found, open:p.open, done:Object.keys(p.done), den:p.den && p.den.seen ? {id:p.den.id, seen:true, done:p.den.done} : undefined, fire:p.fire && p.fire.met ? {name:p.fire.name, met:true, known:p.fire.known} : undefined, ...Object.fromEntries(SLOTS.filter(g => p[g] && p[g].seen).map(g => [g, {seen:true, left:p[g].left}])), how, day:s.stats && s.stats.days || 0}, ...(s.notes || [])].slice(0, B.path.notes);
    s.place = null;
  }

  /* --- timed actions inside a place --- */
  /* an ambush already noticed: until it is fought or passed by there is no exploring, no camp and no going down */
  const threat = s => !!s.place && !s.place.open && !inside(s) && s.place.tries > 0 && !!(placeOf(s).gate || {}).threat;
  const slip = s => Math.min(.95, E.slip.base + (calm(s, "careful") ? E.slip.careful : 0) + (s.time === 3 || s.weather === "fog" ? E.slip.dark : 0));
  /* told once, when nothing more urgent is going on */
  function alarm(s){ if (!threat(s) || s.place.warned || !free(s)) return null; s.place.warned = true; return placeOf(s).gate.threat; }
  function explore(s, now){
    if (!free(s) || !s.place || inside(s) || threat(s)) return null;
    const ms = placeOf(s).seconds * 1000 / speed(s);
    return s.act = {kind:"explore", start:now, end:now + ms, p:s.place.found ? 0 : calm(s, "guide") ? B.calm.guide : E.find};
  }
  const toil = (s, what, now) => s.act = {kind:"work", what, start:now, end:now + E.work[what] * 1000 / speed(s)};
  /* the ways to open what bars the road: those on offer now, with their price */
  const price = (s, base, n) => Math.round(base * R.growth(n || (s.place ? s.place.frontier : 1)));
  function ways(s){
    if (!s.place || s.place.open || inside(s) || (placeOf(s).gate || {}).threat && !threat(s)) return [];
    return (placeOf(s).ways || []).filter(w => !w.need || s.place[w.need]).map(w => ({...w, cost:w.pay ? price(s, w.pay) : 0, luck:w.caught ? slip(s) : 1}));
  }
  function takeWay(s, id, now){
    const w = free(s) && ways(s).find(x => x.id === id); if (!w || w.cost > s.gold) return null;
    if (w.work) toil(s, id, now); if (w.pay) { s.gold -= w.cost; openGate(s); s.place.done[id] = 1; }
    return w;
  }
  /* --- the side dungeon --- */
  const canDescend = s => free(s) && !threat(s) && !!s.place && !!s.place.den && s.place.den.seen && !s.place.den.in && !s.place.den.done;
  function descend(s){ if (!canDescend({...s, place:s.place && {...s.place, tries:0}})) return false; return s.place.den.in = true; }
  function ascend(s){ if (!free(s) || !inside(s)) return false; s.place.den.in = false; return true; }
  function delve(s, now){
    if (!free(s) || !inside(s) || s.place.den.done) return null;
    return s.act = {kind:"delve", start:now, end:now + denOf(s).seconds * 1000 / speed(s)};
  }
  /* the next room. A room with an enemy stays as it is until the enemy falls, see won() */
  function room(s, d){
    const p = s.place, q = p.den, D = denOf(s), what = q.rooms[q.step], n = p.frontier;
    if (what === "foe") return {type:"foe", key:R.pickFoe(D.enemies, n, d), errand:"room"};
    if (what === "fork") { s.ask = {id:"fork"}; return {type:"ask", id:"fork"}; }
    if (what === "chest") { s.ask = {id:D.chest}; return {type:"ask", id:D.chest}; }
    if (what === "end") {
      if (D.end.ask) { s.ask = {id:D.end.ask}; return {type:"ask", id:D.end.ask}; }
      if (D.end.foe) return {type:"foe", key:D.end.foe, errand:"end"};
      return {type:"hoard", done:D.end.hoard, hoard:finishDen(s, d)};
    }
    q.step++;
    return what === "loot" ? d.chance(.7) ? {type:"item", id:loot(n, d)} : {type:"coins", n:coins(n, D.rich, d)} : what === "trap" ? trap(s, n, d) : {type:"lore"};
  }
  const hoard = (n, d) => ({coins:Math.round(d.rnd(...E.hoard.coins) * R.growth(n)), items:Array.from({length:E.hoard.items}, () => loot(n, d))});
  function finishDen(s, d){ s.place.den.done = true; return hoard(s.place.frontier, d); }
  /* an enemy who stood for something has fallen: a room, the last room of a den or whatever barred the road */
  function won(s, errand, d){
    const p = s.place; if (!p || !errand) return null;
    if (errand === "room") { if (inside(s)) p.den.step++; return null; }
    if (errand === "end") { if (!inside(s) || p.den.done) return null; const D = denOf(s), h = finishDen(s, d), opened = !!D.opens && openGate(s); if (D.opens) p.help = true; return {done:D.end.done || null, hoard:h, opened}; }
    const w = (placeOf(s).ways || []).find(x => x.id === (errand === true ? "rat" : errand)); if (!w || !openGate(s)) return null;
    p.done[w.id] = 1; if (w.help) p.help = true; return {done:w.done, opened:true};
  }
  /* --- old hearths --- */
  const canAskHosts = s => free(s) && !threat(s) && !!s.place && !inside(s) && !!s.place.fire && s.place.fire.met && !s.place.fire.known;
  function askHosts(s){ if (!canAskHosts(s)) return false; s.ask = {id:"hearth_" + s.place.fire.kind}; return true; }
  function learnFire(s){
    const p = s.place, f = p && p.fire; if (!f || f.known) return null; f.known = true;
    const x = {id:s.fires.reduce((a, y) => Math.max(a, y.id), 0) + 1, kind:f.kind, name:f.name, frontier:p.frontier}; s.fires.push(x); return x;
  }
  const haven = s => s.loc === "haven" && s.fires.find(f => f.id === s.haven) || null;
  /* --- peaceful work at a ground: a hunt, herbs --- */
  const groundOf = (s, g) => s.place && !inside(s) && s.place[g] && s.place[g].seen ? s.place[g] : null;
  const grounds = s => SLOTS.filter(g => groundOf(s, g));
  /* [thing, how many, where it lies] */
  const held = s => SLOTS.flatMap(g => Object.entries((s.place && s.place[g] || {}).hold || {}).map(x => [...x, g]));
  /* how many things lie at the grounds and will be lost with the place */
  const kept = s => held(s).reduce((a, x) => a + x[1], 0);
  const canWork = (s, g) => free(s) && !threat(s) && !!groundOf(s, g) && s.place[g].left > 0;
  /* how long one may work here: what the stock allows, the last one is "until it is empty" */
  const spans = (s, g) => { const x = groundOf(s, g); return x && x.left > 0 ? [...workOf(g).picks.filter(n => n < x.left), x.left] : []; };
  function work(s, g, n, now){
    if (!SLOTS.includes(g) || !canWork(s, g) || !spans(s, g).includes(n)) return null;
    const step = workOf(g).step / speed(s); return s.act = {kind:GROUNDS[g].act, n, done:0, got:0, step, start:now, end:now + n * step};
  }
  /* the noise of a fight in the open drives part of the game away; herbs do not run */
  function scare(s){
    const g = groundOf(s, "glade"); if (!g || g.left <= 0 || s.act) return null;
    const n = Math.min(g.left, B.hunt.scare); g.left -= n; return {n, left:g.left};
  }
  const canHunt = s => canWork(s, "glade"), hunts = s => spans(s, "glade");
  /* every finished attempt is settled once, whether the game was open or not; it takes one from the stock even if it brings nothing */
  function attempts(s, now, d){
    const a = s.act, slot = slotOf(a), g = s.place[slot], {gives:id, luck} = workOf(slot), from = a.done; let got = 0;
    while (a.done < a.n && g.left > 0 && now >= a.start + (a.done + 1) * a.step) { a.done++; g.left--; if (luck >= 1 || d.chance(luck)) { got++; a.got++; g.hold[id] = (g.hold[id] || 0) + 1; } }
    if (a.done === from) return null;
    const over = a.done >= a.n || g.left <= 0; if (over) s.act = null;
    return {type:"ground", slot, tries:a.done - from, got, done:a.done, n:a.n, all:a.got, over, empty:g.left <= 0};
  }
  /* what was caught goes to the bag; what does not fit waits at its ground as it is */
  function collect(s){
    const out = {}; for (const [id, n, g] of held(s)) if (n > 0 && R.addItem(s, id, n)) { out[id] = (out[id] || 0) + n; delete s.place[g].hold[id]; }
    return out;
  }
  function cancel(s){
    if (!s.act || s.act.kind === "road") return false;
    s.act = null; return true;
  }
  const coins = (n, rich, d) => Math.round(d.rnd(4, 12) * R.growth(n) * (rich || 1));
  const trap = (s, n, d) => calm(s, "careful") && d.chance(B.calm.careful) ? {type:"spotted"} : {type:"trap", n:Math.round(d.rnd(4, 9) * R.growth(n))};
  function event(s, d){
    const P = placeOf(s), p = s.place, n = p.frontier;
    /* the place's own story opens the first exploration; after that the events repeat and never run dry */
    if (p.story && !p.done[p.story] && !(p.open && P.gate && ASKS[p.story].gate)) { p.done[p.story] = 1; s.ask = {id:p.story}; return {type:"ask", id:p.story}; }
    const {den, hearth, ask, ...w} = E.events, more = asks(P.asks, n).filter(a => !p.done[a]);
    w.foe += s.time === 3 ? E.nightFoe : 0; w.item *= P.rich || 1;
    if (p.den && !p.den.seen) w.den = den; if (p.fire && !p.fire.met) w.hearth = hearth; for (const g of SLOTS) { const k = w[g]; delete w[g]; if (p[g] && !p[g].seen) w[g] = k; } if (more.length) w.ask = ask;
    const type = pickBy(w, d);
    if (type === "foe") return {type, key:R.pickFoe(P.enemies, n, d)};
    if (type === "item") return {type, id:loot(n, d)};
    if (type === "coins") return {type, n:coins(n, P.rich, d)};
    if (type === "trap") return trap(s, n, d);
    if (type === "den") { p.den.seen = true; s.ask = {id:"den_" + p.den.id}; return {type:"ask", id:s.ask.id}; }
    if (type === "hearth") { p.fire.met = true; s.ask = {id:"hearth_" + p.fire.kind}; return {type:"ask", id:s.ask.id}; }
    if (SLOTS.includes(type)) { p[type].seen = true; return {type:"found", slot:type}; }
    if (type === "ask") { const id = d.pick(more); p.done[id] = 1; s.ask = {id}; return {type, id}; }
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
    if (inside(s)) return "inside";
    if (to.camp) return s.loc === "camp" ? "here" : null;
    if (to.fire) return !s.fires.some(f => f.id === to.fire) ? "closed" : s.loc === "haven" && s.haven === to.fire ? "here" : null;
    if (!(to.n >= 1 && to.n <= reach(s))) return "closed";
    /* in the field the lantern only leads back toward the fire */
    return s.place && to.n >= s.place.frontier ? "closer" : null;
  }
  function setOut(s, to, now, d){
    if (roadBlock(s, to)) return null;
    const known = to.fire && s.fires.find(f => f.id === to.fire), at = haven(s), T = E.road, home = !!(to.camp || to.fire), first = !home && !s.record;
    const from = s.place ? s.place.frontier : to.n || known && known.frontier || at && at.frontier || 1;
    const dur = (home ? T.home : first ? T.first : T.out) * 1000 / speed(s), many = first ? 0 : home ? d.rnd(...T.homeMeets) : d.rnd(...T.outMeets);
    const meets = Array.from({length:many}, (_, i) => ({at:Math.round(dur * (i + .25 + d.roll() * .5) / many), foe:d.chance(T.foe)}));
    leave(s, to.camp ? "home" : to.fire ? "fire" : "back");
    s.loc = "road"; s.inn = false; s.haven = 0;
    return s.act = {kind:"road", to:to.camp ? {camp:true} : to.fire ? {fire:to.fire} : {n:to.n}, from, dur, done:0, start:now, meets};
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
        if (m.foe) return {type:"meet", foe:R.pickFoe(PLACES.road.enemies, a.from, d), frontier:a.from};
        s.ask = {id:d.pick(asks(PLACES.road.asks, a.from)), frontier:a.from}; return {type:"meet", ask:s.ask.id};
      }
      if (gone < a.dur) return null;
      s.act = null;
      if (a.to.camp) { s.loc = "camp"; return {type:"home"}; }
      if (a.to.fire) { s.loc = "haven"; s.haven = a.to.fire; return {type:"haven"}; }
      return enter(s, a.to.n, d, s.record ? null : "meadow");
    }
    if (slotOf(a)) return attempts(s, now, d);
    if (now < a.end) return null;
    s.act = null;
    if (a.kind === "work") {
      const w = (placeOf(s).ways || []).find(x => x.id === a.what);
      if (w && w.caught && !d.chance(slip(s))) return {type:"caught", foe:w.caught[0], errand:w.caught[1], say:w.caught[2]};
      s.place.done[a.what] = 1; if (a.what === "kindle") return {type:"fire", fire:learnFire(s)};
      openGate(s); if (w.help) s.place.help = true; return {type:"work", done:w.done};
    }
    if (a.kind === "delve") return {...room(s, d), delved:true};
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
  /* --- talks: an option is [id, label, small print, effect], the effects are listed in data/asks.js --- */
  const askN = s => s.ask.frontier || (s.place ? s.place.frontier : 1);
  function meets(s, fx){
    const [k, id] = (fx.need || "").split(":");
    return !k || (k === "help" ? !!(s.place && s.place.help) : k === "sign" ? !!s.signs[id] : R.count(s, id) > 0);
  }
  /* what can be answered now: options nobody could know about are left out, those the hero cannot afford say so */
  function options(s){
    return s.ask ? ASKS[s.ask.id].options.filter(o => meets(s, o[3] || {}) || /^item/.test((o[3] || {}).need || "")).map(([id, label, small, fx = {}]) => {
      const cost = fx.pay ? price(s, fx.pay, askN(s)) : fx.buy ? fx.buy.price : 0, room = !fx.buy || R.room(s, fx.buy.id);
      return {id, label, small, cost, ok:meets(s, fx) && s.gold >= cost && room, fx};
    }) : [];
  }
  /* carries the choice out; what is left for the world to tell and to start (a fight, experience) comes back in the answer */
  function answer(s, opt, d){
    const q = s.ask, o = options(s).find(x => x.id === opt); if (!o || !o.ok) return null;
    const fx = o.fx, n = askN(s), p = s.place, out = {id:q.id, opt, say:fx.say, foe:fx.foe, hurt:fx.hurt, errand:fx.errand, rest:fx.rest, rumor:fx.rumor, kindle:fx.kindle, cost:o.cost};
    s.ask = fx.next ? {id:fx.next} : null; if (fx.next) return out;
    if (fx.lantern) s.lantern = true; s.gold -= o.cost; if (fx.give) R.takeItem(s, fx.give); if (fx.take) delete s.signs[fx.take];
    if (fx.sign) { out.sign = !s.signs[fx.sign] && fx.sign; s.signs[fx.sign] = 1; }
    if (fx.buy) { R.addItem(s, fx.buy.id); out.bought = fx.buy.id; }
    if (fx.xp) out.xp = Math.round(fx.xp * R.growth(n)); if (fx.coins) out.coins = Math.round(d.rnd(...fx.coins) * R.growth(n));
    if (fx.trick && d.chance(E.trick)) out.foe = fx.trick; else if (fx.item) out.item = loot(n, d);
    if (fx.risk && d.chance(fx.risk)) out.harm = Math.round(d.rnd(5, 10) * R.growth(n));
    if (!p) return out;
    if (fx.host) p.host = true; if (fx.help) p.help = true; if (fx.fire) out.fire = learnFire(s);
    if (fx.den && p.den && p.den.id === fx.den) p.den.seen = true;
    if (fx.inside && descend(s)) out.inside = true;
    if (inside(s) && fx.turn) p.den.rooms.splice(p.den.step, 1, ...fx.turn);
    if (inside(s) && q.id === denOf(s).chest) p.den.step++;
    if (fx.end && inside(s) && !p.den.done) { const h = finishDen(s, d); if (fx.hoard) out.hoard = h; out.ended = true; }
    if (fx.open) out.opened = openGate(s);
    return out;
  }
  const canGo = s => free(s) && !!s.place && !inside(s) && s.place.found && s.place.open;
  function goOn(s, d){
    if (!canGo(s)) return null;
    const n = s.place.frontier + 1; leave(s, "onward"); return enter(s, n, d);
  }
  /* defeat: carried back to the main camp; the record and the things worn stay */
  function fall(s){
    leave(s, "fell"); s.act = null; s.ask = null; s.loc = "camp"; s.haven = 0;
    const lost = Math.floor(s.gold * B.path.fallGold); s.gold -= lost; return lost;
  }

  /* --- the chest in the main camp --- */
  function store(s, i){
    const x = s.inv[i]; if (!x) return false;
    const same = s.chest.find(y => y.id === x.id && R.stacks(x.id)); if (!same && s.chest.length >= B.chest) return false;
    const n = x.n; s.inv.splice(i, 1); if (same) same.n += n; else s.chest.push({id:x.id, n}); return true;
  }
  function fetch(s, i){
    const x = s.chest[i]; if (!x || !R.addItem(s, x.id, x.n)) return false;
    s.chest.splice(i, 1); return true;
  }
  return {scare, KINDS, kinds, free, reach, hearths, hearthFor, enter, leave, threat, alarm, explore, ways, takeWay, toil, cancel, loot, inside, denOf, canDescend, descend, ascend, delve, won, hoard, canAskHosts, askHosts, learnFire, haven, options, roadBlock, setOut, onHold, walkOn, left, total, settle, news, openGate, answer, canGo, goOn, fall, store, fetch, SLOTS, workOf, slotOf, newGround, newGlade, groundText, groundOf, grounds, held, kept, canWork, spans, work, canHunt, hunts, collect};
}
if (typeof module === "object") module.exports = {makePath};
