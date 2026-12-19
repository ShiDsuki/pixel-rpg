"use strict";
/* ================= enemy silhouettes (rim-lit, facing the hero) ================= */
const DK = "#0b080e";
function hooded(rim, o = {}){
  return `${o.staff ? `<path d="M44 300L48 72C40 62 44 50 54 52" fill="none" stroke="#2a2018" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="58" r="20" fill="${rim}" opacity=".2"/><circle cx="52" cy="58" r="6.5" fill="${rim}"/>` : ""}
  <path d="M100 38C80 38 70 56 70 78C70 90 72 98 66 108C48 128 42 200 34 300H166C158 200 152 128 134 108C128 98 130 90 130 78C130 56 120 38 100 38Z" fill="${DK}" stroke="${rim}" stroke-opacity=".75" stroke-width="1.5"/>
  ${o.hat ? `<path d="M58 64H142L114 54L124 2L86 52Z" fill="${DK}" stroke="${rim}" stroke-opacity=".75" stroke-width="1.5"/>` : ""}
  ${o.robe ? `<path d="M100 112V300M84 160L100 176L116 160" fill="none" stroke="${rim}" stroke-opacity=".35"/>` : ""}
  <path d="M100 56C91 56 87 65 87 75C87 86 93 94 100 94C107 94 113 86 113 75C113 65 109 56 100 56Z" fill="#000"/>
  <g class="eyes" fill="${rim}"><circle cx="94" cy="76" r="2"/><circle cx="106" cy="76" r="2"/></g>
  <path d="M72 128C58 146 48 160 34 166L38 178C54 174 68 164 80 148Z" fill="${DK}" stroke="${rim}" stroke-opacity=".6" stroke-width="1.5"/>
  ${o.knife ? `<path d="M33 170L6 154" stroke="#cfccd9" stroke-width="3.5" stroke-linecap="round"/><path d="M38 164L30 178" stroke="#6a5a48" stroke-width="3"/>` : ""}
  ${o.ember ? `<circle cx="34" cy="172" r="18" fill="#f0a050" opacity=".25"/><circle cx="34" cy="172" r="6" fill="#f6b46a"/>` : ""}`;
}
function armored(rim, lord){
  return `${lord ? `<path d="M64 104C48 160 38 240 26 300H174C162 240 152 160 136 104Z" fill="#120d17" stroke="${rim}" stroke-opacity=".5"/>` : ""}
  <path d="M76 196L70 300H96L100 214L104 300H130L124 196Z" fill="${DK}" stroke="${rim}" stroke-opacity=".7" stroke-width="1.5"/>
  <path d="M68 102H132L140 186L126 200H74L60 186Z" fill="#171410" stroke="${rim}" stroke-opacity=".8" stroke-width="1.5"/>
  <path d="M72 140H128M76 170H124M100 104V198" stroke="#2c2834"/>
  <path d="M142 122L152 172L140 176L130 128Z" fill="${DK}" stroke="${rim}" stroke-opacity=".6"/>
  <path d="M50 178L26 298" stroke="#a9a6b6" stroke-width="6" stroke-linecap="round"/><path d="M50 182L30 284" stroke="#e8e6ef" stroke-opacity=".5"/>
  <path d="M58 122L44 172L58 176L70 128Z" fill="${DK}" stroke="${rim}" stroke-opacity=".7" stroke-width="1.5"/>
  <path d="M34 174L66 182" stroke="#8a7350" stroke-width="4" stroke-linecap="round"/>
  <path d="M54 126C52 100 78 92 90 104L86 128ZM146 126C148 100 122 92 110 104L114 128Z" fill="#1c1823" stroke="${rim}" stroke-opacity=".8" stroke-width="1.5"/>
  <path d="M78 52C78 28 122 28 122 52V86C122 95 112 101 100 101C88 101 78 95 78 86Z" fill="#1c1823" stroke="${rim}" stroke-opacity=".8" stroke-width="1.5"/>
  <rect x="83" y="65" width="34" height="5" rx="2.5" fill="${rim}" class="eyes"/>
  <path d="M100 74V96" stroke="#2c2834" stroke-width="2"/>
  ${lord ? `<path d="M78 40L82 16L91 31L100 6L109 31L118 16L122 40Z" fill="${DK}" stroke="${rim}" stroke-width="2"/><circle cx="100" cy="30" r="3" fill="${rim}" class="flame"/>` : ""}`;
}
const ENEMY_ART = {
  bandit:{rim:"#c9433f", draw:r => hooded(r, {knife:1})},
  witch:{rim:"#72b393", draw:r => hooded(r, {staff:1, hat:1})},
  cultist:{rim:"#e0884a", draw:r => hooded(r, {ember:1, robe:1})},
  knight:{rim:"#c9433f", draw:r => armored(r)},
  lord:{rim:"#6fd6e0", draw:r => armored(r, true)},
  wolf:{rim:"#a497bd", draw:r => `<path d="M14 190L40 176L46 150L58 166L66 148L74 168C84 162 96 150 112 152L120 140L128 154L138 146L144 160C166 162 182 176 190 200L198 236L192 300H176L172 252C154 260 130 260 110 254L104 300H86L82 248C72 240 64 226 58 216L42 214L22 208L34 200Z" fill="${DK}" stroke="${r}" stroke-opacity=".8" stroke-width="1.5"/>
    <path d="M22 207L26 202L30 208L34 203L38 209" fill="none" stroke="#e8e1eb" stroke-width="1.3"/><circle cx="50" cy="183" r="2.4" fill="#e6c55a" class="eyes"/>`},
  ghoul:{rim:"#8aa86a", draw:r => `<path d="M112 86C92 84 80 100 82 120C62 126 50 146 46 172L32 226L22 248L34 246L36 256L44 244L52 250L56 230L68 190C72 212 74 244 70 300H152C154 250 152 202 160 172C170 150 152 118 142 112C142 98 130 88 112 86Z" fill="${DK}" stroke="${r}" stroke-opacity=".8" stroke-width="1.5"/>
    <g class="eyes" fill="#d8f0a0"><circle cx="98" cy="106" r="2.2"/><circle cx="111" cy="104" r="2.2"/></g><path d="M94 122L102 119L108 123L116 119" fill="none" stroke="${r}" stroke-opacity=".7"/>`},
  skeleton:{rim:"#d9ccb4", draw:r => `<path d="M50 300V40" stroke="#3a2c24" stroke-width="5"/><path d="M50 50C28 54 24 80 34 94L50 86ZM50 40V24" fill="#8d8a9a" stroke="#cfcbd8"/>
    <g stroke="${DK}" stroke-width="8" stroke-linecap="round" fill="none" opacity=".9"><path d="M100 96V196M76 104H124M76 104L64 140L52 150M124 104L134 146L130 180M90 204L86 250L88 296M110 204L114 250L112 296"/></g>
    <g stroke="${r}" stroke-linecap="round" fill="none">
      <path d="M100 96V196" stroke-width="5"/><path d="M76 104H124" stroke-width="4"/>
      <path d="M100 112C82 112 78 124 82 130M100 112C118 112 122 124 118 130M100 126C84 126 80 138 84 142M100 126C116 126 120 138 116 142M100 140C88 140 86 150 88 152M100 140C112 140 114 150 112 152" stroke-width="3"/>
      <path d="M76 104L64 140L52 150M124 104L134 146L130 180" stroke-width="3.5"/>
      <path d="M84 196C90 206 110 206 116 196Z" stroke-width="3"/>
      <path d="M90 204L86 250L88 296M110 204L114 250L112 296" stroke-width="4"/></g>
    <path d="M100 52a20 20 0 0 0-20 20c0 8 4 13 8 15v8h24v-8c4-2 8-7 8-15a20 20 0 0 0-20-20z" fill="${r}"/>
    <circle cx="92" cy="72" r="5" fill="${DK}"/><circle cx="108" cy="72" r="5" fill="${DK}"/>
    <g class="eyes" fill="#e0483f"><circle cx="92" cy="72" r="1.6"/><circle cx="108" cy="72" r="1.6"/></g><path d="M94 90V95M100 90V95M106 90V95" stroke="${DK}" stroke-width="1.5"/>`},
  spider:{rim:"#c0a6e0", draw:r => {
    const L = [[96,220,60,170,30,240],[98,228,50,200,16,272],[104,234,66,240,44,300],[112,236,94,264,84,300],[134,214,164,160,194,230],[136,224,176,196,198,266],[128,234,164,240,178,300],[120,236,136,264,142,300]].map(([a,b,c,d,e,f]) => `M${a} ${b}L${c} ${d}L${e} ${f}`).join("");
    return `<path d="${L}" fill="none" stroke="${DK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="${L}" fill="none" stroke="${r}" stroke-opacity=".55" stroke-width="1.5"/>
    <ellipse cx="132" cy="204" rx="42" ry="33" fill="${DK}" stroke="${r}" stroke-opacity=".8" stroke-width="1.5"/><path d="M118 190l14 10 14-10M122 214l10 7 10-7" fill="none" stroke="${r}" stroke-opacity=".45"/>
    <ellipse cx="100" cy="230" rx="21" ry="17" fill="${DK}" stroke="${r}" stroke-opacity=".8" stroke-width="1.5"/>
    <g class="eyes" fill="#e0504a"><circle cx="88" cy="225" r="2.4"/><circle cx="96" cy="222" r="2.4"/><circle cx="90" cy="232" r="1.6"/><circle cx="98" cy="230" r="1.6"/></g><path d="M84 240l-4 10M93 243l-1 10" stroke="${r}" stroke-width="2"/>`;
  }},
  wraith:{rim:"#9aa8f0", float:1, draw:r => `<defs><linearGradient id="wrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8cdf5" stop-opacity=".38"/><stop offset="1" stop-color="#c8cdf5" stop-opacity="0"/></linearGradient></defs>
    <path d="M100 40C84 40 76 56 78 74C66 90 60 120 62 150C50 170 40 200 46 230C52 250 40 270 50 290C58 276 66 290 74 300C80 284 92 290 100 300C108 288 120 286 128 298C134 280 146 284 152 290C158 266 150 240 156 220C162 190 150 160 140 150C142 120 136 90 122 74C124 56 116 40 100 40Z" fill="url(#wrG)" stroke="${r}" stroke-opacity=".6"/>
    <path d="M86 122C66 132 46 132 22 122" stroke="#c8cdf5" stroke-opacity=".45" stroke-width="8" stroke-linecap="round" fill="none"/>
    <ellipse cx="100" cy="72" rx="10" ry="13" fill="${DK}" fill-opacity=".85"/><g class="eyes" fill="#dfe4ff"><circle cx="96" cy="70" r="1.8"/><circle cx="104" cy="70" r="1.8"/></g>`},
};
/* no picture yet: a plain frame with the creature's sign and its name in the asset list (scene.assets.json) */
const foeStub = b => ({rim:"#8a7a58", draw:() => `<rect x="30" y="130" width="140" height="160" fill="#2a241c" stroke="#b09a6a" stroke-width="8" stroke-dasharray="20 12"/><path d="M60 250L85 170M95 255L112 165M130 250L142 172" stroke="#d8c08a" stroke-width="12" stroke-linecap="round" fill="none"/>`});
function enemyArt(key){
  const b = ENEMIES[key], a = ENEMY_ART[b.art || key] || foeStub(b);
  return {rim:b.rim || a.rim, float:a.float, draw:a.draw};
}
function enemySVG(key){
  const a = enemyArt(key);
  return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${a.draw(a.rim)}</svg>`;
}
