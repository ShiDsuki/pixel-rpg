"use strict";
/* ================= the rules, applied to the hero on this screen ================= */
for (const k in ITEM_PX) ITEMS[k].px = ITEM_PX[k];
const R = makeRules({ITEMS, ENEMIES, WEATHER, B:BALANCE});
const X = makeCombat({R, ITEMS, SPELLS, ENEMIES, TECH, PASS, CALM, WATCH, B:BALANCE});
const maxHp = () => R.maxHp(state), maxMp = () => R.maxMp(state), atk = () => R.atk(state), def = () => R.def(state);
const xpNext = () => R.xpNext(state), count = id => R.count(state, id);
const P = makePath({R, B:BALANCE, PLACES, ASKS, DENS, HAVENS, GROUNDS});
/* the same game the server runs: core/world.js decides, the screen only asks and shows */
const WORLD = makeWorld({R, X, P, ITEMS, SPELLS, ENEMIES, WEATHER, PLACES, ASKS, DENS, HAVENS, SIGNS, KITS, NOTES, TECH, PASS, CALM, WATCH, GROUNDS, B:BALANCE}, {fresh:() => freshState(), test:TEST, bots:true});
const {SEASONS, SHOP, REST_AT, REST_HEAL, ACH, innPrice} = WORLD;
const loc = () => WORLD.loc(state);
const season = () => WORLD.season(state), winter = () => WORLD.winter(state), seasonDaysLeft = () => WORLD.daysLeft(state);
const gameHour = () => WORLD.gameHour(state), hoursUntil = h => WORLD.hoursUntil(state, h), sellPrice = id => WORLD.sellPrice(state, id);
const byFire = () => WORLD.byFire(state); /* where preparation can be changed */
const atFire = () => state.mode === "camp" || !!loc().main && !state.inn && state.mode !== "dead"; /* the scene shows a fire and the hero beside it */
