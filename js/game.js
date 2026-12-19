"use strict";
/* ================= buttons that open something; every other button is a command of core/world.js with the same name ================= */
const ACTIONS = {
  rest(){ showRest("camp"); }, room(){ showRest("inn"); }, fire(){ showRest("main"); }, lodging(){ showRest("haven"); },
  lantern(){ showLantern(); }, board(){ showBoard(true); }, shop(){ showShop(); },
  chest(){ showChest(); }, smith(){ showSmith(); }, prep(){ showPrep(); },
};
function press(a){
  const [k, id] = a.split(":");
  if (k === "tech" || k === "use") return send({k, id});
  if (k === "way") return send({k, id});
  if (k === "answer") return send({k, opt:id});
  if (ACTIONS[k]) return ACTIONS[k]();
  if (WORLD.COMMANDS.includes(k)) send({k});
}
