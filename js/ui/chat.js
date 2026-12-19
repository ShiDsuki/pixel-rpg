"use strict";
/* ================= chat ================= */
function botSay(text, delay){
  setTimeout(() => { say("chat", text, {who:pick(BOTS)}); save(); }, delay);
}
/* with a server the chat is real: the message comes back with the news like everybody else's */
async function sayOnline(t, inp){
  if (!NET.ready) { inp.value = t; return; }
  const r = await api("chat", {id:cmdId(), text:t}); if (r.status === 200) return;
  if (!inp.value) inp.value = t;
  netNote(r.status === 429 ? "Не так быстро: дайте сказать остальным." : "Сообщение не ушло. Попробуйте ещё раз.");
}
$("#say").addEventListener("submit", e => {
  e.preventDefault();
  const inp = $("#sayInput"), t = inp.value.trim(); if (!t) return;
  inp.value = "";
  if (ONLINE) return sayOnline(t, inp);
  say("chat", t, {who:state.name, me:true}); save();
  const low = t.toLowerCase();
  if (/прив|здрав|хай|ку\b|добр/.test(low)) botSay(pick(BOT_GREET), rnd(1200, 2600));
  else if (t.includes("?")) botSay(pick(BOT_ASK), rnd(1500, 3200));
  else if (chance(.35)) botSay(pick(BOT_ANY), rnd(1500, 3500));
});
if (!ONLINE) setInterval(() => { if (!document.hidden && chance(.35)) { say("chat", pick(BOT_AMBIENT), {who:pick(BOTS)}); save(); } }, 30000);
