"use strict";
/* ================= wiring ================= */
function decorate(root){
  root.querySelectorAll(".frame").forEach(f => {
    if (f.querySelector(":scope>.cn")) return;
    for (const c of ["tl","tr","bl","br"]) f.insertAdjacentHTML("beforeend", `<span class="cn ${c}"><svg><use href="#i-corner"/></svg></span>`);
  });
}
$("#actions").addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled || busy && b.dataset.act !== "take") return;
  const a = b.dataset.act;
  if (!/^(attack|guard|tech:)/.test(a)) snd("click");
  press(a);
});
$("#pouchBox").addEventListener("click", e => { const b = e.target.closest("[data-pouch]"), c = e.target.closest("[data-belt]"); if (b) showPouch(+b.dataset.pouch); else if (c) showPouch(+c.dataset.belt, true); });
$("#bagTabs").addEventListener("click", e => {
  const t = e.target.closest("[data-bag]"); if (t) { bagRes = t.dataset.bag === "1"; snd("click"); return renderBag(); }
  const b = e.target.closest("[data-sort]"); if (b && !b.disabled && !busy) send({k:"sort"});
});
$("#cells").addEventListener("click", e => { const c = e.target.closest("[data-inv]"); if (c) showInvItem(+c.dataset.inv); });
$("#stageHead").addEventListener("click", e => { if (e.target.closest("[data-prep]")) { snd("click"); showPrep(); } });
$("#figure").addEventListener("click", showLook);
document.querySelector(".doll").addEventListener("click", e => { const s = e.target.closest("[data-slot]"); if (s) showSlot(s.dataset.slot); });
$("#dockSheet").addEventListener("click", () => openHero("kit"));
document.querySelector(".ltabs").addEventListener("click", e => { const b = e.target.closest("[data-ltab]"); if (b) setLogTab(b.dataset.ltab); });
$("#settingsBtn").addEventListener("click", showSettings);
$("#mapBtn").addEventListener("click", () => { snd("click"); showLantern(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") backTarget()?.(); });
$("#arena").addEventListener("click", e => {
  if (!e.target.closest("[data-wx-info]")) return;
  const W = wx();
  openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon(W.icon)}</div><div><div class="kind">Погода · ${loc().name}</div><h3>${W.name}</h3></div></div><p>${W.desc}</p><p class="note">Время года: ${season().name}${state.seasonPick ? " (выбрано в настройках)" : ` · ещё ${seasonDaysLeft()} ${plural(seasonDaysLeft(), "день", "дня", "дней")}`}.</p><p class="note">Погода держится какое-то время: меняется не раньше чем через несколько исследований или при переходе в новое место.</p>`, []);
});
addEventListener("resize", () => { if ($("#bookOv")) renderBook(); });
addEventListener("resize", () => { bgKey = ""; WXFX.sig = null; ["#hero", "#heroBack", "#heroCamp", "#foeFig"].forEach(q => { const h = $(q); if (h) h._key = null; }); renderArena(); });
$("#journalBtn").addEventListener("click", () => openBook());
requestAnimationFrame(sideFrame);
requestAnimationFrame(wxFrame);

WORLD.init(state);
decorate(document);
initMobile();
if (ONLINE) { setBusy(true); renderLog(); commit(); netWait("Входим в игру…"); } else bootJourney();
initTelegram();
