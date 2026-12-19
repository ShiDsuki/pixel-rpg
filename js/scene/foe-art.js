"use strict";
/* ================= enemies: no pictures yet =================
   A plain frame with the creature's sign; the name of the missing picture ("stub" in data/content.js) is shown under
   the enemy's health and in the journal. */
const FOE_SIGN = {claw:"M60 250L85 170M95 255L112 165M130 250L142 172", other:"M68 246L132 174M132 246L68 174"};
function enemySVG(key){
  return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><rect x="30" y="130" width="140" height="160" fill="#2a241c" stroke="#b09a6a" stroke-width="8" stroke-dasharray="20 12"/><path d="${FOE_SIGN[ENEMIES[key].icon] || FOE_SIGN.other}" stroke="#d8c08a" stroke-width="12" stroke-linecap="round" fill="none"/></svg>`;
}
