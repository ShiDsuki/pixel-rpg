"use strict";
/* ================= the rules, applied to the hero on this screen ================= */
for (const k in ITEM_PX) ITEMS[k].px = ITEM_PX[k];
const R = makeRules({ITEMS, ENEMIES, WEATHER, B:BALANCE});
const X = makeCombat({R, ITEMS, SPELLS, ENEMIES, TECH, PASS, CALM, B:BALANCE});
const maxHp = () => R.maxHp(state), maxMp = () => R.maxMp(state), atk = () => R.atk(state), def = () => R.def(state);
const xpNext = () => R.xpNext(state), count = id => R.count(state, id);
const addItem = (id, n) => R.addItem(state, id, n), takeItem = id => R.takeItem(state, id);
const P = makePath({R, B:BALANCE, PLACES, ASKS});
const loc = () => PLACES[state.loc] || PLACES.camp;
const byFire = () => !state.sleeping && !state.act && (state.mode === "camp" || state.mode === "explore" && !!loc().main && !state.inn); /* where preparation can be changed */
const atFire = () => state.mode === "camp" || !!loc().main && !state.inn && state.mode !== "dead"; /* the scene shows a fire and the hero beside it */
