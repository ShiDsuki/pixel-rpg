"use strict";
/* ================= one way in: every move of the player is a command, sent here =================
   Without a server the command is carried out by core/world.js on this device; with a server the same file runs there
   (net.js). Either way the answer is the new hero and a list of cues, which are played and then the hero is put in place. */
const LINK = {next:null, hush:0};
let busy = false; /* a command is on its way or being shown: the buttons wait */
const setBusy = on => { busy = on; $("#actions").classList.toggle("busy", on); };
const clock = () => Date.now() + (ONLINE ? NET.skew : 0);

/* done(ok) is called when everything has been shown; ok = false if the command was refused */
function send(cmd, done){
  if (busy || CLOUD.adopting || CLOUD.kicked) return;
  if (ONLINE) return netSend(cmd, done);
  receive(WORLD.act(JSON.parse(JSON.stringify(state)), cmd, clock(), dice), done);
}
function receive(r, done){
  if (!r.changed) return done && done(false);
  LINK.next = keepOwn(r.state); save();
  playCues(r.cues, () => { state = keepOwn(LINK.next); LINK.next = null; commit(); done && done(r.ok); });
}
/* what belongs to this screen and not to the game */
function keepOwn(h){
  for (const k of ["view", "logTab", "chat", ...WORLD.PREF_KEYS]) if (state[k] !== undefined) h[k] = state[k];
  h.fires = h.fires || []; h.signs = h.signs || {}; /* a server started before stage 4 does not send them */
  return h;
}
/* a sheet is drawn again after its button has worked, unless the player has closed it meanwhile */
const again = fn => { const ov = $("#ov"); return () => { if (ov && $("#ov") === ov) fn(); }; };

/* the clock: what has come due (a finished walk, an hour of sleep) is asked for with a "tick" */
function beatClock(){
  const s = state, a = s.act, now = clock();
  if (busy || CLOUD.adopting || CLOUD.kicked || ONLINE && !NET.ready) return;
  if (ONLINE && NET.stash) { const x = NET.stash; NET.stash = null; return takeOver(x.state, x.rev, x.moves); }
  if (performance.now() >= LINK.hush && WORLD.due(s, now)) { LINK.hush = performance.now() + (ONLINE ? 900 : 0); return send({k:"tick"}); }
  if (napping()) napTick();
  if (WORLD.raid(s)) { const el = $("#selfLeft"); if (el) el.textContent = selfLeft(); }
  if (!a || P.onHold(s)) return;
  if (a.kind !== "work" && !working() && performance.now() >= WALK.until) heroWalkFor(Math.max(1, P.left(s, now)));
  const el = $("#actLeft"), bar = el && el.closest(".trip"); if (el) el.textContent = actLeft(P.left(s, now));
  if (bar) bar.style.setProperty("--trip", tripShare(P.left(s, now), P.total(s)));
}
setInterval(beatClock, 250);
setInterval(() => { if (state.restUntil && !busy) renderArena(); }, 20000);

/* opening the game: greets a new hero, settles what came due while it was closed */
function bootJourney(){
  if (ONLINE) return;
  state = WORLD.open(JSON.parse(JSON.stringify(state)), clock(), dice).state;
  renderLog(); commit();
}
