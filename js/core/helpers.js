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
const itemIcon = it => it.px ? `<img class="ic px" src="${it.px}" alt="" aria-hidden="true">` : it.mark ? `<svg class="ic marked" aria-hidden="true"><use href="#i-${it.icon}" x="22%" width="78%" height="78%"/><use href="#i-${it.mark}" y="50%" width="50%" height="50%"/></svg>` : icon(it.icon); /* mark = a small sign in the corner: which book or scroll it is */
/* names of skills in the log and the chat. The world marks them itself (<span data-skill>), names in quotes are found here;
   in the chat a name also counts without quotes when it is written as in the game, with a capital letter. The text is already escaped */
const SKILL_FORMS = {"парирования":"deflect", "парированием":"deflect", "ударом кромкой щита":"rim", "отвод":"deflect", "кромка щита":"rim", "в щель":"gap", "на слух":"listen", "ответный шаг":"riposte", "лёгкий шаг":"shadow", /* the second half are names of before: old logs still hold them */ "отвода":"deflect", "отводом":"deflect", "кромкой щита":"rim", "финта":"feint", "полумечом":"halfsword", "подреза":"slash", "отскока":"stepback", "отскоком":"stepback"};
const skillRefs = (() => {
  let byName, quoted, plain; const link = (id, txt) => `<span class="skill-ref" role="button" tabindex="0" data-skill="${id}">${txt}</span>`;
  return (html, skills, chat) => {
    if (!byName) {
      byName = {...SKILL_FORMS}; for (const id in skills) byName[skills[id].name.toLowerCase()] = id;
      const names = Object.values(skills).map(x => x.name).sort((a, b) => b.length - a.length);
      quoted = /(«|&quot;|\[)([^«»&"<>\[\]]{3,24})(»|&quot;|\])/g; plain = new RegExp(`(?<![\\p{L}\\d])(?:${names.join("|")})(?![\\p{L}\\d])`, "gu");
    }
    const found = html.replace(/<span data-skill="(\w+)">([^<]*)<\/span>/g, (all, id, txt) => skills[id] ? link(id, txt) : txt)
      .replace(quoted, (all, a, txt, b) => { const id = byName[txt.trim().toLowerCase()]; return id ? a + link(id, txt) + b : all; });
    return chat ? found.split(/(<span class="skill-ref".*?<\/span>)/).map((part, i) => i % 2 ? part : part.replace(plain, txt => link(byName[txt.toLowerCase()], txt))).join("") : found;
  };
})();
const IREF = id => `<span class="item-ref">${ITEMS[id].name}</span>`;
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
