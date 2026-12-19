"use strict";
/* ================= the line to the game server (only when SERVER_URL is set, see config.js) =================
   A command goes out with its own number and the revision of the hero it was meant for. If the answer is lost, the very
   same command is sent again: the server recognises the number and repeats the old answer instead of acting twice. */
const NET = {token:"", ready:false, skew:0, rtt:Infinity, rev:0, stash:null, chatAt:0, n:0, me:Math.random().toString(36).slice(2, 10) + Date.now().toString(36), prefs:"", prefT:0, cred:null, feeding:false};
const pause = ms => new Promise(r => setTimeout(r, ms));
const cmdId = () => NET.me + "-" + (++NET.n).toString(36).padStart(3, "0");
async function api(path, body, ms = 12000){
  const t0 = Date.now(), ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(SERVER_URL + "/api/" + path, {method:body ? "POST" : "GET", headers:{...(body ? {"Content-Type":"application/json"} : {}), ...(NET.token ? {Authorization:"Bearer " + NET.token} : {})}, body:body ? JSON.stringify(body) : undefined, signal:ctl.signal});
    const v = await r.json(), rtt = Date.now() - t0;
    if (v.now && body && rtt <= NET.rtt * 1.5) { NET.rtt = rtt; NET.skew = v.now + rtt / 2 - Date.now(); } /* timers follow the server's clock */
    return {v, status:r.status};
  } catch { return {v:{}, status:0}; } finally { clearTimeout(t); }
}
const lost = s => s === 0 || s === 429 || s >= 500;
/* asks until there is an answer */
async function insist(path, body){
  for (let i = 0; ; i++) {
    const r = await api(path, body); if (!lost(r.status)) { netBar(""); return r; }
    if (i) netBar(r.status === 0 ? "Нет связи. Действие отправится само, когда она вернётся." : "Сервер занят, пробуем ещё раз…");
    await pause(Math.min(8000, 500 * 2 ** i));
  }
}
function netBar(t){
  let b = $("#netBar"); if (!t) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("div"); b.id = "netBar"; b.setAttribute("role", "status"); $("#app").appendChild(b); } b.textContent = t;
}
function netNote(t){ netBar(t); setTimeout(() => { const b = $("#netBar"); if (b && b.textContent === t) b.remove(); }, 4000); }
/* the curtain over the game until the hero has come; with a button when the player has to do something */
function netWait(t, label, fn){
  let ov = $("#netOv"); if (!t) { if (ov) ov.remove(); return; }
  if (!ov) { ov = document.createElement("div"); ov.className = "overlay kick-ov"; ov.id = "netOv"; document.body.appendChild(ov); }
  ov.innerHTML = `<div class="frame sheet" role="alertdialog" aria-modal="true">${sheetHead("torch", "Сервер игры", "Вход")}<p>${t}</p>${label ? `<div class="row"><button class="btn primary" type="button"><span>${label}</span></button></div>` : ""}</div>`; decorate(ov);
  if (label) ov.querySelector("button").addEventListener("click", fn);
}

/* --- coming in --- */
function netBoot(){
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), name = new URLSearchParams(location.search).get("dev");
  NET.cred = tg && tg.initData ? {initData:tg.initData} : local ? {dev:name || "player"} : null;
  if (!NET.cred) return netWait("Эта игра открывается из Telegram: найдите бота и нажмите кнопку игры.");
  netLogin(true);
}
let loginWait = null;
const netLogin = first => loginWait = loginWait || comeIn(first).finally(() => { loginWait = null; });
async function comeIn(first){
  NET.token = ""; let r;
  for (let i = 0; ; i++) { r = await api("login", NET.cred); if (!lost(r.status)) break; if (i) netWait("Сервер пока не отвечает. Герой в безопасности, пробуем ещё раз…"); await pause(Math.min(8000, 700 * 2 ** i)); }
  if (r.status !== 200) { netWait("Telegram давно не подтверждал, что это вы. Закройте игру и откройте её заново из бота.", "Закрыть игру", () => { tg && tg.close ? tg.close() : location.reload(); }); throw new Error("login"); }
  NET.token = r.v.token;
  if (r.v.want) { netWait("Ищем вашего прежнего героя…"); r = await insist("start", {hero:await oldHero()}); }
  if (!first) return; /* a new pass for the same game: the waiting command goes on */
  const own = {view:state.view, logTab:state.logTab}; NET.rev = r.v.rev; state = Object.assign(r.v.state, own, {chat:[]}); NET.prefs = prefsSig();
  NET.ready = true; setBusy(false); netWait(""); bgKey = ""; renderLog(); sndApply(); commit(); netFeed();
}
/* the hero of the game without a server: from Telegram's cloud, or from this device */
async function oldHero(){
  const ask = K => new Promise(r => cloudRead((err, s) => r({err, s}), K));
  let best = BOOT; if (!cloudStore()) return best;
  for (const K of [CK, CK_OLD]) {
    let a; for (let i = 0; i < 4; i++) { a = await ask(K); if (!a.err) break; await pause(1500); }
    if (a.s) { best = K === CK || !best ? betterSave(best, upgradeSave(a.s, freshState)) : best; if (best) return best; }
  }
  return best;
}

/* --- commands --- */
async function netSend(cmd, done){
  if (!NET.ready) return; setBusy(true);
  const body = {id:cmdId(), rev:NET.rev, cmd}; let r;
  for (;;) { r = await insist("act", body); if (r.status !== 401) break; try { await netLogin(false); } catch { return; } }
  const v = r.v; setBusy(false);
  if (r.status === 409 && v.state) {
    takeOver(v.state, v.rev, v.moves); if (cmd.k !== "tick" && cmd.k !== "prefs") netNote("Герой уже сделал другое на другом вашем устройстве. Показываем, что сейчас."); return;
  }
  if (r.status !== 200) return done && done(false);
  NET.rev = Math.max(NET.rev, v.rev);
  receive(v, ok => { done && done(ok); });
}
/* the hero has moved on another device: play what happened there, or just show him as he is now if this screen is too far behind */
function takeOver(h, rev, moves){
  if (rev <= NET.rev) return; if (busy) { NET.stash = {state:h, rev, moves}; return; }
  /* only the moves this screen has not shown yet, and only if none of them is missing */
  let at = NET.rev; const cues = []; for (const m of moves || []) if (m.from === at) { cues.push(...m.cues); at = m.rev; }
  const live = at === rev && !document.hidden; NET.rev = rev;
  if (live) { closeSheet(); techOpen = false; return receive({ok:true, changed:true, state:h, cues}); }
  state = keepOwn(h); endTrip(); closeSheet(); techOpen = false; bgKey = ""; renderLog(); commit();
}
const prefsNow = () => Object.fromEntries(WORLD.PREF_KEYS.filter(k => state[k] !== undefined).map(k => [k, state[k]])), prefsSig = () => JSON.stringify(prefsNow());
function prefsChanged(){
  if (!NET.ready || prefsSig() === NET.prefs) return;
  clearTimeout(NET.prefT); NET.prefT = setTimeout(() => { if (busy) return prefsChanged(); NET.prefs = prefsSig(); send({k:"prefs", v:prefsNow()}); }, 1200);
}

/* --- news: the chat and the other devices; asleep while the game is hidden --- */
async function netFeed(){
  if (NET.feeding) return; NET.feeding = true;
  for (let bad = 0; NET.ready && !document.hidden; ) {
    const r = await api(`feed?after=${NET.chatAt}&rev=${NET.rev}`, null, 40000);
    if (r.status === 401) { try { await netLogin(false); } catch { break; } continue; }
    if (r.status !== 200) { await pause(Math.min(15000, 1000 * 2 ** bad++)); continue; }
    bad = 0; if (r.v.reset) { NET.chatAt = 0; continue; }
    if (r.v.chat) hearChat(r.v.chat); if (r.v.state) takeOver(r.v.state, r.v.rev, r.v.moves);
    if (NET.stash) await pause(600);
  }
  NET.feeding = false;
}
function hearChat(list){
  const first = !NET.chatAt, fresh = list.filter(m => m.id > NET.chatAt); if (!fresh.length) return;
  NET.chatAt = fresh[fresh.length - 1].id;
  const ms = fresh.map(m => ({t:"chat", h:m.h, who:m.who, me:m.me, at:m.at})); state.chat = [...state.chat, ...ms].slice(-60);
  if (first) renderLog(); else ms.forEach(appendMsg);
}
if (ONLINE) {
  document.addEventListener("visibilitychange", () => { if (!document.hidden) netFeed(); });
  addEventListener("online", () => netFeed());
}
