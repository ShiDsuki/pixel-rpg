"use strict";
/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const dice = makeDice(() => Math.random()), {rnd, pick, chance} = dice;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = (n, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const N = (v, k = "hurt") => `<b class="n n-${k}">${v}</b>`;
/* pixel icons from free packs — potions: "90 Free Potions" by Alex (CC BY 4.0); weapons and coin: 0x72 "DungeonTileset II" (CC0) */
const ITEM_PX = {
  hunting_bow:"assets/items/hunting_bow.png",
  yew_bow:"assets/items/yew_bow.png",
  hp_potion:"assets/items/hp_potion.png",
  mp_potion:"assets/items/mp_potion.png",
  rusty_sword:"assets/items/rusty_sword.png",
  iron_sword:"assets/items/iron_sword.png",
  bone_dagger:"assets/items/bone_dagger.png",
  war_axe:"assets/items/war_axe.png"};
const COIN_PX = "assets/items/coin.png";
document.querySelector(".gold img.coin")?.setAttribute("src", COIN_PX);
const itemIcon = it => it.px ? `<img class="ic px" src="${it.px}" alt="" aria-hidden="true">` : icon(it.icon);
const IREF = id => `<span class="item-ref">${ITEMS[id].name}</span>`;
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
