"use strict";
/* Where the game server is. Empty = the game runs on this device alone, as before.
   When the game is opened from its own server, the server hands out this file with its address filled in. */
const SERVER_URL = "";
const ONLINE = !!SERVER_URL;
/* ?test in the address opens "Проверка" in the settings; a real server ignores it */
const TEST = /[?&]test\b/.test(location.search);
