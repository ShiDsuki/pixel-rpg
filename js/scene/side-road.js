"use strict";
/* ================= side road: a tiny 16×16 wanderer walks left → right while the world scrolls past =================
   Static backdrop (far land, ground, road) is painted once into #bg; clouds, birds and three prop
   layers (trees behind the road, bushes at its edge) loop on #side, what passes in front of the wanderer and his enemy loops on #front. */
const SIDE_W = 112;
const BELOW = 8, BELOW_INN = 10; /* art pixels between the road and the lower edge of the scene */
const H16_PAL = {o:"#1c1418", C:"#6a5a70", c:"#46384e", F:"#d8c8a8", f:"#9a8a70", K:"#2a1e26", E:"#f2d27a", P:"#7a5a3a", p:"#4e3826", R:"#a89470", T:"#4a3e46", B:"#241a1c", L:"#3a3234", Y:"#ffd27a"};
const H16_GLOW = "EY";
const H16_BODY = [
"................",
".....o....o.....",
"....oCo..oCo....",
"....oCCooCCo....",
"...oCCCCCCCCo...",
"...oCCCCCCKKKo..",
"...ocCCCCKKEKo..",
".ooooFFFFFFFfo..",
"oRRRRofFFFFfo...",
"oPPPPPocCCCCCo..",
"oPPpPPocCCCCcfo.",
"oPPpPPocCCCCoLLo",
".opppoocCCCCoYYo",
"..ooo.occCCcoLLo"];
const H16_LEGS = {
  stand:["......oTo.oTo...", "......oBBooBBo.."],
  strideA:[".....oTo...oTo..", "....oBBo...oBBo."],
  strideB:["......oTooTo....", ".....oBBoBBo...."],
  pass:[".......oTTo.....", ".......oTTo.....", ".......oBBBo...."]};
const H16_SIT = ["................", "................"].concat(H16_BODY.slice(0, 13), ["..ooo.oTTTTBBo.."]);
const H16_DEAD = Array(9).fill("................").concat([
"....ooooooo.....",
"...oRRRRRRRo..o.",
"...oPPPPPPPPooCo",
".ooooPPpPPPoCCCo",
"oBBTTocCCCCCFKCo",
"oBBTTocccCCCFFo.",
".oooooooooooooo."]);
const H16 = (() => { const f = (l, dy = 0) => H16_BODY.slice(dy).concat(H16_LEGS[l]); return {idle:f("stand"), walk:[f("strideA"), f("pass", 1), f("strideB"), f("pass", 1)], sit:H16_SIT, dead:H16_DEAD}; })();
const sideOn = () => true;
const SIDE = {layers:null, clouds:[], birds:[], v:0, t:0, nextBird:0, street:null, ground:null, gone:0, goneAt:null};
/* how fast everything passes while the hero walks, art pixels a second: the nearer, the faster. The road is the measure */
const PACE = {tower:4, land:10, mid:14, street:19, near:21, road:25, verge:30, fg:31, front:43};
/* props per location: [kind, colour]; mid = behind the road, near = road edge, fg = bottom strip in front */
const SIDE_SET = {
  town:{road:"#6e6458", mid:[], near:[], fg:[["tuft", "#5e6a2e"], ["tuft", "#4e5a2a"]]},
  fields:{road:"#7a6448", mid:[["tree", "#b07a28"], ["tree", "#a8721f"], ["tree", "#8a8a2e"]], near:[["bush", "#6a6a2a"], ["rock"], ["hay"], ["bush", "#7a6a2a"]], fg:[["tuft", "#c8983c"], ["tuft", "#a87a2a"], ["tuft", "#dcaa4a"]]},
  forest:{road:"#5a4a36", mid:[["pine", "#24321f"], ["pine", "#2a3a24"], ["tree", "#3e5a2a"]], near:[["bush", "#3e5a2a"], ["stump"], ["mush"], ["bush", "#34502a"]], fg:[["tuft", "#3e5a2a"], ["tuft", "#5e6a2e"]]},
};
/* places whose pictures do not exist yet: plain bands of colour, the name of the missing picture stands under the hero's name */
const STUB_SET = {
  swamp:{road:"#4a4636", mid:[["dead"], ["dead"], ["bush", "#4a5a3a"]], near:[["bush", "#4e5e34"], ["stump"]], fg:[["tuft", "#6a7240"], ["tuft", "#55603a"]], far:"#5a6858", back:"#465040", grd:"#3c4430"},
  fortress:{road:"#6a645c", mid:[], near:[["rock"], ["bush", "#5a5a3a"], ["rock"]], fg:[["tuft", "#6a6a3e"]], far:"#77716c", back:"#5a5552", grd:"#4e4c3c"},
  monastery:{road:"#75695a", mid:[["tree", "#5e7a3a"]], near:[["bush", "#5a6a34"], ["rock"]], fg:[["tuft", "#6a7a3a"]], far:"#8a8a84", back:"#a59c8c", grd:"#55602f"},
  cave:{road:"#4c443e", mid:[], near:[["rock"], ["rock"]], fg:[], far:"#2c2624", back:"#1e1a19", grd:"#3a3330", roof:true},
};
const WINTER_SET = {
  town:{road:"#a4a2a8", mid:[], near:[], fg:[["drift"], ["tuft", "#7a7466"], ["drift"]]},
  fields:{road:"#aeb2c0", mid:[["dead"], ["pine", "#24302a", 1], ["dead"]], near:[["bush", "#7e8a80"], ["rock", 0, 1], ["drift"], ["hay"]], fg:[["drift"], ["tuft", "#8a8068"], ["drift"]]},
  forest:{road:"#a6acba", mid:[["pine", "#1e2a24", 1], ["pine", "#24302a", 1], ["dead"]], near:[["bush", "#5e6a60"], ["stump"], ["rock", 0, 1], ["drift"]], fg:[["drift"], ["tuft", "#5a5a4a"]]},
};
const AUTUMN_SET = {
  fields:{road:"#7a6448", mid:[], near:[["bush", "#9a5a2a"], ["rock"], ["hay"], ["bush", "#8a6a2a"]], fg:[["tuft", "#a87a3a"], ["tuft", "#8a5a2a"], ["tuft", "#c8903c"]]},
  forest:{road:"#5a4a36", mid:[], near:[["bush", "#8a4a24"], ["stump"], ["mush"], ["bush", "#7a5a24"]], fg:[["tuft", "#6a5a2a"], ["tuft", "#8a4a24"]]},
};
/* painted landscapes (Craftpix seasonal packs) behind the road: back→front layers [uri, parallax], g = image row on the road */
const LAND = {"N2":{"g":300,"grd":["#4caa5a","#52b155"],"road":"#377a41","snow":false,"layers":[["assets/land/N2_1.png",0.15],["assets/land/N2_2.png",0.57],["assets/land/N2_3.png",1.0]]},"N5":{"g":300,"grd":["#4a9a4f","#51ad62"],"road":"#356e39","snow":false,"layers":[["assets/land/N5_1.png",0.15],["assets/land/N5_2.png",0.57],["assets/land/N5_3.png",1.0]]},"SF":{"g":270,"grd":["#4f3b15","#df9a1c"],"road":"#392a0f","snow":false,"layers":[["assets/land/SF_1.png",0.15],["assets/land/SF_2.png",0.32],["assets/land/SF_3.png",0.49],["assets/land/SF_4.png",0.66],["assets/land/SF_5.png",0.83],["assets/land/SF_6.png",1.0]]},"DT":{"g":280,"grd":["#35413d","#475b50"],"road":"#262f2c","snow":false,"layers":[["assets/land/DT_1.png",0.15],["assets/land/DT_2.png",0.57],["assets/land/DT_3.png",1.0]]},"FW":{"g":290,"grd":["#859bde","#a6baff"],"road":"#5f709f","snow":true,"layers":[["assets/land/FW_1.png",0.15],["assets/land/FW_2.png",1.0]]},"N4":{"g":305,"grd":["#314c33","#436648"],"road":"#233725","snow":false,"layers":[["assets/land/N4_1.png",0.15],["assets/land/N4_2.png",0.57],["assets/land/N4_3.png",1.0]]},"P4":{"g":300,"grd":["#667750","#83a7a7"],"road":"#495539","snow":false,"layers":[["assets/land/P4_1.png",0.15],["assets/land/P4_2.png",0.57],["assets/land/P4_3.png",1.0]]},"WF":{"g":300,"grd":["#a1abee","#a3adf2"],"road":"#747bab","snow":true,"layers":[["assets/land/WF_1.png",0.15],["assets/land/WF_2.png",0.43],["assets/land/WF_3.png",0.72],["assets/land/WF_4.png",1.0]]},"WB":{"g":310,"grd":["#d1d1d7","#ffffff"],"road":"#96979b","snow":true,"layers":[["assets/land/WB_1.png",0.15],["assets/land/WB_2.png",0.26],["assets/land/WB_3.png",0.36],["assets/land/WB_4.png",0.47],["assets/land/WB_5.png",0.57],["assets/land/WB_6.png",0.68],["assets/land/WB_7.png",0.79],["assets/land/WB_8.png",0.89],["assets/land/WB_9.png",1.0]]},"S7":{"g":275,"grd":["#3e984b","#409a4b"],"road":"#2d6d36","snow":false,"layers":[["assets/land/S7_1.png",0.15],["assets/land/S7_2.png",0.57],["assets/land/S7_3.png",1.0]]},"A1":{"g":282,"grd":["#86794a","#848a59"],"road":"#605735","snow":false,"layers":[["assets/land/A1_1.png",0.15],["assets/land/A1_2.png",0.57],["assets/land/A1_3.png",1.0]]},"W1":{"g":272,"grd":["#e9eef2","#ecf1f5"],"road":"#a8abae","snow":true,"layers":[["assets/land/W1_1.png",0.5]]},"S6":{"g":288,"grd":["#355742","#9e7246"],"road":"#263f30","snow":false,"layers":[["assets/land/S6_1.png",0.15],["assets/land/S6_2.png",0.57],["assets/land/S6_3.png",1.0]]},"A3":{"g":300,"grd":["#5c341e","#6d4728"],"road":"#422515","snow":false,"layers":[["assets/land/A3_1.png",0.15],["assets/land/A3_2.png",0.36],["assets/land/A3_3.png",0.57],["assets/land/A3_4.png",0.79],["assets/land/A3_5.png",1.0]]},"W3":{"g":292,"grd":["#667c91","#677d92"],"road":"#495968","snow":true,"layers":[["assets/land/W3_1.png",0.15],["assets/land/W3_2.png",0.27],["assets/land/W3_3.png",0.39],["assets/land/W3_4.png",0.51],["assets/land/W3_5.png",0.64],["assets/land/W3_6.png",0.76],["assets/land/W3_7.png",0.88],["assets/land/W3_8.png",1.0]]}};
/* several views per place and season; the one you see changes from day to day */
const LAND_PICK = {
  fields:{summer:["S7", "N2", "N5", "SF"], autumn:["A1", "DT", "SF"], winter:["W1", "FW"]},
  forest:{summer:["S6", "N4", "P4"], autumn:["A3"], winter:["W3", "WF", "WB"]},
};
const landFor = (key = loc().key) => {
  const p = LAND_PICK[key], a = p && p[season().key]; if (!a) return null;
  const i = Object.keys(LAND_PICK).indexOf(key), spot = state.place ? state.place.id : 0; /* another meadow, another view */
  return LAND[a[((state.stats.days || 0) + i * 3 + spot) % a.length]];
};
const sideSet = key => {
  const base = (winter() && WINTER_SET[key]) || (season().key === "autumn" && AUTUMN_SET[key]) || SIDE_SET[key] || STUB_SET[key] || SIDE_SET.fields, land = landFor(key);
  return land ? {...base, mid:[], road:land.road} : base;
};
/* hard alpha edges so scaled sprites stay crisp pixel art */
function crisp(c){
  const x = c.getContext("2d"), im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  x.putImageData(im, 0, 0); return c;
}
function sideSprite(S, w, h, draw){
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const P = {...S, ctx:c.getContext("2d"), W:w, H:h}; draw(P, P.ctx, w, h); return crisp(c);
}
function sideProp(S, [kind, col, snow]){
  const r = S.r;
  switch (kind) {
    case "tree": return sideSprite(S, 34, 34, (P) => pRoundTree(P, 17, 33, 20 + r() * 9, col, .18));
    case "pine": return sideSprite(S, 22, 34, (P) => pPine(P, 11, 33, 22 + r() * 10, col, .18, snow));
    case "dead": return sideSprite(S, 26, 28, (P, x) => { pDeadTree(P, 13, 27, 16 + r() * 9, .12);
      if (winter()) { const d = x.getImageData(0, 0, 26, 28).data; x.fillStyle = P.c("#e8eaf2"); for (let yy = 1; yy < 28; yy++) for (let xx = 0; xx < 26; xx++) if (d[(yy * 26 + xx) * 4 + 3] && !d[((yy - 1) * 26 + xx) * 4 + 3] && r() < .7) x.fillRect(xx, yy, 1, 1); } });
    case "bush": return sideSprite(S, 14, 9, (P, x) => {
      x.fillStyle = P.c(col, 0, .7); for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(3 + i * 2.6 + r(), 6, 2.6 + r() * 1.4, 0, 6.29); x.fill(); }
      x.fillStyle = P.c(col, 0, 1.15); for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(4 + i * 2.6, 4.6, 1.6, 0, 6.29); x.fill(); } });
    case "rock": return sideSprite(S, 10, 6, (P, x) => {
      x.fillStyle = P.c("#6a645c"); x.beginPath(); x.ellipse(5, 5, 4.4, 3.2, 0, 0, 6.29); x.fill();
      x.fillStyle = P.c(snow ? "#e8eaf2" : "#8a847a"); x.fillRect(3, 2, snow ? 5 : 3, 1); });
    case "hay": return sideSprite(S, 10, 8, (P, x) => {
      x.fillStyle = P.c("#b8903a"); x.beginPath(); x.ellipse(5, 7, 4.6, 6, 0, Math.PI, 0); x.fill();
      x.fillStyle = P.c("#dcb460"); x.fillRect(3, 2, 2, 1); x.fillRect(2, 4, 1, 2);
      if (winter()) { x.fillStyle = P.c("#e8eaf2"); x.beginPath(); x.ellipse(5, 4, 4, 3, 0, Math.PI, 0); x.fill(); } });
    case "tuft": return sideSprite(S, 7, 6, (P, x) => {
      for (let i = 0; i < 4; i++) { x.fillStyle = P.c(col, 0, .75 + r() * .5); const hh = 2 + (r() * 4 | 0); x.fillRect(1 + i * 1.5 | 0, 6 - hh, 1, hh); } });
    case "clump": return sideSprite(S, 19, 16, (P, x) => { /* long blades leaning both ways, darker at the root */
      for (let i = 0; i < 15; i++) { const mid = 1 - Math.abs(i - 7) / 8, hh = 5 + (6 + r() * 6) * mid | 0, lean = (i - 7) / 7 * 3, tip = i % 3 === 1;
        for (let y = 0; y < hh; y++) { const t = y / hh; x.fillStyle = tip && t > .55 ? P.c(snow || col, 0, .95) : P.c(col, 0, .3 + t * .42); x.fillRect(Math.round(2 + i + lean * t * t), 15 - y, t < .6 ? 2 : 1, 1); } } });
    case "reed": return sideSprite(S, 9, 17, (P, x) => { for (let i = 0; i < 5; i++) { const h = 9 + (r() * 6 | 0), bx = 1 + i * 1.7 | 0; x.fillStyle = P.c(col, 0, .5); x.fillRect(bx, 17 - h, 1, h); if (i % 2) { x.fillStyle = P.c("#5a3c22", 0, .9); x.fillRect(bx, 17 - h, 1, 3); } } });
    case "bank": return sideSprite(S, 24, 8, (P, x) => { x.fillStyle = P.c("#c4ccdc"); x.beginPath(); x.ellipse(12, 8, 11.5, 5 + r() * 2, 0, Math.PI, 0); x.fill(); x.fillStyle = P.c("#e8eaf2"); x.beginPath(); x.ellipse(11, 7, 8.5, 3.6, 0, Math.PI, 0); x.fill(); });
    case "crag": return sideSprite(S, 16, 14, (P, x) => { x.translate(0, 3); x.fillStyle = P.c("#4a4540", 0, .6); x.fillRect(1, 7, 14, 4); const t = -3 + (r() * 4 | 0);
      x.fillStyle = P.c("#4a4540", 0, .8); x.beginPath(); x.moveTo(0, 11); x.lineTo(3, t + 4); x.lineTo(7, t); x.lineTo(11, t + 2); x.lineTo(15, 11); x.fill();
      x.fillStyle = P.c(snow ? "#e8eaf2" : "#6e6860", 0, .9); x.beginPath(); x.moveTo(3, t + 4); x.lineTo(7, t); x.lineTo(8, t + 4); x.lineTo(5, t + 6); x.fill(); });
    case "fence": return sideSprite(S, 26, 10, (P, x) => { x.fillStyle = P.c("#4a3424", 0, .8); for (const bx of [2, 12, 22]) x.fillRect(bx, 1, 2, 9); x.fillStyle = P.c("#6a4a30", 0, .8); x.fillRect(0, 3, 26, 1); x.fillRect(0, 7, 26, 1); });
    case "stump": return sideSprite(S, 8, 6, (P, x) => { x.fillStyle = P.c("#4a3424"); x.fillRect(2, 2, 4, 4); x.fillStyle = P.c("#8a6a48"); x.fillRect(2, 1, 4, 1); x.fillStyle = P.c("#3a2a1c"); x.fillRect(1, 5, 6, 1); });
    case "mush": return sideSprite(S, 5, 5, (P, x) => { x.fillStyle = P.c("#d8ccb0"); x.fillRect(2, 2, 1, 3); x.fillStyle = P.c("#a8402e"); x.fillRect(0, 1, 5, 1); x.fillRect(1, 0, 3, 1); });
    case "drift": return sideSprite(S, 16, 4, (P, x) => { x.fillStyle = P.c("#e8eaf2"); x.beginPath(); x.ellipse(8, 4, 7.5, 3, 0, Math.PI, 0); x.fill(); x.fillStyle = P.c("#bcc4d6"); x.fillRect(4, 3, 8, 1); });
  }
}
function sideCloud(S, w){
  const {r, P} = S, h = Math.ceil(w * .42);
  const lit0 = S.night ? mixc(S.sky[1], [150, 160, 190], .35) : mixc(hx(P.sunC), S.sky[2], .2);
  const lit = mixc(lit0, S.w === "storm" ? [70, 76, 88] : [130, 136, 140], S.cloud * .55);
  const shade = mixc(S.sky[0], S.night ? [30, 34, 50] : [72, 80, 92], .35 + S.cloud * .25), litD = mixc(lit, shade, S.cloud * .55);
  return sideSprite(S, w, h, (_, x) => {
    const puffs = []; for (let j = 0; j < 6; j++) puffs.push([w / 2 + (r() - .5) * w * .5, h * .62 + (r() - .4) * h * .25, w * (.11 + r() * .09)]);
    x.fillStyle = rgb(shade); for (const [a, b, rr] of puffs) { x.beginPath(); x.arc(a, b + rr * .3, rr, 0, 6.29); x.fill(); }
    x.fillStyle = rgb(litD); for (const [a, b, rr] of puffs) { x.beginPath(); x.arc(a - rr * .2, b - rr * .22, rr * .78, 0, 6.29); x.fill(); }
  });
}
function sideHero(S){
  const mk = rows => sideSprite(S, 16, 16, (P, x) => rows.forEach((row, y) => { for (let i = 0; i < 16; i++) { const k = row[i]; if (k === ".") continue; x.fillStyle = H16_GLOW.includes(k) ? H16_PAL[k] : P.c(H16_PAL[k]); x.fillRect(i, y, 1, 1); } }));
  const idle = mk(H16.idle), hurt = document.createElement("canvas"); hurt.width = hurt.height = 16;
  { const x = hurt.getContext("2d"); x.drawImage(idle, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(220,60,50,.55)"; x.fillRect(0, 0, 16, 16); }
  return {idle, hurt, walk:H16.walk.map(mk), sit:mk(H16.sit), dead:mk(H16.dead)};
}
/* weapon and shield for the 16×16 hero, in art pixels relative to the sprite's top-left */
function sideWeapon(x, hx, hy, pose, t){
  const e = state.equip, vis = e.weapon && ITEMS[e.weapon].vis;
  const P = (c, X, Y, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(hx + X, hy + Y, w, h); };
  const steel = "#c4c0ce", hi = "#f0eef6", wood = "#6a4a30", gold = "#b08a4a", dark = "#1c1418";
  const L = vis === "dagger" ? 3 : vis === "axe" ? 6 : 6;
  if (pose === "defend") {
    if (e.shield) {
      const tower = e.shield === "tower_shield", face = tower ? "#4a4656" : "#6a4a32", rim = tower ? "#a9a6b6" : "#8a6a48";
      P(dark, 13, 5, 4, tower ? 10 : 8); P(face, 14, 6, 2, tower ? 8 : 6); P(rim, 14, 6, 2, 1); P(rim, 14, 9, 2, 1);
    } else if (vis) { P(gold, 13, 10); for (let i = 1; i <= L; i++) P(i === L ? hi : steel, 14, 10 - i); P(gold, 13, 8, 3, 1); }
    return;
  }
  if (!vis) { if (pose === "attack") P("#9a8a70", 15, 9, 2, 2); return; }
  if (pose === "attack") {
    P(gold, 13, 10); P(gold, 14, 9, 1, 3);
    if (vis === "axe") { P(wood, 15, 10, 5, 1); P(steel, 20, 8, 2, 4); P(hi, 21, 8, 1, 1); }
    else for (let i = 1; i <= L; i++) P(i === L ? hi : steel, 14 + i, 10);
    /* fading slash arc in front of the blade */
    const a = Math.max(0, 1 - t); x.fillStyle = `rgba(240,236,250,${a * .8})`;
    for (const [X, Y] of [[17, 4], [19, 5], [20, 7], [21, 9], [21, 11], [20, 13]]) x.fillRect(hx + X, hy + Y, 1, 1);
    return;
  }
  P(gold, 13, 10);
  if (vis === "axe") { for (let i = 1; i <= 5; i++) P(wood, 13 + i, 10 - i); P(steel, 18, 3, 2, 3); P(hi, 19, 3); }
  else { P(gold, 13, 9); P(gold, 14, 10); for (let i = 1; i <= L; i++) P(i === L ? hi : steel, 13 + i, 10 - i); }
}
/* static backdrop for each location, seen from the side */
function sideCanvas(w, h, paint){ const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); paint(x); dither(x, w, h, 22); return c; }
/* the ground under way: the painted strip is cut into pieces and laid out anew, three screens long, with ruts and
   pebbles on top; the road and the verge below it move each at its own pace */
function sideGround(S){
  const {W, H, ctx} = S, gy = SIDE.gy, r = rng(977 + W), set = sideSet(loc().key), land = landFor(), top = gy - 4, w = W * 3, P = 16;
  const strip = (y, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    for (let i = 0; i < w; i += P) x.drawImage(ctx.canvas, (r() * ((W - P) / 4 | 0) | 0) * 4, y, P, h, i, 0, P, h); paint(x); return {img:c, y}; };
  const dot = (x, c, k, px, py, n) => { x.fillStyle = S.c(c, 0, k); x.fillRect(px | 0, py, n, 1); };
  const green = land ? !land.snow && land.grd : loc().key === "town" && !winter() && ["#4e5a2a", "#7a8a3a"];
  /* the uppermost row holds only tips of grass: they pass together with the road */
  const tips = x => { x.clearRect(0, 0, w, 1); if (green) for (let i = 0; i < w; i += 1 + r() * 4 | 0) dot(x, green[r() < .5 ? 0 : 1], .75 + r() * .45, i, 0, 1); };
  SIDE.ground = [
    {sp:PACE.road, ...strip(top, 7, x => { tips(x); for (let i = 0; i < w; i += 5 + r() * 9) { const k = r(); dot(x, set.road, k < .5 ? .62 : 1.38, i, 3 + (r() * 3 | 0), 2 + r() * 3 | 0); if (k > .85) dot(x, set.road, .55, i, 5, 2); } })},
    {sp:PACE.verge, ...strip(gy + 3, H - gy - 3, () => {})},
  ];
}
function sideBackdrop(S, hor, gy){
  const {ctx, W, H, r} = S, key = loc().key, set = sideSet(key), wint = winter();
  if (key === "town") {
    /* sky: transparent here, the layered sky canvas shows through */
    pFill(S, ridgeF(S, hor + 2, 5, 4), S.c(wint ? "#98a2b4" : "#5e7266", .85));
    pFill(S, ridgeF(S, hor + 9, 3, 8), S.c(wint ? "#c2c8d6" : "#56683e", .5));
    const late = S.P.key === "dusk" || S.P.key === "night", lit = "rgba(250,200,110,.95)";
    /* church tower behind the roofs */
    SIDE.street = {smoke:[], candles:[]};
    SIDE.street.tower = sideCanvas(13, gy, ctx => { const cx = 6, top = gy - 38;
      ctx.fillStyle = S.c("#6e665c", .35); ctx.fillRect(cx - 4, top, 9, gy - top);
      ctx.fillStyle = S.c("#3f3a38", .35); ctx.beginPath(); ctx.moveTo(cx - 5, top + .5); ctx.lineTo(cx + .5, top - 12); ctx.lineTo(cx + 6, top + .5); ctx.fill();
      ctx.fillRect(cx, top - 16, 1, 4); ctx.fillRect(cx - 1, top - 15, 3, 1);
      ctx.fillStyle = late ? lit : S.c("#2a2420", .35); ctx.fillRect(cx, top + 5, 1, 2); });
    if (wint) { ctx.fillStyle = S.c("#d4d8e4"); ctx.fillRect(0, gy - 3, W, H); ctx.fillStyle = S.c("#e8eaf2"); ctx.fillRect(0, gy + 2, W, H); }
    else pGrass(S, gy - 3, "#4e5a2a", "#7a8a3a");
    /* a row of houses facing the road; the tavern stands right of the wanderer */
    const HW = 330, street = SIDE.street; street.img = sideCanvas(HW, H, ctx => {
    let x = 3, i = 0;
    while (x < HW - 36) {
      const tav = i === 2, w = tav ? 26 : 13 + (r() * 8 | 0), h = tav ? 20 : 11 + (r() * 6 | 0), base = gy - 2, top = base - h;
      ctx.fillStyle = S.c(tav ? "#7a6450" : pk(S, ["#86705a", "#7a6a5a", "#8a7a62", "#6e6052"])); ctx.fillRect(x, top, w, h + 1);
      ctx.fillStyle = S.c("#4a3a2e"); for (let k = 0; k < w; k += 4) ctx.fillRect(x + k, top, 1, h);
      ctx.fillStyle = S.c(pk(S, ["#7a3e2a", "#5a4a3e", "#6a3424"]), 0, .9); ctx.beginPath(); ctx.moveTo(x - 2, top + 1); ctx.lineTo(x + w / 2, top - (tav ? 11 : 8)); ctx.lineTo(x + w + 2, top + 1); ctx.fill();
      if (wint) { ctx.fillStyle = S.c("#e4e8f2"); ctx.beginPath(); ctx.moveTo(x - 1, top - .5); ctx.lineTo(x + w / 2, top - (tav ? 11 : 8)); ctx.lineTo(x + w + 1, top - .5); ctx.fill(); ctx.fillStyle = S.c("#b8c0d0"); ctx.fillRect(x - 1, top - 1, w + 2, 1); }
      const cx = x + Math.round(w * .72); ctx.fillStyle = S.c("#4a3a2e"); ctx.fillRect(cx, top - 8, 2, 5); street.smoke.push([cx + 1, top - 8]);
      ctx.fillStyle = S.c("#3a2618"); const dx = x + (tav ? 10 : 2 + (r() * (w - 6) | 0)); ctx.fillRect(dx, base - 5, 3, 5);
      ctx.fillStyle = late || tav ? lit : S.c("#2a2420");
      for (let k = x + 2; k < x + w - 2; k += 5) if (k + 2 < dx || k > dx + 3) ctx.fillRect(k, top + 3, 2, 2);
      if (tav) { ctx.fillStyle = S.c("#3a2a1c"); ctx.fillRect(x + w, top + 5, 4, 1); ctx.fillRect(x + w + 3, top + 6, 1, 1);
        ctx.fillStyle = S.c("#6a4a30"); ctx.fillRect(x + w + 1, top + 7, 5, 4); ctx.fillStyle = "#e0b050"; ctx.fillRect(x + w + 3, top + 8, 1, 2); }
      x += w + 3 + (r() * 5 | 0) + (tav ? 4 : 0); i++;
    }
    street.w = x + 2;
    /* street lamps by the road */
    for (const lx of [Math.round(W * .08) + 6, Math.round(W * 1.45)]) { ctx.fillStyle = S.c("#2a2420"); ctx.fillRect(lx, gy - 15, 1, 14); ctx.fillRect(lx, gy - 15, 3, 1); ctx.fillStyle = "#ffd890"; ctx.fillRect(lx + 2, gy - 14, 1, 2); street.candles.push([lx + 2, gy - 13]); }
    });
  } else if (STUB_SET[key]) {
    const T = STUB_SET[key], snow = wint && !T.roof, rect = (c, y, h, depth = 0) => { ctx.fillStyle = S.c(c, depth); ctx.fillRect(0, Math.round(y), W, Math.ceil(h)); };
    if (T.roof) { rect(T.back, 0, H); rect(T.far, H * .16, gy - H * .16); } else { rect(T.far, hor - 4, gy - hor, .5); rect(T.back, hor + 6, gy - hor, .2); }
    rect(snow ? "#d4d8e4" : T.grd, gy - 3, H);
  } else {
    /* sky: transparent here, the layered sky canvas shows through */
    const land = landFor(key);
    ctx.fillStyle = S.c(land.grd[0]); ctx.fillRect(0, gy - 2, W, H);
    if (land.snow) { ctx.fillStyle = S.c("#e8eaf2"); ctx.fillRect(0, gy + 2, W, H); } else pGrass(S, gy - 3, land.grd[0], land.grd[1]);
  }
  /* the road the wanderer walks along */
  ctx.fillStyle = S.c(set.road); ctx.fillRect(0, gy - 1, W, 3);
  ctx.fillStyle = S.c(set.road, 0, .75); ctx.fillRect(0, gy + 2, W, 1);
  for (let i = 0; i < W / 3; i++) { ctx.fillStyle = S.c(set.road, 0, r() < .5 ? .8 : 1.2); ctx.fillRect(r() * W | 0, gy - 1 + (r() * 3 | 0), 1, 1); }
}
/* inside the tavern: plank walls, a window onto the real sky, a stone hearth, the bar and a few regulars */
function sideTavern(S, gy){
  const {ctx, W, H, r} = S, ph = S.P.key;
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  f("#3a2a1e", 0, 0, W, gy);
  for (let x = 2; x < W; x += 6) f("#2c2017", x, 0, 1, gy);
  for (let i = 0; i < 50; i++) f(r() < .5 ? "#44321f" : "#30231a", r() * W, r() * gy, 1, 2 + (r() * 4 | 0));
  f("#20160e", 0, 0, W, 5); f("#4e3a26", 0, 5, W, 1);
  for (const x of [Math.round(W * .44), W - 2]) { f("#281b11", x - 2, 6, 4, gy - 6); f("#4a3624", x - 2, 6, 1, gy - 6); }
  /* floor */
  f("#4a3626", 0, gy - 1, W, H - gy + 1);
  for (let y = gy + 2; y < H; y += 3) f("#3a2a1c", 0, y, W, 1);
  for (let i = 0; i < 28; i++) f("#5a422c", r() * W, gy + 1 + r() * (H - gy - 1), 3, 1);
  /* window: shows the actual hour and weather outside */
  const wx0 = 5, wy0 = Math.round(gy * .2), ww = 17, wh = Math.round(gy * .36);
  const g = ctx.createLinearGradient(0, wy0, 0, wy0 + wh); g.addColorStop(0, rgb(S.sky[0])); g.addColorStop(1, rgb(S.sky[2])); ctx.fillStyle = g; ctx.fillRect(wx0, wy0, ww, wh);
  if (ph === "night") { for (let i = 0; i < 7; i++) f("#dfe2f2", wx0 + 1 + r() * (ww - 2), wy0 + 1 + r() * wh * .6, 1, 1); if (S.cloud < .6) { f("#e8e4d0", wx0 + ww - 7, wy0 + 2, 3, 3); f(rgb(S.sky[0]), wx0 + ww - 6, wy0 + 2, 2, 2); } }
  else if (S.cloud < .5) f(ph === "day" ? "#fff4d6" : "#ffcf90", wx0 + (ph === "dawn" ? 3 : ph === "dusk" ? ww - 6 : 9), wy0 + (ph === "day" ? 3 : wh - 6), 3, 3);
  if (winter()) {
    /* across the street: a snowy roof and a white yard */
    f("#5a4a3e", wx0 + 2, wy0 + wh - 8, 9, 5); f("#dde2ec", wx0 + 1, wy0 + wh - 9, 11, 2); f("#c8ceda", wx0 + 3, wy0 + wh - 10, 7, 1);
    if (ph === "night" || ph === "dusk") f("#f0c070", wx0 + 5, wy0 + wh - 6, 1, 1);
    f("#d4d8e4", wx0, wy0 + wh - 3, ww, 3); f("#eef0f6", wx0, wy0 + wh - 3, ww, 1);
  } else f("#4a5a3e", wx0, wy0 + wh - 3, ww, 3);
  if (/rain|storm/.test(S.w)) for (let i = 0; i < 9; i++) f("rgba(200,212,235,.55)", wx0 + r() * ww, wy0 + r() * (wh - 2), 1, 2);
  if (/snow|blizzard|frost/.test(S.w)) { f("#e8eaf2", wx0, wy0 + wh - 2, ww, 2); for (let i = 0; i < 6; i++) f("#e8eaf2", wx0 + r() * ww, wy0 + r() * wh, 1, 1); }
  if (winter()) { /* frost creeping in from the corners of the panes */
    const fz = "rgba(226,234,246,.75)", hw = ww >> 1, hh = wh >> 1;
    for (const [px, py, sx, sy] of [[wx0, wy0, 1, 1], [wx0 + ww - 1, wy0, -1, 1], [wx0, wy0 + wh - 1, 1, -1], [wx0 + ww - 1, wy0 + wh - 1, -1, -1], [wx0 + hw - 1, wy0 + hh - 1, -1, -1], [wx0 + hw + 1, wy0 + hh + 1, 1, 1]])
    { for (let k = 0; k < 3; k++) { f(fz, px + sx * k, py, 1, 1); f(fz, px, py + sy * k, 1, 1); } f(fz, px + sx, py + sy, 1, 1); }
  }
  const fr = "#1a110a";
  f(fr, wx0 - 1, wy0 - 1, ww + 2, 1); f(fr, wx0 - 1, wy0 + wh, ww + 2, 1); f(fr, wx0 - 1, wy0, 1, wh); f(fr, wx0 + ww, wy0, 1, wh);
  f(fr, wx0 + (ww >> 1), wy0, 1, wh); f(fr, wx0, wy0 + (wh >> 1), ww, 1);
  f("#5e4630", wx0 - 2, wy0 + wh + 1, ww + 4, 2);
  if (ph === "day" || ph === "dawn") { ctx.fillStyle = "rgba(255,236,190,.07)"; ctx.beginPath(); ctx.moveTo(wx0, wy0 + wh); ctx.lineTo(wx0 + ww, wy0 + wh); ctx.lineTo(wx0 + ww + 16, gy + 8); ctx.lineTo(wx0 + 12, gy + 8); ctx.fill(); }
  /* a table under the window with two regulars */
  const tx = 3, ty = gy - 6;
  f("#5a3e26", tx, ty, 24, 2); f("#3a2818", tx + 2, ty + 2, 2, 6); f("#3a2818", tx + 20, ty + 2, 2, 6);
  f("#c8b088", tx + 6, ty - 3, 2, 3); f("#e8d8a8", tx + 6, ty - 3, 2, 1); f("#c8b088", tx + 15, ty - 3, 2, 3);
  const regular = (x, hood, flip) => {
    f("#1a1214", x, ty - 10, 6, 10); f(hood, x + 1, ty - 9, 4, 9); f("#1a1214", x + 1, ty - 13, 4, 4); f(hood, x + 1, ty - 12, 4, 3);
    f("#c89a7a", x + (flip ? 1 : 3), ty - 11, 2, 2); f("#3a2818", x + 1, ty + 1, 4, 4); f("#3a2818", x, ty + 4, 6, 2);
  };
  regular(tx - 1, "#4a3a5a", false); regular(tx + 19, "#5a4a2e", true);
  SIDE.lights = null;
  if (winter()) {
    /* a fir tree in the corner: tiers, baubles, a star and two gifts */
    const cx = 32, tt = gy - 19, G1 = "#1e4a2a", G2 = "#2e6a36";
    f("#3a2818", cx, gy - 3, 1, 3);
    for (let i = 0; i < 16; i++) { const w = Math.min(4, (i % 5) + Math.floor(i / 5)); f(i % 5 === 0 ? G2 : G1, cx - w, tt + i, w * 2 + 1, 1); if (w > 1) f(G2, cx - w + 1, tt + i, 1, 1); }
    for (const [dx, dy, col] of [[-1, 5, "#d83a3a"], [2, 7, "#e8c040"], [-3, 10, "#4a8ae8"], [1, 11, "#d83a3a"], [3, 14, "#e8c040"], [-2, 14, "#c84ad8"], [0, 3, "#e8c040"]]) f(col, cx + dx, tt + dy, 1, 1);
    f("#ffe27a", cx, tt - 2, 1, 3); f("#ffe27a", cx - 1, tt - 1, 3, 1);
    f("#a83030", cx - 5, gy - 3, 4, 3); f("#e8c040", cx - 4, gy - 3, 1, 3); f("#2e5aa8", cx + 2, gy - 2, 3, 2); f("#e8e0d0", cx + 3, gy - 2, 1, 2);
    /* a garland of coloured lights sagging between the beams */
    const cols = ["#ff5a4a", "#5aff7a", "#ffd25a", "#6ab4ff"], beams = [0, Math.round(W * .44), W - 2], lights = [];
    for (let b = 0; b < beams.length - 1; b++) {
      const a0 = beams[b], a1 = beams[b + 1], len = a1 - a0;
      for (let xx = a0; xx <= a1; xx++) { const t = (xx - a0) / len, yy = 6 + Math.round(Math.sin(t * Math.PI) * 3); f("#16201a", xx, yy, 1, 1); if ((xx - a0) % 4 === 2) lights.push([xx, yy + 1, cols[lights.length % 4]]); }
    }
    for (const [lx, ly, col] of lights) f(col, lx, ly, 1, 1);
    SIDE.lights = lights;
  }
  /* lantern on a chain */
  { const lx = Math.round(W * .3); f("#2a2018", lx, 5, 1, 9); f("#1a1214", lx - 2, 14, 5, 5); f("#ffd27a", lx - 1, 15, 3, 3); S.anchors.candles.push([lx, 16]); }
  /* the hearth: stone breast up to the beams, an arched mouth and the fire */
  const hw = 24, hx0 = Math.round(W * .5), ht = 27, top = gy - ht;
  f("#4e4844", hx0 + 4, 5, hw - 8, top - 5);
  f("#5e5650", hx0, top, hw, ht);
  for (let y = top + 1; y < gy; y += 3) { f("#47403c", hx0, y, hw, 1); for (let x = hx0 + ((y - top) / 3 % 2) * 3; x < hx0 + hw; x += 6) f("#47403c", x, y - 2, 1, 2); }
  for (let y = 7; y < top; y += 3) { f("#3e3834", hx0 + 4, y, hw - 8, 1); for (let x = hx0 + 6 + (y / 3 % 2) * 3; x < hx0 + hw - 4; x += 6) f("#3e3834", x, y - 2, 1, 2); }
  f("#3a2618", hx0 - 2, top - 2, hw + 4, 3); f("#6a4a2e", hx0 - 2, top - 2, hw + 4, 1);
  f("#0e0805", hx0 + 5, gy - 13, hw - 10, 13); f("#0e0805", hx0 + 6, gy - 14, hw - 12, 1);
  f("#2a1a10", hx0 + 7, gy - 2, hw - 14, 2); f("#4a2e1a", hx0 + 8, gy - 3, hw - 16, 1);
  S.anchors.fire = [hx0 + hw / 2, gy - 3];
  f("#d8ccb0", hx0 + 1, top - 5, 1, 3); S.anchors.candles.push([hx0 + 1, top - 6]);
  f("#8a8070", hx0 + hw - 6, top - 4, 3, 2); f("#5a5048", hx0 + hw - 6, top - 5, 3, 1);
  if (winter()) {
    /* a fir wreath on the chimney breast with a red bow */
    const wcx = hx0 + (hw >> 1), wcy = Math.round((5 + top) / 2);
    for (let a = 0; a < 6.28; a += .35) f(a % 1 < .5 ? "#2e6a36" : "#1e4a2a", wcx + Math.round(Math.cos(a) * 3), wcy + Math.round(Math.sin(a) * 3), 1, 1);
    for (const [dx, dy] of [[-3, 1], [2, -2], [3, 2], [-1, 3]]) f("#d83a3a", wcx + dx, wcy + dy, 1, 1);
    f("#c82a2a", wcx - 1, wcy + 3, 3, 1); f("#c82a2a", wcx, wcy + 4, 1, 2);
    /* two stockings on the mantel */
    for (const sx of [hx0 + 4, hx0 + hw - 6]) { f("#c83a3a", sx, top + 1, 2, 3); f("#c83a3a", sx, top + 3, 3, 1); f("#e8e0d0", sx, top + 1, 2, 1); }
  }
  /* the dog asleep on the hearthstone */
  { const dx = hx0 + 2, dy = gy + 4; f("#1a1214", dx, dy, 11, 4); f("#8a6a48", dx + 1, dy + 1, 9, 2); f("#1a1214", dx + 9, dy - 1, 4, 4); f("#8a6a48", dx + 10, dy, 2, 2); f("#5a4030", dx + 11, dy - 1, 1, 1); }
  /* the bar, shelves of bottles behind it, the keeper */
  const bx = Math.round(W * .8);
  for (const sy of [gy - 30, gy - 21]) { f("#2a1c12", bx - 2, sy, W - bx + 2, 2);
    for (let x = bx; x < W - 2; x += 3) if (r() < .8) { const col = pk(S, ["#4a7a4a", "#7a3a2a", "#3a4a7a", "#8a7a3a", "#5a2a4a"]); f(col, x, sy - 4, 2, 4); f(col, x, sy - 5, 1, 1); } }
  { const kx = bx + 4; f("#1a1214", kx, gy - 20, 7, 9); f("#7a5a3a", kx + 1, gy - 19, 5, 8); f("#e0d4b8", kx + 1, gy - 15, 5, 4); f("#1a1214", kx + 1, gy - 24, 5, 5); f("#c89a7a", kx + 2, gy - 23, 3, 3); f("#3a2a1c", kx + 1, gy - 24, 5, 1); }
  f("#5a3a22", bx - 3, gy - 12, W - bx + 3, 12); f("#7a5232", bx - 4, gy - 13, W - bx + 4, 2);
  for (let x = bx; x < W; x += 6) f("#3e2816", x, gy - 10, 1, 10);
  f("#c8b088", bx + 1, gy - 16, 2, 3); f("#c8b088", bx + 9, gy - 16, 2, 3); f("#e8d8a8", bx + 9, gy - 16, 2, 1);
  /* barrels by the bar */
  for (const [x, y] of [[bx - 12, gy - 9], [bx - 9, gy - 17]]) { f("#1a1214", x, y, 8, 9); f("#6a4628", x + 1, y + 1, 6, 7); f("#2e2a28", x + 1, y + 2, 6, 1); f("#2e2a28", x + 1, y + 6, 6, 1); f("#8a6038", x + 2, y + 1, 1, 7); }
}
/* what passes closest to the eye, in front of the wanderer: dark clumps in the colours of the ground */
function frontSet(set){
  const key = loc().key, land = landFor(), g = land ? land.grd : set.fg.filter(p => p[1]).map(p => p[1]);
  if (set.roof) return [["crag"], ["crag"], ["rock"]];
  if (winter()) return [["bank"], ["clump", "#9a9284", "#e8eaf2"], ["bank"], ["crag", 0, 1]];
  const a = g[0] || "#4e5a2a", b = g[1] || a, tips = land && season().key !== "autumn" ? [b] : set.fg.filter(p => p[1]).map(p => p[1]), list = [0, 1, 2].map(i => ["clump", i % 2 ? b : a, tips[i % tips.length]]);
  return key === "town" ? [...list, ["fence"]] : key === "swamp" ? [...list, ["reed", "#5a6238"]] : key === "fortress" || key === "monastery" ? [...list, ["crag"]] : list;
}
/* a point given for the old tall scene (road at 78% of 91 art pixels), in percent of the present one */
const sideY = y => (H => ((SIDE.gy || H * .9) - (78 - y) * .91) / H * 100)(SIDE.H || 80);
function sideBuild(S){
  const {W, H, r} = S, set = sideSet(loc().key);
  SIDE.inn = !!state.inn && !!loc().town;
  SIDE.street = SIDE.ground = null;
  const spot = loc().key + (state.place ? state.place.id : 0); if (SIDE.goneAt !== spot) { SIDE.goneAt = spot; SIDE.gone = 0; } /* a new hour repaints the scene, the hero stays where he was */
  const gy = H - (SIDE.inn ? BELOW_INN : BELOW), hor = Math.round(gy * .64), ar = $("#arena");
  ar.style.setProperty("--ground", ((H - gy - 1) / H * 100).toFixed(2) + "%"); ar.style.setProperty("--art", (100 / H).toFixed(4) + "%"); SIDE.H = H;
  if (SIDE.inn) {
    sideTavern(S, gy);
    const none = () => ({imgs:[], items:[], base:0, sp:0, gap:[0, 0]});
    SIDE.gy = gy; SIDE.hor = hor; SIDE.S = {...S, c:() => "rgb(255,228,196)"}; SIDE.camp = false;
    SIDE.layers = [none(), none(), none(), none()]; SIDE.clouds = []; SIDE.skyOn = false; SIDE.birds = []; SIDE.birdsOk = false; SIDE.rng = r;
    SIDE.lamp = .3; SIDE.innX = .37;
    return;
  }
  sideBackdrop(S, hor, gy);
  const variants = list => list.flatMap(p => [sideProp(S, p), sideProp(S, p)]);
  const layer = (list, base, sp, gap) => ({imgs:variants(list), base, sp, gap, items:[]});
  SIDE.gy = gy; SIDE.hor = hor; SIDE.S = S; SIDE.hero = sideHero(S);
  SIDE.layers = [layer(set.mid, gy - 2, PACE.mid, [8, 40]), layer(set.near, gy - 1, PACE.near, [12, 38]), layer(set.fg, gy + 6, PACE.fg, [7, 26]), layer(frontSet(set), H + 1, PACE.front, [12, 40])];
  for (const L of SIDE.layers) { if (!L.imgs.length) continue; let x = -r() * 20; while (x < W + 40) { const img = pk(S, L.imgs); L.items.push({img, x}); x += img.width + L.gap[0] + r() * (L.gap[1] - L.gap[0]); } }
  SIDE.clouds = [];
  SIDE.skyOn = !P.inside(state);
  SIDE.camp = atFire();
  if (SIDE.camp) {
    const {ctx} = S, fx = Math.round(W * .58);
    if (SIDE.layers[0].imgs.length) for (let i = 0; i < 2; i++) { const img = pk(S, SIDE.layers[0].imgs); ctx.drawImage(img, Math.round(W * (.02 + i * .14) + r() * 6), gy - 2 - img.height); }
    const tx = Math.round(W * .82);
    ctx.fillStyle = S.c("#8a7a58"); ctx.beginPath(); ctx.moveTo(tx - 11, gy); ctx.lineTo(tx, gy - 15); ctx.lineTo(tx + 11, gy); ctx.fill();
    ctx.fillStyle = S.c("#6a5a40"); ctx.beginPath(); ctx.moveTo(tx, gy - 15); ctx.lineTo(tx + 11, gy); ctx.lineTo(tx + 4, gy); ctx.fill();
    ctx.fillStyle = S.c("#1a1612"); ctx.beginPath(); ctx.moveTo(tx - 3, gy); ctx.lineTo(tx, gy - 8); ctx.lineTo(tx + 3, gy); ctx.fill();
    ctx.fillStyle = S.c("#5a5048"); for (let a = 0; a < 6.28; a += .9) ctx.fillRect(fx + Math.cos(a) * 5 | 0, gy + Math.sin(a) * 1.5 | 0, 2, 1);
    ctx.fillStyle = S.c("#4a3424"); ctx.fillRect(fx - 4, gy - 1, 8, 2);
    S.anchors.fire = [fx, gy - 1];
    SIDE.campX = (fx - 21) / W;
  }
  SIDE.birds = []; SIDE.nextBird = 0; SIDE.rng = r;
  const ph = S.P.key; SIDE.lamp = ph === "night" ? .55 : ph === "dusk" ? .32 : .12;
  SIDE.birdsOk = SIDE.skyOn && ph !== "night" && !/storm|blizzard|rain/.test(S.w);
}
