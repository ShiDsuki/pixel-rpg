"use strict";
/* every number that tunes the game lives here: the rules (core/rules.js) read it, nothing else hard-codes it */
const BALANCE = {
  hero:{hp:90, hpPerLevel:10, mp:45, mpPerLevel:5, atk:3, atkPerLevel:1, crit:.08, critMul:1.8, flee:.45},
  xp:{base:25, perLevel:15, perLevel2:5, perFrontier:.1, restBonus:.05},
  bag:20, res:12, chest:60, /* cells for things, for resources, in the chest */
  pouch:{places:4, start:["hp_potion", "mp_potion", null, null]}, /* potions at hand in a fight: one kind on a place, any number of it */
  belt:{places:2},          /* scrolls at hand in a fight, kept in the same pouch */
  scroll:{perFight:1, k:{fire:2, ice:1.5, heal:2}}, /* how many may be read in one fight; how much stronger than the spell of a hero of this level */
  path:{
    find:.05,                 /* chance of the way onward for one finished exploration: never grows, never guaranteed */
    hearthEvery:10, notes:40, fallGold:.2,
    work:{bolt:15, sneak:30, poles:30, trail:30, bricks:40, kindle:40},   /* seconds */
    slip:{base:.6, careful:.15, dark:.1},                                 /* getting past an ambush unseen; dark = night or fog */
    road:{home:90, out:30, first:10, homeMeets:[1, 2], outMeets:[0, 1], foe:.6}, /* seconds of walking, meetings on the way */
    events:{foe:.4, item:.18, coins:.14, trap:.05, lore:.23, den:.14, hearth:.16, glade:.16, herbs:.16, ask:.07}, nightFoe:.08, /* the last five only while there is something left to meet */
    again:.4,                 /* how readily the kind of place just left comes again */
    den:{foe:.5, loot:.25, trap:.1, lore:.15, fork:.5, chest:.6}, hoard:{items:2, coins:[18, 32]}, trick:.6,
  },
  /* a hunting glade: how many attempts it bears (its own, whoever hunts), real milliseconds of one, the chance of a catch,
     and the lengths on offer besides "until it is empty" (in attempts: a quarter of an hour, one, three, six hours) */
  hunt:{tries:12, scare:2 /* attempts a fight nearby costs */, step:300000, luck:.6, picks:[3, 12, 36, 72], gives:"raw_meat"},
  /* every other peaceful work is told by the same words; luck 1 = a whole attempt always brings its piece */
  herbs:{tries:6, step:300000, luck:1, picks:[3], gives:"herbs"},
  brew:{id:"herbs", n:3, mana:10}, /* drunk at once by any fire: so many bundles for up to so much mana */
  loot:[                      /* from = first frontier where it can be found, w = how often */
    {id:"hp_potion", from:1, w:24}, {id:"mp_potion", from:1, w:14}, {id:"gloves", from:1, w:6}, {id:"boots", from:1, w:6}, {id:"bone_dagger", from:1, w:6},
    {id:"hunting_bow", from:1, w:5}, {id:"iron_sword", from:2, w:6}, {id:"iron_helm", from:3, w:6}, {id:"ice_scroll", from:3, w:4}, {id:"cast_fire", from:2, w:3}, {id:"cast_ice", from:2, w:3}, {id:"cast_heal", from:2, w:3}, {id:"chainmail", from:6, w:5},
    {id:"blood_ring", from:8, w:4}, {id:"tower_shield", from:10, w:4}, {id:"yew_bow", from:12, w:4}, {id:"war_axe", from:20, w:3}, {id:"bandage", from:1, w:14}, {id:"greatsword", from:4, w:5},
  ],
  hit:{low:.85, high:1.15, armour:.5},
  foe:{low:.85, high:1.15, hpCurve:[26, 1.9, .003], atkCurve:[5, .72, .002], shakenBelow:.35},
  guard:{block:.2, shield:.35, left:.5, afterHeavy:1.25}, /* share of a blow that passes; a heavy one taken on guard opens the enemy */
  armour:{base:16, perFrontier:1},
  forge:{start:1, every:4, base:25, pow:1.5},   /* one more improvement for every 4 frontiers of the record */
  /* sleep by the fire in the wild: real milliseconds of one game hour (fed = after a meal), the chance of an attack in each, and how long the
     hero waits for the player before he defends himself (answer: the first move, think: the next ones, turn: his own pace, late: nobody was there) */
  camp:{hour:30000, fed:20000, day:.03, night:.05, answer:15000, think:30000, turn:3000, late:5000},
  /* how the hero defends a camp by himself: heal = below this share of health (%) he heals, keep = mana left for so many healings
     after fire or ice, fire = may finish with it, trade = how much better than a free blow fire must be to replace it (0 = never), frost = may finish with ice */
  watch:{
    attack:{heal:20, keep:0, fire:true, trade:1.15, frost:true}, careful:{heal:30, keep:1, fire:true, trade:0}, heal:{heal:45, keep:2, fire:true, trade:0}, retreat:{heal:35, keep:1, fire:false, trade:0},
    flee:{below:35, tries:2}, bold:50, idle:2, potions:2,
  },
  practice:{range:10, wins:2} /* wins = victories with a weapon before its second technique can be bought */,
  fight:{
    style:{hit:.5, heavy:.2, rush:.15, guard:.15}, /* how often an enemy does what; its own "style" overrides */
    blow:{hit:1.25, heavy:2.5, rush:1.7, shot:2.2}, open:1.5 /* a blow at an enemy who has opened */, foeGuard:.5, gust:.5,
    stepIn:.6, firstStep:.9, bowNear:.7, fleeFar:.25, closeStart:.3,             /* striking while closing in (firstStep: a sword with a free hand, the first turn, the enemy is coming); shooting at arm's length */
    kit:{fist:.6, sword:1.05, great:1.15, dagger:.95, bow:.8}, daggerDodge:.15, daggerCrit:.06,
  },
  tech:{ /* cd = turns of rest after use; feint.after = right after a parry; slash.soft = what is left of a rush that opens the wound, gap.opened = that rush lets the jab in (both with a free hand) */
    deflect:{cd:2, k:.9}, feint:{cd:1, good:2, after:1.7, bad:.9}, rim:{cd:2, k:.6}, bulwark:{cd:2, left:.12, next:1.6}, halfsword:{cd:1, k:1.15}, windup:{cd:3, k:2.7},
    slash:{cd:4, k:.7, bleed:.25, open:4, soft:.4}, gap:{cd:1, good:1.9, bad:1, opened:true}, aim:{cd:2, k:1.7}, legshot:{cd:2, k:.6}, stepback:{cd:4}, bandage:{heal:.18}, rend:{cd:4, k:.6, bleed:.28}, listen:{cd:2},
    fire:{cd:2, low:6, high:10, perLevel:1.2}, ice:{cd:3, low:5, high:8, perLevel:.6}, heal:{cd:2, low:20, high:28, perLevel:2},
  },
  lesson:{show:3, done:2, weak:.3}, /* a piece of advice in a fight: shown so many times at most, gone after so many good uses; below "weak" health attacks are not advised */
  pass:{sturdy:.7, press:1.4, riposte:1.3, scent:1.2, eye:1.15, shadow:.1, gritBelow:.33, grit:.15},
  calm:{careful:.6, guide:.06, haggle:1.2},
  drop:{normal:.45, elite:1},
  storm:{onFoe:.6, low:8, high:14},
};
if (typeof module === "object") module.exports = BALANCE;
