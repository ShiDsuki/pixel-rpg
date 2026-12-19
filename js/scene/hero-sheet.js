"use strict";
/* ================= hero sprite: "Tiny Characters" pack (24×24 frames, facing right as drawn), recoloured at runtime =================
   source colours → roles: hood 152,132,118 / 88,69,64; steel 135,152,177 / 87,87,114; body 36,34,42 (interior pixels = cloak, edge = outline) */
const TC = {
  bw_idle:{n:4, uri:"assets/hero/bw_idle.png"},
  bw_run:{n:6, uri:"assets/hero/bw_run.png"},
  bw_attack:{n:10, uri:"assets/hero/bw_attack.png"},
  bw_hit:{n:5, uri:"assets/hero/bw_hit.png"},
  ss_idle:{n:4, uri:"assets/hero/ss_idle.png"},
  ss_run:{n:6, uri:"assets/hero/ss_run.png"},
  ss_attack:{n:10, uri:"assets/hero/ss_attack.png"},
  ss_hit:{n:4, uri:"assets/hero/ss_hit.png"},
  th_idle:{n:4, uri:"assets/hero/th_idle.png"},
  th_run:{n:6, uri:"assets/hero/th_run.png"},
  th_attack:{n:10, uri:"assets/hero/th_attack.png"},
  th_hit:{n:5, uri:"assets/hero/th_hit.png"},
  nw_idle:{n:4, uri:"assets/hero/nw_idle.png"},
  nw_run:{n:6, uri:"assets/hero/nw_run.png"},
  nw_attack:{n:5, uri:"assets/hero/nw_attack.png"},
  nw_hit:{n:5, uri:"assets/hero/nw_hit.png"},
  death:{n:5, uri:"assets/hero/death.png"}};
const LOOK_HOOD = [["Глина", "#988476"], ["Мох", "#7a8a5a"], ["Кровь", "#9a4a42"], ["Сумерки", "#6a6a9a"], ["Снег", "#c8c4c0"], ["Охра", "#b08a4a"]];
const LOOK_CLOAK = [["Тьма", "#24222a"], ["Бордо", "#4a2028"], ["Хвоя", "#243a2c"], ["Индиго", "#262a4a"], ["Камень", "#4a4646"]];
const STEEL = {rusty_sword:"#9a6a4a", iron_sword:"#8798b1", bone_dagger:"#d8ccb0", war_axe:"#a0a4b0"};
const tcSet = () => { const e = state.equip, v = e.weapon && ITEMS[e.weapon].vis; return !v ? "nw" : v === "bow" ? "bw" : v !== "axe" && e.shield ? "ss" : "th"; };
/* bow wood per weapon: the pack draws the bow and string in one pale colour */
const BOWC = {hunting_bow:"#c89a62", yew_bow:"#d8c09a"};
const TC_SRC = {}; let tcCache = {}, tcCacheN = 0;
function tcStrip(anim, lit, set){
  const key = anim === "death" ? "death" : (set || tcSet()) + "_" + anim, L = state.look || {};
  const hood = L.hood || LOOK_HOOD[0][1], cloak = L.cloak || LOOK_CLOAK[0][1], steel = STEEL[state.equip.weapon] || "#8798b1";
  const ck = [key, hood, cloak, steel, state.equip.shield || "", lit ? bgKey : ""].join("|");
  if (tcCache[ck]) return tcCache[ck];
  let img = TC_SRC[key];
  if (!img) { img = TC_SRC[key] = new Image(); img.onload = () => { const h = $("#figure"); if (h) h._key = null; renderDoll(); }; img.src = TC[key].uri; }
  if (!img.complete || !img.naturalWidth) return null;
  const W = img.naturalWidth, c = document.createElement("canvas"); c.width = W; c.height = 24;
  const x = c.getContext("2d"); x.drawImage(img, 0, 0);
  const im = x.getImageData(0, 0, W, 24), d = im.data, src = new Uint8ClampedArray(d);
  const sh = (h, k) => hx(h).map(v => v * k);
  const map = {"152,132,118":hx(hood), "88,69,64":sh(hood, .58), "135,152,177":hx(steel), "87,87,114":sh(steel, .64)};
  if (key.startsWith("bw_") && BOWC[state.equip.weapon]) map["234,226,226"] = hx(BOWC[state.equip.weapon]);
  /* the pack paints blade and shield in the same steel: the shield is the one big steel block in a frame */
  const SHC = key.startsWith("ss_") && {wood_shield:["#9a7448", "#5e3e26"], tower_shield:["#aeb0bc", "#5e5c6c"]}[state.equip.shield];
  const shieldPx = SHC ? new Uint8Array(W * 24) : null;
  if (shieldPx) {
    const isSt = p => src[p * 4 + 3] && ((src[p * 4] === 135 && src[p * 4 + 1] === 152 && src[p * 4 + 2] === 177) || (src[p * 4] === 87 && src[p * 4 + 1] === 87 && src[p * 4 + 2] === 114));
    const seen = new Uint8Array(W * 24);
    for (let p = 0; p < W * 24; p++) {
      if (seen[p] || !isSt(p)) continue;
      const f0 = Math.floor((p % W) / 24) * 24, stack = [p], comp = []; seen[p] = 1;
      while (stack.length) {
        const q = stack.pop(), qx = q % W, qy = (q / W) | 0; comp.push(q);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = qx + dx, ny = qy + dy; if (nx < f0 || nx >= f0 + 24 || ny < 0 || ny >= 24) continue;
          const nn = ny * W + nx; if (!seen[nn] && isSt(nn)) { seen[nn] = 1; stack.push(nn); }
        }
      }
      if (comp.length >= 12) comp.forEach(q => { shieldPx[q] = 1; });
    }
  }
  const mul = lit && SIDE.S ? SIDE.S.c("#ffffff").match(/\d+/g).map(v => v / 255) : [1, 1, 1];
  const solid = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < 24 && src[(Y * W + X) * 4 + 3] === 255;
  for (let y = 0; y < 24; y++) for (let X = 0; X < W; X++) {
    const i = (y * W + X) * 4; if (!src[i + 3]) continue;
    const k = src[i] + "," + src[i + 1] + "," + src[i + 2];
    let col = shieldPx && shieldPx[y * W + X] ? hx(k === "135,152,177" ? SHC[0] : SHC[1]) : map[k];
    if (!col && k === "36,34,42" && src[i + 3] === 255 && solid(X - 1, y) && solid(X + 1, y) && solid(X, y - 1) && solid(X, y + 1)) col = hx(cloak);
    col = col || [src[i], src[i + 1], src[i + 2]];
    if (src[i + 3] === 255) for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, col[j] * mul[j]);
  }
  x.putImageData(im, 0, 0);
  if (++tcCacheN > 80) { tcCache = {}; tcCacheN = 0; }
  return tcCache[ck] = c;
}
function showLook(){
  const cur = state.look || {};
  const sw = (list, kind) => `<div class="swatches">${list.map(([n, c]) => `<button class="sw${(cur[kind] || list[0][1]) === c ? " on" : ""}" data-${kind}="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join("")}</div>`;
  openSheet(`<div class="sheet-head"><div class="sheet-icon">${icon("hood")}</div><div><div class="kind">${esc(state.name)}</div><h3>Внешний вид</h3></div></div>
    <div class="look-lbl">Капюшон</div>${sw(LOOK_HOOD, "hood")}<div class="look-lbl">Плащ</div>${sw(LOOK_CLOAK, "cloak")}
    <p class="note">Цвет клинка зависит от оружия в руках: ржавый, железный, костяной.</p>`, [{label:"Готово", fn:() => {}}]);
  $("#ov").addEventListener("click", ev => {
    const b = ev.target.closest(".sw"); if (!b) return;
    state.look = {...(state.look || {}), ...(b.dataset.hood ? {hood:b.dataset.hood} : {cloak:b.dataset.cloak})};
    b.parentNode.querySelectorAll(".sw").forEach(q => q.classList.toggle("on", q === b));
    save(); renderDoll(true);
  });
}
