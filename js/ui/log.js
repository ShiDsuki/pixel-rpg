"use strict";
/* ================= log ================= */
function say(t, h, extra){ const m = {t, h, at:Date.now(), ...(extra || {})}; (t === "chat" ? state.chat : state.log).push(m); appendMsg(m); }
/* the log keeps to its last line when its height or the font changes, unless the player scrolled up */
const STICK = {"#log":true, "#chatLog":true};
function logStick(){
  for (const sel in STICK) {
    const l = $(sel), down = () => { if (STICK[sel]) l.scrollTop = l.scrollHeight; }, free = () => STICK[sel] = false;
    l.addEventListener("touchmove", free, {passive:true}); l.addEventListener("wheel", free, {passive:true}); l.addEventListener("pointerdown", free);
    l.addEventListener("scroll", () => { if (l.scrollHeight - l.scrollTop - l.clientHeight < 8) STICK[sel] = true; }, {passive:true});
    if (window.ResizeObserver) new ResizeObserver(down).observe(l);
    if (document.fonts) document.fonts.ready.then(down);
  }
}
logStick();
for (const id of ["#log", "#chatLog"]) {
  const open = ev => { const a = ev.target.closest("[data-skill]"); if (!a) return false; ev.preventDefault(); snd("click"); showSkill(a.dataset.skill); return true; };
  $(id).addEventListener("click", open); $(id).addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") open(ev); });
}
const UI = {unread:{events:0, chat:0}};
const refs = (html, chat) => skillRefs(html, X.SKILLS, chat);
/* real time of a message by the clock of this device; of another day with its date. Messages from before the update have none */
function msgTime(at){
  if (!at) return ""; const d = new Date(at), two = n => String(n).padStart(2, "0"), t = two(d.getHours()) + ":" + two(d.getMinutes()), day = two(d.getDate()) + "." + two(d.getMonth() + 1);
  return `<time class="at" datetime="${d.toISOString()}">${d.toDateString() === new Date().toDateString() ? t : day + " " + t}</time>`;
}
function msgHTML(m){
  if (m.t === "title") return `<div class="msg title ${m.mood || ""}">${icon(m.icon || "swords")}<span>${refs(m.h)}</span>${msgTime(m.at)}</div>`;
  if (m.t === "chat") return `<div class="msg chat${m.me ? " me" : ""}">${msgTime(m.at)}<span class="who">${esc(m.who)}:</span> ${refs(esc(m.h), true)}</div>`;
  return `<div class="msg ${m.t}">${msgTime(m.at)}${refs(m.h)}</div>`;
}
function appendMsg(m){
  const tab = m.t === "chat" ? "chat" : "events", log = $(tab === "chat" ? "#chatLog" : "#log");
  const key = "#" + log.id;
  const reading = !STICK[key] && log.scrollHeight - log.scrollTop - log.clientHeight > 8;
  log.insertAdjacentHTML("beforeend", msgHTML(m));
  while (log.children.length > 80) log.firstElementChild.remove();
  if (!reading || m.me) {
    STICK[key] = true;
    requestAnimationFrame(() => { if (STICK[key]) log.scrollTop = log.scrollHeight; });
  }
  requestAnimationFrame(syncEnd);
  if ((state.logTab || "events") !== tab && !m.me) { UI.unread[tab]++; renderLtabs(); }
}
function renderLog(){
  for (const [sel, list] of [["#log", state.log], ["#chatLog", state.chat]]) {
    const log = $(sel);
    log.innerHTML = list.map(msgHTML).join("");
    log.querySelectorAll(".msg").forEach(el => el.style.animation = "none");
    log.scrollTop = log.scrollHeight;
  }
  renderLtabs();
}
function renderLtabs(){
  const t = state.logTab || "events";
  document.querySelectorAll(".ltab").forEach(b => {
    const k = b.dataset.ltab, on = k === t, n = UI.unread[k], i = b.querySelector("i");
    b.setAttribute("aria-selected", String(on)); i.textContent = n > 9 ? "9+" : n; i.classList.toggle("on", !on && n > 0);
  });
  $("#log").hidden = t !== "events"; $("#stageHead").hidden = t !== "events";
  $("#chatLog").hidden = t !== "chat"; $("#say").hidden = t !== "chat";
  const app = $("#app"); if (app.classList.contains("chatting") !== (t === "chat")) { app.classList.toggle("chatting", t === "chat"); bgKey = ""; renderArena(); }
}
function setLogTab(t){
  state.logTab = t; UI.unread[t] = 0; renderLtabs();
  const l = $(t === "chat" ? "#chatLog" : "#log"); STICK["#" + l.id] = true; l.scrollTop = l.scrollHeight; syncEnd(); fitScene(); save();
}
