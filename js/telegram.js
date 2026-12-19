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
    /* a tablet gets the whole screen instead of a small window in the middle */
    try { if (state.fullscreen !== false && tg.requestFullscreen && tg.isVersionAtLeast("8.0") && Math.min(screen.width, screen.height) >= 700) tg.requestFullscreen(); } catch (e) {}
    try { tg.onEvent && (tg.onEvent("deactivated", () => cloudPush(true)), tg.onEvent("activated", () => CLOUD.ready && cloudOwner())); } catch (e) {}
    const u = tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (!ONLINE && u && u.first_name && state.name === "Странник") { state.name = u.first_name; commit(); }
  };
  if (ONLINE) s.onerror = () => netWait("Не загрузилась часть Telegram. Проверьте связь и попробуйте снова.", "Ещё раз", () => location.reload());
  document.head.appendChild(s);
}
function haptic(kind){
  if (!state.haptics) return;
  try {
    const h = tg && tg.HapticFeedback;
    if (h) {
      if (kind === "hurt") h.notificationOccurred("error");
      else if (kind === "good") h.notificationOccurred("success");
      else h.impactOccurred(kind === "hit" ? "medium" : "light");
    } else if (navigator.vibrate) navigator.vibrate(kind === "hurt" ? 45 : 12);
  } catch {}
}
