"use strict";
/* ================= telegram ================= */
let tg = null;
function initTelegram(){
  const inTg = /tgWebApp/.test(location.hash + location.search) || window.TelegramWebviewProxy;
  if (!inTg) { if (ONLINE) netBoot(); return; }
  const s = document.createElement("script");
  s.src = "https://telegram.org/js/telegram-web-app.js";
  s.onload = () => {
    tg = window.Telegram && window.Telegram.WebApp; if (!tg) return ONLINE && netBoot();
    try { tg.ready(); tg.expand(); tg.setHeaderColor("#0f0d0b"); tg.setBackgroundColor("#0f0d0b"); tg.onEvent && tg.onEvent("viewportChanged", e => { if (e && e.isStateStable) { bgKey = ""; WXFX.sig = null; renderArena(); } }); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch {}
    /* Telegram can minimise the Mini App without hiding the page: pause sound then */
    try { tg.onEvent && (tg.onEvent("deactivated", () => SND.ctx && SND.ctx.suspend()), tg.onEvent("activated", () => sndResume())); } catch (e) {}
    ONLINE ? netBoot() : cloudPull();
    backButton();
    /* a tablet gets the whole screen instead of a small window in the middle */
    try {
      if (tg.requestFullscreen && tg.isVersionAtLeast("8.0")) {
        const pick = fullPick(), tablet = Math.min(screen.width, screen.height) >= 700;
        if (pick === false) { if (tg.isFullscreen) tg.exitFullscreen(); }
        else if ((pick || tablet) && !tg.isFullscreen) tg.requestFullscreen();
      }
    } catch (e) {}
    try { tg.onEvent && (tg.onEvent("deactivated", () => cloudPush(true)), tg.onEvent("activated", () => CLOUD.ready && cloudOwner())); } catch (e) {}
    const u = tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (!ONLINE && u && u.first_name && state.name === "Странник") { state.name = u.first_name; commit(); }
  };
  if (ONLINE) s.onerror = () => netWait("Не загрузилась часть Telegram. Проверьте связь и попробуйте снова.", "Ещё раз", () => location.reload());
  document.head.appendChild(s);
}
/* the phone's "back" closes what is open over the game: an entry of the journal, a window, the character */
function backTarget(){
  const page = document.querySelector("#bookOv [data-jback]"); if (page) return () => page.click();
  if (document.querySelector("#bookOv, #ov")) return requestSheetClose;
  if (state.view === "sheet") return () => { state.view = "scene"; commit(); };
  return null;
}
function backButton(){
  const b = tg && tg.BackButton; if (!b || !b.show) return;
  let on = null; const sync = () => { const want = !!backTarget(); if (want !== on) { on = want; want ? b.show() : b.hide(); } };
  b.onClick(() => { const go = backTarget(); if (go) go(); sync(); });
  const o = new MutationObserver(sync); o.observe($("#overlayRoot"), {childList:true, subtree:true}); o.observe($("#app"), {attributes:true, attributeFilter:["class"]});
  sync();
}
/* the player's own choice of the full screen, kept on this device; null = as the bot opens it */
function fullPick(v){
  try { if (v !== undefined) localStorage.setItem("rpg-full", v ? "1" : "0"); const s = localStorage.getItem("rpg-full"); return s === null ? null : s === "1"; } catch (e) { return null; }
}
function haptic(kind, sample){
  if (!state.haptics && !sample) return;
  try {
    const h = tg && tg.HapticFeedback;
    if (h) {
      if (kind === "hurt") h.notificationOccurred("error");
      else if (kind === "good") h.notificationOccurred("success");
      else h.impactOccurred(kind === "hit" ? "medium" : "light");
    } else if (navigator.vibrate) navigator.vibrate(kind === "hurt" ? 45 : 12);
  } catch {}
}
