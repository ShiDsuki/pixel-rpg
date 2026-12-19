"use strict";
/* ================= state ================= */
/* the reworked game keeps its saves apart from the published one, on the device and in the cloud (CK in cloud.js) */
const SAVE_KEY = "rpg.next", OLD_SAVE_KEY = "ashpaths.v3"; /* the second one is the published game: read once, never written */
const freshState = () => newHero(X.freshSkills());
const BOOT_OWN = !!readSave(SAVE_KEY);
const BOOT = upgradeSave(readSave(SAVE_KEY) || readSave(OLD_SAVE_KEY), freshState); /* what this device had saved when the game opened (null = nothing here yet) */
let state = BOOT ? JSON.parse(JSON.stringify(BOOT)) : freshState();
if (!state.chat) { state.chat = state.log.filter(m => m.t === "chat"); state.log = state.log.filter(m => m.t !== "chat"); }
function readSave(key){ try { const s = JSON.parse(localStorage.getItem(key)); return s && s.equip ? s : null; } catch { return null; } }
/* settings being tried on (ui/sheets.js): they are seen and heard at once, but never stand in the hero until applied */
let TRY = null;
const pref = k => TRY && k in TRY ? TRY[k] : state[k];
/* while a fight is being shown, the hero on the screen lags behind: what is saved is always the true one */
const heroNow = () => typeof LINK === "object" && LINK.next || state;
function save(){
  if (CLOUD.adopting || CLOUD.kicked) return;
  if (ONLINE) return prefsChanged(); /* the server keeps the hero */
  const h = heroNow();
  h.log = h.log.slice(-60); h.chat = state.chat = state.chat.slice(-60); h.savedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(h)); } catch {}
  cloudPush();
}
