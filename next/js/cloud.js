"use strict";
/* inside Telegram the save is also kept in Telegram's cloud (CloudStorage): it belongs to the account,
   so progress survives a cleared app cache and follows the player to the phone, the tablet and the desktop.
   Values are capped at 4096 characters, so the JSON goes up in chunks, into two slots in turn. "svhead" names the
   complete copies, newest first ("slot|chunks|savedAt|hash;..."), and is written only after every chunk has landed:
   an interrupted write never touches the last good copy. "svmeta" + "sv0.." is the older layout: read, never written. */
const CK = {head:"nxhead", slots:["nxa", "nxb"], owner:"nxowner", oldMeta:"nxmeta", oldSlot:"nxv"};
const CK_OLD = {head:"svhead", oldMeta:"svmeta", oldSlot:"sv"}; /* the published game: only ever read, to bring its hero over once */
const CLOUD = {ready:false, timer:0, adopting:false, ok:false, kicked:false, poll:0, busy:false, again:false, slot:"", entry:"", tries:0, retry:0};
const CLOUD_CHUNK = 1800, CLOUD_WAIT = 9000;
function cloudStore(){ const cs = tg && tg.CloudStorage; return cs && tg.isVersionAtLeast && tg.isVersionAtLeast("6.9") ? cs : null; }
const textHash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
/* a cloud callback that fires exactly once, with an error if Telegram never answers */
function cloudOnce(cb){
  let done = false;
  const t = setTimeout(() => { if (!done) { done = true; cb("timeout"); } }, CLOUD_WAIT);
  return (err, v) => { if (done) return; done = true; clearTimeout(t); cb(err, v); };
}
/* which of two saves to keep: the newer one, unless it is clearly another, younger hero (level and experience never
   go down, so a newer save with less of them is a stray new game) and the player did not ask to start over */
const saveRank = s => (s.level || 1) * 1e7 + (s.xp || 0);
function betterSave(a, b){
  if (!a || !b) return a || b;
  const [nw, old] = (b.savedAt || 0) > (a.savedAt || 0) ? [b, a] : [a, b];
  return saveRank(nw) >= saveRank(old) || (nw.resetAt || 0) > (old.savedAt || 0) ? nw : old;
}
/* cb(err) if the cloud could not be read; cb(null, save or null) if it answered */
function cloudRead(cb, K = CK){
  const cs = cloudStore(); if (!cs) return cb("no cloud");
  cs.getItems([K.head, K.oldMeta], cloudOnce((err, v) => {
    if (err || !v) return cb(err || "empty answer");
    const list = String(v[K.head] || "").split(";").filter(Boolean).map(e => { const [slot, n, at, hash] = e.split("|"); return {slot, n:+n, hash, entry:e}; });
    const om = String(v[K.oldMeta] || "").split("|"); if (+om[0]) list.push({slot:K.oldSlot, n:+om[0], hash:null, entry:""});
    const keys = list.flatMap(c => Array.from({length:c.n}, (_, i) => c.slot + i));
    if (!keys.length) return cb(null, null);
    cs.getItems(keys, cloudOnce((e2, vals) => {
      if (e2 || !vals) return cb(e2 || "empty answer");
      let best = null, from = null;
      for (const c of list) {
        const js = Array.from({length:c.n}, (_, i) => vals[c.slot + i] || "").join("");
        if (c.hash != null && textHash(js) !== c.hash) continue;
        let s = null; try { s = JSON.parse(js); } catch (e) {}
        if (!s || !s.equip) continue;
        if (betterSave(best, s) === s) { best = s; from = c; }
      }
      if (K === CK) CLOUD.slot = from ? from.slot : ""; if (K === CK) CLOUD.entry = from ? from.entry : "";
      cb(null, best);
    }));
  }));
}
/* one device at a time: the device that opened the game last owns the save ("svowner" = "session|time");
   the others notice it (on every save and every few seconds), stop saving and offer to continue there */
const SESS_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
function cloudClaim(){
  const cs = cloudStore(); if (!cs) return;
  cs.setItem(CK.owner, SESS_ID + "|" + Date.now());
  clearInterval(CLOUD.poll); CLOUD.poll = setInterval(() => { if (!document.hidden) cloudOwner(); }, 8000);
}
function cloudOwner(then, fail){
  const cs = cloudStore(); if (!cs || CLOUD.kicked) return;
  cs.getItem(CK.owner, cloudOnce((err, v) => {
    if (CLOUD.kicked) return;
    if (err) return fail && fail();
    const id = String(v || "").split("|")[0];
    if (id && id !== SESS_ID) return cloudKicked();
    then && then();
  }));
}
function cloudKicked(){
  if (CLOUD.kicked) return;
  CLOUD.kicked = true; clearInterval(CLOUD.poll); clearTimeout(CLOUD.timer);
  endTrip(); clearTimeout(innTimer); if (SND.ctx) SND.ctx.suspend();
  const ov = document.createElement("div");
  ov.className = "overlay kick-ov"; ov.id = "kickOv";
  ov.innerHTML = `<div class="frame sheet" role="alertdialog" aria-modal="true">${sheetHead("moon", esc(state.name), "Игра открыта на другом устройстве")}
    <p>Вы продолжили путь на другом устройстве. Чтобы ничего не потерялось, здесь игра остановлена и больше не сохраняется.</p>
    <p class="note">Нажмите «Продолжить здесь» — игра загрузит последнее сохранение из облака, а другое устройство остановится.</p>
    <div class="row"><button class="btn primary" id="kickHere" type="button"><span>Продолжить здесь</span></button></div></div>`;
  document.body.appendChild(ov); decorate(ov);
  ov.querySelector("#kickHere").addEventListener("click", cloudTakeBack);
}
/* put a cloud save on this device; what was here before stays next to it, just in case */
function keepLocal(s){
  try {
    const was = localStorage.getItem(SAVE_KEY), js = JSON.stringify(s);
    if (was && was !== js) localStorage.setItem(SAVE_KEY + ".before", was);
    localStorage.setItem(SAVE_KEY, js);
    return localStorage.getItem(SAVE_KEY) === js;
  } catch (e) { return false; }
}
/* take the game back: fetch the newest cloud save into this device, then start over from it */
function cloudTakeBack(){
  const b = $("#kickHere"), say1 = t => { if (b) { b.disabled = t === "Загружаем…"; b.querySelector("span").textContent = t; } };
  say1("Загружаем…");
  cloudRead((err, s) => {
    if (err) return say1("Нет связи. Попробовать ещё раз");
    CLOUD.adopting = true;
    if (s) keepLocal(s);
    location.reload();
  });
}
function cloudPush(now){
  const cs = cloudStore(); if (!cs || !CLOUD.ready || CLOUD.adopting || CLOUD.kicked) return;
  clearTimeout(CLOUD.timer);
  if (!now) { CLOUD.timer = setTimeout(() => cloudPush(true), 1200); return; }
  if (CLOUD.busy) { CLOUD.again = true; return; } /* one write at a time, or two saves would mix in one slot */
  CLOUD.busy = true;
  const end = ok => {
    CLOUD.busy = false; CLOUD.ok = ok; CLOUD.tries = ok ? 0 : CLOUD.tries + 1;
    if (!ok) { clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(() => cloudPush(true), 5000); }
    else if (CLOUD.again) cloudPush(true);
  };
  cloudOwner(() => {
    CLOUD.again = false;
    const js = JSON.stringify(state), parts = [], slot = CLOUD.slot === CK.slots[0] ? CK.slots[1] : CK.slots[0];
    for (let i = 0; i < js.length; i += CLOUD_CHUNK) parts.push(js.slice(i, i + CLOUD_CHUNK));
    const entry = [slot, parts.length, state.savedAt || 0, textHash(js)].join("|");
    let left = parts.length, fail = false;
    parts.forEach((p, i) => cs.setItem(slot + i, p, cloudOnce(err => {
      if (err) fail = true;
      if (--left) return;
      if (fail) return end(false);
      cs.setItem(CK.head, entry + (CLOUD.entry ? ";" + CLOUD.entry : ""), cloudOnce(e2 => {
        if (!e2) { CLOUD.slot = slot; CLOUD.entry = entry; }
        end(!e2);
      }));
    })));
  }, () => end(false));
}
/* the cloud did not answer. Nothing may be written there until it does: this device cannot know what it would erase */
function cloudFailed(){
  CLOUD.tries++;
  clearTimeout(CLOUD.retry); CLOUD.retry = setTimeout(cloudPull, CLOUD.tries < 3 ? 1500 : 10000);
  if (BOOT || CLOUD.tries < 2 || $("#cloudOv")) return;
  const ov = document.createElement("div");
  ov.className = "overlay kick-ov"; ov.id = "cloudOv";
  ov.innerHTML = `<div class="frame sheet" role="alertdialog" aria-modal="true">${sheetHead("cloud", "Облако Telegram", "Сохранение пока не загрузилось")}
    <p>Не получилось связаться с облаком. Если у вас уже есть герой, он не пропал: игра подождёт, пока облако ответит.</p>
    <p class="note">Попытки повторяются сами каждые несколько секунд.</p>
    <div class="row"><button class="btn primary" id="cloudAgain" type="button"><span>Попробовать сейчас</span></button></div></div>`;
  document.body.appendChild(ov); decorate(ov);
  ov.querySelector("#cloudAgain").addEventListener("click", cloudPull);
}
function cloudPull(){
  if (!cloudStore() || CLOUD.ready || CLOUD.adopting) return;
  clearTimeout(CLOUD.retry);
  cloudRead((err, s) => {
    if (CLOUD.ready || CLOUD.adopting) return;
    if (err) return cloudFailed();
    if (s) return cloudSettle(s, !BOOT_OWN);
    /* nothing of the reworked game in the cloud yet: the hero of the published one may be there */
    if (BOOT_OWN && (BOOT.from || BOOT.resetAt)) return cloudSettle(null);
    cloudRead((e2, old) => {
      if (CLOUD.ready || CLOUD.adopting) return;
      if (e2) return cloudFailed();
      cloudSettle(upgradeSave(old, freshState));
    }, CK_OLD);
  });
}
/* the cloud answered with s (null = nothing there). always = take it whatever this device has */
function cloudSettle(s, always){
    s = s && upgradeSave(s, freshState); const ov = $("#cloudOv"); if (ov) ov.remove();
    if (!s || !always && BOOT && betterSave(BOOT, s) === BOOT) { CLOUD.ready = true; cloudClaim(); cloudPush(true); return; }
    /* the cloud copy wins: take it. Prefer a clean reload; without localStorage swap the state in place */
    CLOUD.adopting = true; endTrip(); clearTimeout(innTimer);
    if (keepLocal(s)) { location.reload(); return; }
    CLOUD.adopting = false; state = s; bgKey = ""; renderLog(); if (typeof bootJourney === "function") bootJourney(); commit(); CLOUD.ready = true; CLOUD.ok = true; cloudClaim();
}
/* closing the Mini App right after a move: send the save at once */
document.addEventListener("visibilitychange", () => { if (document.hidden) cloudPush(true); else if (CLOUD.ready) cloudOwner(); });
window.addEventListener("pagehide", () => cloudPush(true));
