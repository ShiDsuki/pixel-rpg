"use strict";
/* ================= pixel enemies for the side road (face left, feet on the last row) ================= */
const FOE16 = {
  bandit:{glow:"", pal:{"o": "#1a1214", "h": "#5a4a3a", "H": "#7a6450", "K": "#2a1e1a", "S": "#c89a7a", "E": "#f0e0c0", "M": "#8a2a24", "b": "#3a2a1c", "W": "#c4c0ce", "T": "#3e3430", "B": "#241a14", "n": "#9a8a7a"}, rows:[
"......oooo......",
".....oHhhho.....",
"....oHhhhhho....",
"....oKShhhho....",
"....oEShhhho....",
"....oMMMhhho....",
".....oMMhho.....",
"....oHhhhhhho...",
"...oHhhhhhhhho..",
"..oSoHbbbbbhho..",
".oWo.ohhhhhhho..",
".oWo.oHhhhhhho..",
"..o..ohhhhhhho..",
".....oHhhhhhhho.",
".....ohohhhohho.",
"......oTToTTo...",
"......oTo.oTo...",
".....oBBo.oBBo.."]},
  wolf:{glow:"E", pal:{"o": "#1a1214", "G": "#6a6a74", "g": "#3e3e48", "L": "#8a8a94", "E": "#f0c040", "W": "#ece6da"}, rows:[
"........................",
"...o.o..................",
"..oGoGo.................",
".oLGGGGo....ooooooooo.oo",
"oLEGGGGGooooLLLLLLLLLoLo",
"oGGGGGGGGGGGGGGGGGGGGGGo",
"ooogGGGGGGGGGGGGGGGGGGo.",
".oWWogGGGGGGGGGGGGGGGgo.",
"..oo.ogGGGGGggggGGGGgo..",
".....ogGgooooooogGgGo...",
".....oGgo.......oGgGo...",
".....oGo........oGooGo..",
"....oGGo.......oGGooGGo.",
"....ooo........ooo..ooo."]},
  skeleton:{glow:"R", pal:{"o": "#1a1214", "B": "#d8d0b8", "k": "#8a8270", "K": "#1a1214", "R": "#e04030", "S": "#6a4a30", "W": "#9a8e80"}, rows:[
".....ooooo......",
"....oBBBBBo.....",
"....oRBKBBo.....",
"....oBBBBBo.....",
".....okBkBo.....",
"......oBBo......",
"....ooBBBBoo....",
"...oBokBkBoBo...",
"..oSoBkBkBoBo...",
".oWooBkBkBo.Bo..",
".oWo.okBBko.Bo..",
".oWo..oBBo..oo..",
".oWo..oBkBo.....",
"..o..oBooBo.....",
".....oBo.oBo....",
".....oBo.oBo....",
"....oBBo.oBBo..."]},
  ghoul:{glow:"E", pal:{"o": "#1a1214", "G": "#7a8a6a", "g": "#4a5a42", "E": "#e04030", "W": "#e8e4d8", "C": "#d8d0b8", "r": "#3a2a24"}, rows:[
"..................",
".......oooo.......",
"......oGGGGoo.....",
".....oGEGGGGGoo...",
"....oGGGGGGGGGGo..",
"...oWWoGGGGGGGGGo.",
"...ooooGgGGGGGGGo.",
"......oGggGGrrGGo.",
".....oGo.oGrrrGgo.",
"....oGo..oGrrGGgo.",
"...oCo...oGgoGGgo.",
"...oCCo..oGgooGgo.",
"..........oGo.oGo.",
".........oGGo.oGGo",
".........ooo..ooo."]},
  witch:{glow:"GE", pal:{"o": "#1a1214", "H": "#2e2a3a", "S": "#8aa070", "E": "#f0e060", "N": "#6a8050", "R": "#3e4a3a", "r": "#2a3428", "W": "#6a4a30", "G": "#9fe8a0"}, rows:[
"........o.......",
".......oHo......",
"......oHHo......",
".....oHHHo......",
"....oHHHHHo.....",
"..ooooooooooo...",
"....oSSHHHo.....",
"....oESHHHo.....",
"...oNSSHHHo.....",
".oGo.oSHHo......",
".oWooRRRRRo.....",
".oWoSRRRRRRo....",
".oWooRRRRRRRo...",
".oWo.oRRRRRRo...",
".oWo.oRRrRRRo...",
".oWo.oRRRRRRRo..",
".oWo.oRrRRrRRo..",
"..o...ooooooo..."]},
  cultist:{glow:"EF", pal:{"o": "#1a1214", "H": "#3a1e22", "h": "#52282c", "K": "#120a0c", "E": "#ff7a30", "r": "#a03a28", "F": "#ffb040"}, rows:[
".....oooo.......",
"....ohHHHo......",
"...ohHHHHHo.....",
"...oKKHHHHo.....",
"...oEKHHHHo.....",
"...oKKHHHHo.....",
"....ohHHHo......",
"...ohHHHHHo.....",
"..ohHrrrHHHo....",
".oFohHHrHHHHo...",
".oFFohHrHHHHo...",
"..oooHHrHHHHo...",
"....ohHrHHHHo...",
"....ohHrHHHHHo..",
"....ohHrHHHHHo..",
"...ohHHrHHHHHHo.",
"...oooooooooooo."]},
  knight:{glow:"", pal:{"o": "#1a1214", "M": "#4a4656", "m": "#6a6678", "V": "#0e0a0e", "P": "#8a2a2a", "A": "#5a566a", "a": "#3a3646", "S": "#3a3442", "s": "#8a8070", "W": "#c4c0ce", "G": "#b08a4a", "C": "#3a2a1c"}, rows:[
"......ooooo.......",
".....omMMMMoPP....",
"....omMMMMMMoP....",
"....oVVVMMMMo.....",
"....omMMMMMMo.....",
".....oMMMMMo......",
"...ooAAAAAAaoo....",
"..oAomAAAAAaoso...",
".oWoAmAAAAAaoSso..",
".oWoAmAAAAAaoSso..",
".oWooAAAAAAaoSso..",
".oWo.oAAAAAo.oso..",
".oGo.oCCCCCo..o...",
"..o..oaAoAao......",
".....oMo.oMo......",
".....oMo.oMo......",
"....oMMo.oMMo....."]},
  lord:{glow:"RY", pal:{"o": "#1a1214", "Y": "#e0b84a", "M": "#2a2632", "m": "#4a4656", "R": "#ff4a3a", "A": "#3a3646", "a": "#56526a", "C": "#5a1a1e", "c": "#3a0e12", "S": "#b8b4c2", "G": "#b08a4a"}, rows:[
"........o.o.o...........",
"........oYoYo...........",
".......oYYYYYo..........",
"......ooooooooo.........",
"......omMMMMMMo.........",
"......oRRMMMMMoo........",
"......omMMMMMMoCo.......",
".......oMMMMMoCCco......",
".....ooaAAAAAAoCCco.....",
"....oaAoaAAAAAAoCCco....",
"...oaAoaAAAAAAAAoCCco...",
"..oSoaAAAAAAAAAAoCCco...",
"..oSoaAAAAYAAAAAoCCCco..",
"..oSooaAAAAAAAAAoCCCco..",
"..oSo.oaAAAAAAAoCCCCco..",
"..oSo.oaAAAAAAAoCCCCco..",
"..oSo.oGGGGGGGGoCCCCco..",
"..oSo.oaAAAAAAAoCCCCCco.",
"..oSo.oaAAoAAAAoCCCCCco.",
"..oSo.oaAAooAAAoCCCCCco.",
"..oGo.oaAo.oAAAooooooo..",
".oGGGo.oaAo.oAAAo.......",
"...o..oaAo..oAAo........",
"......oMMo..oMMo........",
".....oMMMo.oMMMo........"]},
  spider:{glow:"R", pal:{"o": "#1a1214", "B": "#2e2636", "b": "#4a3e56", "R": "#e0504a", "L": "#3a3046"}, rows:[
"............oooooo......",
"..........ooBBBBBBoo....",
"..oo....ooBBBbBBbBBBo...",
".oLLo..oBBBbbBbbBBBBBo..",
"oL..oLoBBBBbbbbBBBBBBo..",
"o...oLooBBBBbbBBBBBBo.oo",
"...oRRoBoBBBBBBBBBBoLLLo",
"..oBRBBoLoooBBBBBoooL..o",
"..oBBBoLo.oLoooooLo.oL.o",
"...oooLo..oLo...oLo..oLo",
"....oLo..oLo.....oLo..oo",
"...oLo...oLo......oLo...",
"..oLo...oLo........oLo..",
"..oo....oo..........oo.."]},
  wraith:{glow:"E", pal:{"o": "#2a2e44", "H": "#2a2e3a", "F": "#c8d4e0", "E": "#6ae0f0", "D": "#9aa8c0", "d": "#6a7890"}, rows:[
".....oooo.......",
"....oHHHHo......",
"...oHFFHHHo.....",
"...oHEFHHHHo....",
"...oHFFHHHHo....",
"...oHHHHHHHo....",
"....oDDDHHHHo...",
"...oDDDDDHHHo...",
"..oDDDDDDDHHo...",
".oFoDDDDDDDHHo..",
".oFoDDDDDDDDHo..",
"..ooDDDDDDDDDo..",
"...oDDDDDDDDDo..",
"...oDDDDDDDDDDo.",
"....oDDDDDDDDDo.",
"....oDdDDdDDdDo.",
".....oDo.oDo.oo.",
"......o...o....."]}};
const FOE16_TINT = {
  snow_wolf:{"G": "#d8dce8", "g": "#9aa4b8", "L": "#f0f2f8", "E": "#7ac8f0"},
  frost_ghoul:{"G": "#9ab8cc", "g": "#5a7890", "E": "#7ad8ff"},
  blind_ghoul:{"G": "#a8a888", "g": "#6a6a54", "E": "#e8e8d8"},
  frozen_knight:{"M": "#7a98b0", "m": "#a8c4d8", "A": "#8aa8c0", "a": "#5a7890", "P": "#d8f0ff", "S": "#6a88a0"},
  deserter:{"M": "#6a5a4a", "m": "#8a7a62", "A": "#7a6a52", "a": "#4e4232", "P": "#a08040", "S": "#5a4a36"},
  convict:{"h": "#6a6458", "H": "#8a8270", "M": "#4a4640", "W": "#8a8a92"}};
const FOE16_FLOAT = {wraith:1};
/* draws the enemy into its DOM host at art resolution, so CSS hit/freeze/dissolve animations keep working */
function foePixel(host, key){
  if (ENEMIES[key].sheet) return foeSheet(host, key);
  const b = ENEMIES[key], base = b.art || key, spec = FOE16[base], {W, H, px} = artSize();
  if (!host || !spec || !px) return false;
  const rows = spec.rows, w = rows[0].length, h = rows.length, k = [key, bgKey, px].join("|");
  if (host._key !== k) {
    host._key = k;
    const pal = {...spec.pal, ...(FOE16_TINT[key] || {})}, S = SIDE.S;
    let c = host.querySelector("canvas"); if (!c) { c = document.createElement("canvas"); host.appendChild(c); }
    c.width = w; c.height = h; c.classList.remove("sm");
    const x = c.getContext("2d");
    rows.forEach((row, y) => { for (let i = 0; i < w; i++) { const ch = row[i]; if (ch === ".") continue; x.fillStyle = spec.glow.includes(ch) || !S ? pal[ch] : rgb(mixc(S.c(pal[ch]).match(/\d+/g).map(Number), hx(pal[ch]), .4)); x.fillRect(i, y, 1, 1); } });
  }
  const lift = FOE16_FLOAT[base] ? 3 : 0;
  Object.assign(host.style, {width:w * px + "px", height:h * px + "px", left:(Math.round(W * .7) - (w >> 1)) * px + "px", right:"auto", bottom:(H - SIDE.gy - 1 + lift) * px + "px"});
  return true;
}

/* "Skeleton Monster Assets": 64px-tall frames facing left as drawn (toward the wanderer); half an art pixel per sheet pixel.
   dx/dy line each sheet's first frame up with the idle pose (head at x 14–26, top row 27). */
const FOE_SHEETS = {
  skel:{CW:200, CH:68, A:110, ax:20, foot:63, uri:{idle:"assets/foes/skel_idle.png", attack:"assets/foes/skel_attack.png", hurt:"assets/foes/skel_hurt.png", die:"assets/foes/skel_die.png"},
    anims:{idle:{fw:64, n:8, cols:8, ms:120, dx:0, dy:0, loop:1}, attack:{fw:146, n:23, cols:5, ms:64, dx:-51, dy:4}, hurt:{fw:64, n:3, cols:3, ms:90, dx:1, dy:0}, die:{fw:118, n:23, cols:5, ms:62, dx:-56, dy:4, hold:1}}},
};
const SHEET_IMG = {}, SHEET_LIT = {};
function sheetImg(id, a){ const k = id + a; if (!SHEET_IMG[k]) { const im = new Image(); im.src = FOE_SHEETS[id].uri[a]; SHEET_IMG[k] = im; } return SHEET_IMG[k]; }
/* the sheet tinted by the scene light, cached per colour */
function litSheet(id, a, col){
  const im = sheetImg(id, a); if (!im.complete || !im.naturalWidth) return null;
  const k = id + a + col; if (SHEET_LIT[k]) return SHEET_LIT[k];
  if (Object.keys(SHEET_LIT).length > 24) for (const q in SHEET_LIT) delete SHEET_LIT[q];
  const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "multiply"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0);
  return SHEET_LIT[k] = c;
}
function foeSheet(host, key){
  const b = ENEMIES[key], F = FOE_SHEETS[b.sheet], {W, H, px} = artSize();
  if (!host || !F || !px) return false;
  const k = b.scale || .5;
  let c = host.querySelector("canvas"); if (!c) { c = document.createElement("canvas"); host.appendChild(c); }
  if (c.width !== F.CW) { c.width = F.CW; c.height = F.CH; }
  c.classList.remove("sm"); host.classList.add("anim"); for (const a in F.anims) sheetImg(b.sheet, a);
  const st = host._sheet || (host._sheet = {id:b.sheet, a:"idle", t0:performance.now()});
  st.lit = SIDE.S ? rgb(mixc(SIDE.S.c("#ffffff").match(/\d+/g).map(Number), [255, 255, 255], .4)) : "#ffffff"; st.k = null;
  Object.assign(host.style, {width:F.CW * k * px + "px", height:F.CH * k * px + "px", left:(Math.round(W * .72) - F.A * k) * px + "px", right:"auto", bottom:(H - SIDE.gy - 1 - (F.CH - 1 - F.foot) * k) * px + "px"});
  if (!st.raf) sheetLoop(host);
  return true;
}
function sheetLoop(host){
  const st = host._sheet;
  const step = now => {
    if (!host.isConnected) { st.raf = 0; return; }
    st.raf = requestAnimationFrame(step);
    const F = FOE_SHEETS[st.id];
    let A = F.anims[st.a], i = Math.floor((now - st.t0) / A.ms);
    if (i >= A.n) { if (A.loop) i %= A.n; else if (A.hold) i = A.n - 1; else { st.a = "idle"; st.t0 = now; A = F.anims.idle; i = 0; } }
    const key = st.a + i + st.lit; if (st.k === key) return;
    const img = litSheet(st.id, st.a, st.lit); if (!img) return;
    st.k = key;
    const c = host.querySelector("canvas"), x = c.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    x.setTransform(1, 0, 0, 1, F.A - F.ax + A.dx, A.dy); /* as drawn: it already faces the wanderer on the left */
    x.drawImage(img, (i % A.cols) * A.fw, Math.floor(i / A.cols) * 64, A.fw, 64, 0, 0, A.fw, 64);
    x.setTransform(1, 0, 0, 1, 0, 0);
  };
  st.raf = requestAnimationFrame(step);
}
function sheetPlay(host, a){ const st = host && host._sheet; if (!st || st.a === "die") return; st.a = a; st.t0 = performance.now(); st.k = null; }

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
