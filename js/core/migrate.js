"use strict";
/* A new hero and older saves.
   Brings any older save to the current shape. The save it is given is never changed; what has no certain meaning in the
   reworked game (steps into a land, lands opened) is not turned into a frontier record: everybody starts from frontier 1. */
const SCHEMA = 4;
/* what the game had before the rework and has no more */
const GONE = {foes:["witch", "skeleton", "ghoul", "cultist", "knight", "wraith", "snow_wolf", "frost_ghoul", "frozen_knight", "spider", "blind_ghoul", "convict", "bone_flail", "lord"], ach:["far", "lord"], weather:["still", "gravecold", "wisps", "bloodmoon"]};
function forget(o){
  for (const k of GONE.foes) { if (o.seen) delete o.seen[k]; if (o.kills) delete o.kills[k]; }
  for (const k of GONE.ach) if (o.ach) delete o.ach[k];
  if (GONE.weather.includes(o.weather)) o.weather = "overcast";
  delete o.bossDone; delete o.dropped; return o;
}
const pathFields = () => ({record:0, lastFrontier:1, loc:"camp", place:null, places:0, act:null, ask:null, notes:[], chest:[], lantern:false, fires:[], haven:0, signs:{}});
const newHero = skills => ({
  schema:SCHEMA, name:"Странник", level:1, xp:0, hp:100, mp:50, gold:127,
  equip:{head:"hood", chest:"leather", weapon:"rusty_sword"},
  inv:[{id:"hp_potion",n:3},{id:"ice_scroll",n:1},{id:"wood_shield",n:1},{id:"moon_amulet",n:1},{id:"bandage",n:2}],
  spells:["fire","heal"], skills, sets:[null, null, null], up:{}, fight:null, ...pathFields(), ask:{id:"welcome"}, mode:"explore", enemy:null, sinceCamp:3,
  time:1, clock:0, wxAge:0, heroStyle:"pixel", quests:[], offers:[], qid:1,
  view:"scene", logTab:"events", chat:[], weather:"overcast", haptics:true, sound:true, vol:.6, log:[]
});
function upgradeSave(old, fresh){
  if (!old || !old.equip) return null;
  const o = JSON.parse(JSON.stringify(old));
  if (o.schema >= SCHEMA) return o;
  if (o.schema === 3) { /* the second and third stages: only the leftovers of the old game go */
    forget(o); o.schema = SCHEMA; if (!o.from) return o;
    const mine = q => q.loc === "meadow" || q.loc === "village";
    o.qdone = (o.qdone || []).filter(mine); o.quests = (o.quests || []).filter(mine); o.log = []; o.chat = []; o.from.told = false; return o;
  }
  const prep = fresh();
  /* the headsman's axe has become a two-handed weapon: the shield goes to the bag, or to the chest if the bag is full */
  if (o.equip.weapon === "war_axe" && o.equip.shield) { const x = {id:o.equip.shield, n:1}; delete o.equip.shield; (o.inv || []).length < 20 ? o.inv.push(x) : (o.chest = o.chest || []).push(x); }
  if (o.schema === 2) { /* the first stage of the rework: the road stays, preparation is added */
    Object.assign(o, {schema:SCHEMA, skills:prep.skills, sets:[null, null, null], up:{}});
    if (o.mode === "combat" && o.enemy) { Object.assign(o.enemy, {far:false, plan:"hit"}); o.fight = {cd:{}, used:{}, marks:{}, next:1, round:0}; }
    return forget(o);
  }
  const s = {...prep, ...o, ...pathFields(), chest:o.chest || [], schema:SCHEMA, mode:"explore", enemy:null, defending:false, inn:false, sleeping:0, offers:[], view:"scene", lantern:true,
    from:{schema:o.schema || 0, savedAt:o.savedAt || 0, level:o.level}};
  s.hp = Math.max(1, o.hp || 0); /* a fight, a road or a sleep ends quietly at the main fire */
  for (const k of ["depth", "unlocked", "depthMax", "journey", "owes", "restAt", "restTo", "restHours"]) delete s[k];
  /* finished errands are paid as one at the first visit to the camp; their names, the log and the chat stay behind */
  const done = (o.quests || []).filter(q => q.done), sum = k => done.reduce((a, q) => a + (q[k] || 0), 0);
  s.quests = done.length ? [{id:0, type:"explore", loc:"meadow", n:1, have:1, done:true, gold:sum("gold"), xp:sum("xp"), title:"Расчёт со Смотрителем", desc:"Смотритель расплатился за всё, что вы уже сделали."}] : [];
  s.qdone = []; s.log = []; s.chat = []; forget(s);
  return s;
}
if (typeof module === "object") module.exports = {SCHEMA, pathFields, newHero, upgradeSave};
