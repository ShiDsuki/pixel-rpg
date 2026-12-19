"use strict";
/* ================= paper doll figure ================= */
function figureSVG(bare){
  const p = bare ? "a" : "d";
  const e = state.equip, w = e.weapon && ITEMS[e.weapon].vis;
  const steel = "#a9a6b6", edge = "#3e3226";
  let weapon = "";
  if (w === "sword") weapon = `<path d="M136 182L158 276" stroke="${steel}" stroke-width="4.5" stroke-linecap="round"/><path d="M137 186L156 268" stroke="#e6e3ee" stroke-width="1" stroke-opacity=".6"/><path d="M126 178L146 186" stroke="#8a7350" stroke-width="3.5" stroke-linecap="round"/><path d="M133 168L136 180" stroke="#3a2c24" stroke-width="4" stroke-linecap="round"/><circle cx="132.5" cy="166" r="3" fill="#8a7350"/>`;
  if (w === "dagger") weapon = `<path d="M136 182L147 226" stroke="#d9ccb4" stroke-width="4" stroke-linecap="round"/><path d="M128 179L144 185" stroke="#d9ccb4" stroke-width="3" stroke-linecap="round"/><circle cx="133" cy="170" r="2.6" fill="#d9ccb4"/>`;
  if (w === "bow") weapon = `<path d="M146 146Q182 206 146 266" fill="none" stroke="#8a5a32" stroke-width="5" stroke-linecap="round"/><path d="M146 146V266" stroke="#e6dccb" stroke-width="1.2"/>`;
  if (w === "axe") weapon = `<path d="M128 150L150 268" stroke="#5a4230" stroke-width="4" stroke-linecap="round"/><path d="M128 150c-12-6-14-22-6-32 4 9 12 12 22 11-2 10-8 18-16 21z" fill="${steel}" stroke="#d6d3e0" stroke-width=".8"/>`;
  const shield = e.shield ? (e.shield === "tower_shield"
      ? `<path d="M38 138H82V170C82 190 70 200 60 206 50 200 38 190 38 170Z" fill="#3b3844" stroke="${steel}" stroke-width="2"/><path d="M60 140V204M40 160H80" stroke="${steel}" stroke-opacity=".5"/>`
      : `<path d="M40 140H80V166C80 186 69 196 60 202 51 196 40 186 40 166Z" fill="#4a3426" stroke="#8a6a48" stroke-width="2"/><path d="M53 141V198M67 141V198" stroke="#2c1f17" stroke-width="1.2"/><circle cx="60" cy="166" r="6" fill="#6e6670" stroke="#a9a6b6"/>`) : "";
  const chest = e.chest === "chainmail"
      ? `<path d="M76 96C70 100 66 108 66 118L70 165L130 165L134 118C134 108 130 100 124 96Z" fill="url(#${p}chain)"/>`
      : e.chest === "leather" ? `<path d="M80 100L122 160M120 100L106 120" stroke="#5a4232" stroke-width="5" stroke-linecap="round"/>` : "";
  const helm = e.head === "iron_helm" ? `<path d="M80 72C82 50 118 50 120 72" fill="none" stroke="${steel}" stroke-width="4"/><path d="M100 52V82" stroke="${steel}" stroke-width="3"/>` : "";
  const hand = e.hands ? "#5a4232" : "#3a2f26";
  const boot = e.feet ? "#4a362a" : "#2a221c";
  const amulet = e.amulet ? `<path d="M88 100Q100 116 112 100" fill="none" stroke="#9aa0c8" stroke-width=".8"/><path d="M100 110l4 5-4 6-4-6z" fill="#8f93f0"/><circle cx="100" cy="115" r="9" fill="#8f93f0" fill-opacity=".18"/>` : "";
  const ring = e.ring ? `<circle cx="135" cy="181" r="2" fill="#e05a50"/>` : "";
  return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Ваш персонаж">
  <defs>
    <radialGradient id="${p}halo"><stop offset="0" stop-color="#8a6a3a" stop-opacity=".55"/><stop offset="1" stop-color="#8a6a3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="${p}capeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4422"/><stop offset="1" stop-color="#3a2212"/></linearGradient>
    <linearGradient id="${p}bodyG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3430"/><stop offset="1" stop-color="#211d1a"/></linearGradient>
    <pattern id="${p}chain" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#3c3a46"/><circle cx="2.5" cy="2.5" r="1.6" fill="none" stroke="#8d8a9a" stroke-width=".7"/></pattern>
  </defs>
  ${bare ? `<ellipse cx="100" cy="266" rx="58" ry="7" fill="#000" fill-opacity=".55"/>` : `
  <circle cx="100" cy="84" r="80" fill="url(#${p}halo)"/>
  <circle cx="100" cy="84" r="58" fill="none" stroke="#6e5a3e" stroke-opacity=".55"/>
  <circle cx="100" cy="84" r="51" fill="none" stroke="#6e5a3e" stroke-opacity=".35" stroke-dasharray="2 5"/>
  <path d="M100 18V30M100 138V150M34 84H46M154 84H166M53 37L61 45M147 37L139 45" stroke="#6e5a3e" stroke-opacity=".5"/>
  <path fill="#2a241c" d="M4 300V252L11 234L18 252V300ZM20 300V264L25 252L30 264V300ZM168 300V246L176 224L184 246V300ZM186 300V260L191 248L196 260V300Z"/>
  <path fill="#1f1a14" stroke="#3e3428" d="M22 300C32 276 56 266 80 263C95 261 110 261 124 263C148 266 168 276 180 300Z"/>`}
  <path fill="url(#${p}capeG)" stroke="${edge}" d="M72 90C60 122 52 172 46 238C58 246 70 240 80 250L100 232L120 250C130 240 142 246 154 238C148 172 140 122 128 90Z"/>
  <path fill="${boot}" stroke="${edge}" d="M82 242H97L98 264H76C76 256 79 248 82 242Z"/>
  <path fill="${boot}" stroke="${edge}" d="M118 242H103L102 264H124C124 256 121 248 118 242Z"/>
  <path fill="#24201c" stroke="${edge}" d="M88 196L84 246H97L99 198ZM112 196L116 246H103L101 198Z"/>
  <path fill="url(#${p}bodyG)" stroke="${edge}" d="M76 96C70 100 66 108 66 118L70 165L86 170L88 200H112L114 170L130 165L134 118C134 108 130 100 124 96Z"/>
  ${chest}
  <rect x="85" y="160" width="30" height="7" fill="#2a2018" stroke="#5a4232"/><rect x="96" y="159" width="8" height="9" fill="none" stroke="#a08a5c"/>
  ${amulet}
  <path fill="#2a2520" stroke="${edge}" d="M68 110C61 130 59 152 61 174L72 176C72 154 74 134 79 118Z"/>
  <path fill="#2a2520" stroke="${edge}" d="M132 110C139 130 141 152 139 174L128 176C128 154 126 134 121 118Z"/>
  ${weapon}
  <circle cx="66.5" cy="179" r="5.5" fill="${hand}" stroke="${edge}"/><circle cx="133.5" cy="179" r="5.5" fill="${hand}" stroke="${edge}"/>${ring}
  ${shield}
  <path fill="#6a3a1e" stroke="${edge}" d="M100 40C85 40 77 53 77 70C77 81 79 89 74 98L126 98C121 89 123 81 123 70C123 53 115 40 100 40Z"/>
  <path fill="#0a080d" d="M100 55C92 55 88.5 63 88.5 72C88.5 82 93.5 89 100 89C106.5 89 111.5 82 111.5 72C111.5 63 108 55 100 55Z"/>
  <g class="eyes" fill="#e0b070"><circle cx="95.5" cy="73" r="1.3"/><circle cx="104.5" cy="73" r="1.3"/></g>
  ${helm}
</svg>`;
}

/* character sheet: the same wanderer seen from the front, 20×24, with the equipped weapon and shield */
const H20_FRONT = [
"....................",
"....o..........o....",
"...oCo........oCo...",
"...oCCo......oCCo...",
"...oCCCooooooCCCo...",
"..oCCCCCCCCCCCCCCo..",
"..oCCCCKKKKKKCCCCo..",
"..oCCKKKKKKKKKKCCo..",
"..oCCKKEKKKKEKKCCo..",
"..oCCKKKKKKKKKKCCo..",
"..ocCCCKKKKKKCCCco..",
".ooFFFfFFFFFFfFFFoo.",
"oRoFfFFFFfFFFFFfFoRo",
"oRofFFfFFFFfFFFFfoRo",
"oPocCCCpCCCCpCCCcoPo",
"oPocCCCpCCCCpCCCcoPo",
".oofCcCpCCCCpCCcfoo.",
"..ofocCCCCCCCCCcofo.",
"...o.ocCCCCCCCCco.o.",
".....ocCCCCCCCCcooLo",
".....occCCCCCCccoYYo",
"......oTTo..oTTo.oLo",
"......oTTo..oTTo....",
".....oBBBo..oBBBo...",];
function renderDoll(force){
  const host = $("#figure"); if (!host) return;
  const L = state.look || {}, key = [tcSet(), L.hood, L.cloak, state.equip.weapon].join("|");
  if (!force && host._key === key && host.querySelector("canvas")) return;
  const strip = tcStrip("idle", false); if (!strip) { host._key = null; return; }
  host._key = key;
  const c = document.createElement("canvas"); c.width = 24; c.height = 20; c.getContext("2d").drawImage(strip, 0, 0, 24, 20, 0, 0, 24, 20);
  host.replaceChildren(c); host.title = "Внешний вид";
}
