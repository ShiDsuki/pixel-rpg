"use strict";
/* ================= wanderer sprites (drawn as SVG, rasterized to pixel canvases) ================= */
const CLOAK = "#7a4422", CLOAK_D = "#4e2c16", CLOAK_L = "#a2622e", CLOTH = "#2a2520";
function backSVG(){
  const e = state.equip, steel = "#b4b0bc", boot = e.feet ? "#4a362a" : "#2a221c";
  const w = e.weapon && ITEMS[e.weapon].vis;
  const weapon = w === "bow" ? `<path d="M110 92Q150 130 128 190" fill="none" stroke="#8a5a32" stroke-width="5" stroke-linecap="round"/><path d="M110 92L128 190" stroke="#e6dccb" stroke-width="1.2"/>`
    : w === "axe" ? `<path d="M134 168L150 258" stroke="#5a4230" stroke-width="5" stroke-linecap="round"/><path d="M146 236c10-2 16 8 14 18-8-1-14-6-14-18z" fill="${steel}"/>`
    : w ? `<path d="M136 172L${w === "dagger" ? "146 216" : "154 258"}" stroke="${steel}" stroke-width="5" stroke-linecap="round"/><path d="M127 168L144 174" stroke="#8a7350" stroke-width="4" stroke-linecap="round"/>` : "";
  const shield = e.shield ? `<path d="M82 118H118V146C118 161 109 169 100 174C91 169 82 161 82 146Z" fill="${e.shield === "tower_shield" ? "#4a4852" : "#5a3e28"}" stroke="${e.shield === "tower_shield" ? steel : "#8a6a48"}" stroke-width="3"/><circle cx="100" cy="142" r="5" fill="#8a8690"/>` : "";
  const helm = e.head === "iron_helm" ? `<path d="M80 74C80 50 120 50 120 74Z" fill="#8d8a98" stroke="#c9c6d4" stroke-width="2"/>` : "";
  return `<svg viewBox="0 0 200 300">
  <ellipse cx="100" cy="268" rx="46" ry="7" fill="#000" fill-opacity=".4"/>
  <path fill="${CLOTH}" d="M86 200L82 262H95L98 204ZM114 200L117 252H105L102 204Z"/>
  <path fill="${boot}" d="M80 250H96V268H78ZM104 242H119V258H103Z"/>
  ${weapon}
  <path fill="${CLOTH}" d="M70 112C64 132 62 150 64 170L73 171C73 152 75 134 80 118ZM130 112C136 132 138 150 136 168L127 169C127 150 125 134 120 118Z"/>
  <circle cx="68" cy="174" r="5.5" fill="${e.hands ? "#5a4232" : "#3a2f26"}"/><circle cx="132" cy="172" r="5.5" fill="${e.hands ? "#5a4232" : "#3a2f26"}"/>
  <path fill="${CLOAK}" d="M74 94C66 130 60 180 56 238C70 246 88 238 100 244C114 238 136 250 160 238C152 186 140 128 126 94Z"/>
  <path d="M88 112L80 236M104 114L104 240M118 112L134 238" stroke="${CLOAK_D}" stroke-width="4" fill="none"/>
  <path d="M126 96C140 128 152 186 160 238" stroke="${CLOAK_L}" stroke-width="3" fill="none"/>
  <rect x="73" y="95" width="54" height="16" rx="8" fill="#6e5c3e"/><path d="M88 95V111M112 95V111" stroke="#3a2c1c" stroke-width="3"/>
  ${shield}
  <path fill="${CLOAK}" d="M100 46C86 46 79 58 79 72C79 84 82 92 76 98H124C118 92 121 84 121 72C121 58 114 46 100 46Z"/>
  <path d="M100 48C96 60 96 80 100 98" stroke="${CLOAK_D}" stroke-width="3" fill="none"/><path d="M116 56C121 66 121 84 124 98" stroke="${CLOAK_L}" stroke-width="2" fill="none"/>
  ${helm}
</svg>`;
}
function campSVG(){
  const e = state.equip, boot = e.feet ? "#4a362a" : "#2a221c";
  return `<svg viewBox="0 0 200 300">
  <rect x="34" y="236" width="104" height="18" rx="9" fill="#4a3424"/><path d="M40 244H132" stroke="#3a2818" stroke-width="2"/>
  ${e.weapon ? `<path d="M26 252L46 150" stroke="#b4b0bc" stroke-width="5" stroke-linecap="round"/><path d="M38 160L54 166" stroke="#8a7350" stroke-width="4"/>` : ""}
  ${e.shield ? `<ellipse cx="44" cy="226" rx="16" ry="20" fill="#5a3e28" stroke="#8a6a48" stroke-width="3"/>` : ""}
  <path fill="${CLOTH}" d="M104 200L142 194L154 240H140L134 212L106 222Z"/>
  <path fill="${boot}" d="M138 232H160V248H136Z"/>
  <path fill="${CLOAK}" d="M70 150C60 172 56 210 54 240H132C130 214 122 186 112 162C108 148 98 140 88 142Z"/>
  <path d="M82 160L72 238M98 158L104 238" stroke="${CLOAK_D}" stroke-width="4" fill="none"/>
  <path d="M112 162C122 186 130 214 132 240" stroke="#e0903a" stroke-width="3" fill="none" stroke-opacity=".8"/>
  <path fill="${CLOTH}" d="M100 172L132 192L127 200L96 186Z"/><circle cx="133" cy="196" r="5.5" fill="#5a4232"/>
  <path fill="${CLOAK}" d="M92 104C78 104 70 116 72 130C72 142 76 150 72 158H114C110 146 114 138 112 126C110 112 104 104 92 104Z"/>
  <path fill="#120e0b" d="M104 118C110 124 112 136 108 146H98C100 136 100 126 104 118Z"/>
  <path d="M110 118C114 128 114 142 112 152" stroke="#e0903a" stroke-width="2.5" fill="none" stroke-opacity=".8"/>
</svg>`;
}

/* rasterize an SVG into a host's canvas at the scene's art-pixel scale */
function sprite(host, svg){
  if (!host) return;
  const {px} = artSize(), r = host.getBoundingClientRect();
  if (!px || !r.width) return;
  const w = Math.max(6, Math.round(r.width / px)), h = Math.max(6, Math.round(r.height / px)), key = w + "x" + h + svg;
  if (host._key === key) return;
  host._key = key;
  let c = host.querySelector("canvas");
  if (!c) { c = document.createElement("canvas"); host.appendChild(c); }
  const img = new Image();
  img.onload = () => {
    if (host._key !== key) return;
    c.width = w; c.height = h;
    const x = c.getContext("2d"), s = Math.min(w / 200, h / 300);
    x.clearRect(0, 0, w, h);
    x.drawImage(img, Math.round((w - 200 * s) / 2), Math.round(h - 300 * s), Math.round(200 * s), Math.round(300 * s));
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" '));
}
