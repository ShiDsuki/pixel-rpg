"use strict";
/* ================= state ================= */
/* the reworked game keeps its saves apart from the published one, on the device and in the cloud (CK in cloud.js) */
const SAVE_KEY = "rpg.next", OLD_SAVE_KEY = "ashpaths.v3"; /* the second one is the published game: read once, never written */
function freshState(){
  return {
    schema:SCHEMA, name:"Странник", level:1, xp:0, hp:100, mp:50, gold:127,
    equip:{head:"hood", chest:"leather", weapon:"rusty_sword"},
    inv:[{id:"hp_potion",n:3},{id:"ice_scroll",n:1},{id:"wood_shield",n:1},{id:"moon_amulet",n:1},{id:"bandage",n:2}],
    spells:["fire","heal"], skills:X.freshSkills(), sets:[null, null, null], up:{}, fight:null, ...pathFields(), ask:{id:"welcome"}, mode:"explore", enemy:null, sinceCamp:3,
    time:1, clock:0, wxAge:0, heroStyle:"pixel", quests:[], offers:[], qid:1,
    bossDone:false, view:"scene", logTab:"events", chat:[], weather:"overcast", haptics:true, sound:true, vol:.6, log:[]
  };
}
const BOOT_OWN = !!readSave(SAVE_KEY);
const BOOT = upgradeSave(readSave(SAVE_KEY) || readSave(OLD_SAVE_KEY), freshState); /* what this device had saved when the game opened (null = nothing here yet) */
let state = BOOT ? JSON.parse(JSON.stringify(BOOT)) : freshState();
if (!state.chat) { state.chat = state.log.filter(m => m.t === "chat"); state.log = state.log.filter(m => m.t !== "chat"); }
function readSave(key){ try { const s = JSON.parse(localStorage.getItem(key)); return s && s.equip ? s : null; } catch { return null; } }
function save(){
  if (CLOUD.adopting || CLOUD.kicked) return;
  state.log = state.log.slice(-60); state.chat = state.chat.slice(-60); state.savedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  cloudPush();
}
