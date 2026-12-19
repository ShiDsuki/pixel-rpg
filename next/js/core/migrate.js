"use strict";
/* Brings any older save to the current shape. The save it is given is never changed; what has no certain meaning in the
   reworked game (steps into a land, lands opened) is not turned into a frontier record: everybody starts from frontier 1. */
const SCHEMA = 3;
const pathFields = () => ({record:0, lastFrontier:1, loc:"camp", place:null, places:0, act:null, ask:null, notes:[], chest:[], lantern:false});
function upgradeSave(old, fresh){
  if (!old || !old.equip) return null;
  const o = JSON.parse(JSON.stringify(old));
  if (o.schema >= SCHEMA) return o;
  const prep = fresh();
  /* the headsman's axe has become a two-handed weapon: the shield goes to the bag, or to the chest if the bag is full */
  if (o.equip.weapon === "war_axe" && o.equip.shield) { const x = {id:o.equip.shield, n:1}; delete o.equip.shield; (o.inv || []).length < 20 ? o.inv.push(x) : (o.chest = o.chest || []).push(x); }
  if (o.schema === 2) { /* the first stage of the rework: the road stays, preparation is added */
    Object.assign(o, {schema:SCHEMA, skills:prep.skills, sets:[null, null, null], up:{}});
    if (o.mode === "combat" && o.enemy) { Object.assign(o.enemy, {far:false, plan:"hit"}); o.fight = {cd:{}, used:{}, marks:{}, next:1, round:0}; }
    return o;
  }
  const s = {...prep, ...o, ...pathFields(), chest:o.chest || [], schema:SCHEMA, mode:"explore", enemy:null, defending:false, inn:false, sleeping:0, offers:[], view:"scene", lantern:true,
    from:{schema:o.schema || 0, savedAt:o.savedAt || 0, level:o.level}};
  s.hp = Math.max(1, o.hp || 0); /* a fight, a road or a sleep ends quietly at the main fire */
  for (const k of ["depth", "unlocked", "depthMax", "journey", "owes", "restAt", "restTo", "restHours"]) delete s[k];
  s.dropped = (o.quests || []).filter(q => !q.done).map(q => q.title); /* told once in the log, then forgotten */
  s.quests = (o.quests || []).filter(q => q.done); /* the board pays them at the first visit to the camp, once */
  return s;
}
if (typeof module === "object") module.exports = {SCHEMA, pathFields, upgradeSave};
