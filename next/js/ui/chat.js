"use strict";
/* ================= chat ================= */
function botSay(text, delay){
  setTimeout(() => { say("chat", text, {who:pick(BOTS)}); save(); }, delay);
}
$("#say").addEventListener("submit", e => {
  e.preventDefault();
  const inp = $("#sayInput"), t = inp.value.trim(); if (!t) return;
  inp.value = "";
  say("chat", t, {who:state.name, me:true}); save();
  const low = t.toLowerCase();
  if (/прив|здрав|хай|ку\b|добр/.test(low)) botSay(pick(BOT_GREET), rnd(1200, 2600));
  else if (t.includes("?")) botSay(pick(BOT_ASK), rnd(1500, 3200));
  else if (chance(.35)) botSay(pick(BOT_ANY), rnd(1500, 3500));
});
setInterval(() => { if (!document.hidden && chance(.35)) { say("chat", pick(BOT_AMBIENT), {who:pick(BOTS)}); save(); } }, 30000);
