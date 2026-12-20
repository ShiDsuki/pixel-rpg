"use strict";
/* ================= preparation by a fire: techniques, skills, saved sets; the smith; the skills page of the journal ================= */
const PREP = {tab:"tech"};
const learnNote = id => {
  const t = X.SKILLS[id], l = t.learn; if (!l) return t.spell ? "Изучается по книге." : "";
  return `Практика: ${l.txt.charAt(0).toLowerCase() + l.txt.slice(1)}, ${Math.min(l.n, state.skills.marks[l.mark] || 0)} из ${l.n}.`;
};
const WON = {sword:"мечом без щита", shield:"со щитом", great:"двуручным оружием", dagger:"кинжалом", bow:"луком"};
/* the mentor wants to see the weapon in use first */
const trialNote = id => { const w = X.trial(state, id); return w ? ` Наставник: победы ${WON[X.SKILLS[id].kit]}, ${w[0]} из ${w[1]}.` : ""; };
/* the button of one skill: take it, put it away, or pay the mentor of the main camp for the lesson */
function skillRow(id, list, o = {}){
  const s = state, t = X.SKILLS[id], l = t.learn, can = byFire(), known = X.knows(s, id), on = list === "first" ? X.firstOf(s) === id : s.skills[list].includes(id);
  const btn = !known ? l && loc().main && can ? `<button class="btn" data-lesson="${id}"${X.canBuy(s, id) ? "" : " disabled"}>${icon("coins")}<span>Урок · ${l.price}</span></button>` : `<span class="q-prog">не изучено</span>`
    : on && list === "first" ? `<span class="q-prog">выбран</span>` : `<button class="btn${on ? "" : " primary"}" data-${list}="${id}"${can ? "" : " disabled"}><span>${on ? "Убрать" : "Выбрать"}</span></button>`;
  const lack = list !== "pass" && list !== "calm" && known ? X.lacks(s, id) : "";
  const idle = list === "pass" && known ? X.idle(s, id) : "";
  const cost = t.spell ? ` ${SPELLS[id].cost} маны.` : "", cd = BALANCE.tech[id] && BALANCE.tech[id].cd ? ` Восстановление: ${R.turns(BALANCE.tech[id].cd)}.` : "";
  return `<div class="quest${on ? " on" : ""}"><b>${icon(t.icon)}${t.name}</b>${btn}<p>${t.desc}${cost}${cd}${lack ? ` <em>${lack}.</em>` : ""}${idle ? ` <em class="idle">Сейчас не сработает. ${idle}.</em>` : ""}${known ? "" : ` <em>${learnNote(id)}${loc().main ? trialNote(id) : ""}</em>`}</p></div>`;
}
function prepTech(){
  const s = state, k = X.kit(s), slots = X.prepared(s), known = id => X.knows(s, id);
  const common = Object.keys(TECH).filter(id => !TECH[id].kit || TECH[id].kit === k && X.firstOf(s) !== id && known(id) || TECH[id].kit !== k && (s.skills.others.includes(id) || known(id) && !X.lacks(s, id)));
  return `<div class="slots3">${[0, 1, 2].map(i => { const id = slots[i]; return id ? `<div class="${X.lacks(s, id) ? "off" : ""}">${icon(TECH[id].icon)}${TECH[id].name}${X.lacks(s, id) ? `<small>${X.lacks(s, id)}</small>` : ""}</div>` : `<div class="off">${icon("star")}Пусто${i && s.skills.others[i - 1] ? `<small>«${TECH[s.skills.others[i - 1]].name}» уже на первом месте</small>` : ""}</div>`; }).join("")}</div>`
    + `<h4>Первое место · ${KITS[k].toLowerCase()}</h4>` + (Object.keys(TECH).filter(id => TECH[id].kit === k).map(id => skillRow(id, "first")).join("") || `<p class="note">Возьмите в руки оружие: у каждого свои умения.</p>`)
    + `<h4>Ещё два места</h4>` + common.sort((a, b) => known(b) - known(a)).map(id => skillRow(id, "others")).join("");
}
const prepSkills = () => `<h4>В бою · ${state.skills.pass.length} из 3</h4>${Object.keys(PASS).map(id => skillRow(id, "pass")).join("")}<h4>В дороге · ${state.skills.calm.length} из 2</h4>${Object.keys(CALM).map(id => skillRow(id, "calm")).join("")}`;
function prepSets(){
  const s = state, main = !!loc().main, can = byFire();
  return `<p class="note">Комплект хранит надетые вещи, умения и навыки. ${main ? "Недостающее возьмётся из сумки и сундука." : "На привале вещи берутся только из сумки."}</p>` + s.sets.map((x, i) => {
    const gone = x ? X.missing(s, x, main) : [], w = x && x.equip.weapon;
    return `<div class="quest"><input class="setname" data-name="${i}" maxlength="24" aria-label="Название комплекта ${i + 1}" value="${esc(x ? x.name : "Комплект " + (i + 1))}"${x ? "" : " disabled"}><span class="setbtns">${x ? `<button class="btn primary" data-wear="${i}"${can ? "" : " disabled"}><span>Надеть</span></button>` : ""}<button class="btn" data-keep="${i}"${can ? "" : " disabled"}><span>Записать</span></button></span>
      <p>${x ? `${w ? ITEMS[w].name : "Без оружия"}${x.equip.shield ? `, ${ITEMS[x.equip.shield].name.toLowerCase()}` : ""}. Умения: ${x.others.map(id => TECH[id].name.toLowerCase()).join(", ") || "нет"}. Защита во сне: ${(w => `${WATCH[w.style].name.toLowerCase()}, ${potionsWord(w.potions).toLowerCase()}`)(X.watchOf(x))}.${gone.length ? ` <em>Нет под рукой: ${gone.map(id => ITEMS[id].name.toLowerCase()).join(", ")}.</em>` : ""}` : "Пусто. «Записать» сохранит то, что на вас сейчас."}</p></div>`;
  }).join("");
}
function prepContent(tab){
  const s = state; if (tab) PREP.tab = tab;
  const can = byFire();
  const note = can ? loc().main && PREP.tab !== "sets" ? `<p class="note">У вас ${s.gold} золота. Наставник у костра учит за плату, а практика учит сама.</p>` : "" : `<p class="note">Для смены умений и навыков нужен привал или огонь поселения.</p>`;
  const about = {tech:"Умения вы применяете в бою сами.", skills:"Подготовленные навыки срабатывают сами, когда для них есть условия."}[PREP.tab];
  return {html:(about ? `<p class="note">${about}</p>` : "") + note + {tech:prepTech, skills:prepSkills, sets:prepSets}[PREP.tab](), handle:ev => {
    const q = k => { const b = ev.target.closest(`[data-${k}]`); return b && !b.disabled ? b.getAttribute("data-" + k) : null; };
    let v;

    if (!byFire()) return false;
    let cmd = null;
    if (v = q("lesson")) cmd = {k:"lesson", id:v};
    else if (v = q("first")) cmd = {k:"first", id:v};
    else if (v = q("others")) cmd = {k:"toggle", list:"others", id:v};
    else if (v = q("pass")) cmd = {k:"toggle", list:"pass", id:v};
    else if (v = q("calm")) cmd = {k:"toggle", list:"calm", id:v};
    else if (v = q("keep")) cmd = {k:"keepSet", i:+v};
    else if (v = q("wear")) cmd = {k:"wearSet", i:+v};
    if (!cmd) return false;
    snd("click"); send(cmd); return true;
  }};
}
function showPrep(tab){ openHero(tab || "tech"); }

/* the window of one skill, opened by its name in the log, in the chat or in another description. Looking takes no turn */
const skillKind = id => { const t = X.SKILLS[id]; return t.spell ? "Заклинание" : PASS[id] ? "Навык в бою" : CALM[id] ? "Навык в дороге" : t.kit ? `Умение · ${KITS[t.kit].toLowerCase()}` : "Умение · общее"; };
const dot = t => t.replace(/\.?$/, ".");
function showSkill(id){
  const s = state, t = X.SKILLS[id]; if (!t) return;
  const known = X.knows(s, id), cd = (BALANCE.tech[id] || {}).cd, on = X.prepared(s).includes(id) || s.skills.pass.includes(id) || s.skills.calm.includes(id);
  const lack = known && TECH[id] ? X.lacks(s, id) : "", fight = s.mode === "combat" && X.prepared(s).includes(id) ? X.block(s, id) || (X.hint(s, id) || [])[0] : "";
  const facts = [t.spell && `${SPELLS[id].cost} маны`, cd && `Восстановление: ${R.turns(cd)}`, known ? on ? "Подготовлено" : "Изучено" : "Не изучено"].filter(Boolean);
  openSheet(sheetHead(t.icon, skillKind(id), t.name) + `<p>${skillRefs(t.desc, X.SKILLS)}</p><p class="note">${facts.join(" · ")}</p>${lack ? `<p class="note">${dot(lack)}</p>` : ""}${fight ? `<p class="note">Сейчас: ${dot(fight.charAt(0).toLowerCase() + fight.slice(1))}</p>` : ""}${known ? "" : `<p class="note">${learnNote(id)}</p>`}`,
    [{label:"Вставить в чат", icon:"scroll", fn:() => { closeSheet(); skillToChat(id); return true; }}],
    ev => { const a = ev.target.closest("[data-skill]"); if (!a) return false; showSkill(a.dataset.skill); return true; });
}
/* only puts the name into the line; the player sends it himself */
function skillToChat(id){
  const inp = $("#sayInput"), add = `«${X.SKILLS[id].name}»`, was = inp.value.trim(), now = was ? was + " " + add : add;
  setLogTab("chat"); if (!(inp.maxLength > 0 && now.length > inp.maxLength)) inp.value = now + (inp.maxLength > 0 && now.length >= inp.maxLength ? "" : " "); inp.focus();
}

/* --- the smith --- */
function showSmith(){
  const s = state, max = R.forgeMax(s), ids = [...new Set([...Object.values(s.equip).filter(Boolean), ...s.inv.map(x => x.id)])].filter(id => R.forgeKind(id));
  const old = $("#ov .sheet"), top = old ? old.scrollTop : 0;
  const rows = ids.map(id => {
    const it = ITEMS[id], n = R.forged(s, id), full = n >= max, p = R.forgePrice(s, id), on = Object.values(s.equip).includes(id);
    return `<div class="quest${on ? " on" : ""}"><b><span class="t-${it.tone}">${itemIcon(it)}</span>${it.name}${n ? " +" + n : ""}</b>${full ? `<span class="q-prog">пока предел</span>` : `<button class="btn" data-forge="${id}"${s.gold < p ? " disabled" : ""}>${icon("coins")}<span>${p}</span></button>`}<p>${R.forgeKind(id) === "atk" ? "Атака" : "Защита"} ${(it.atk && R.forgeKind(id) === "atk" ? it.atk : it.def || 0) + n}${full ? "" : ` → ${(it.atk && R.forgeKind(id) === "atk" ? it.atk : it.def || 0) + n + 1}`}${on ? " · надето" : ""}</p></div>`;
  }).join("");
  openSheet(sheetHead("axe", `У вас ${s.gold} золота`, "Кузнец") + `<p>«Вещь помнит руку, — говорит кузнец. — Доброе оружие можно править хоть всю жизнь».</p><p class="note">Сейчас кузнец улучшает вещи до +${max}. Следующая ступень откроется на версте ${(max - BALANCE.forge.start + 1) * BALANCE.forge.every}.</p>${rows || `<p class="note">Нечего улучшать.</p>`}`, [], ev => {
    const b = ev.target.closest("[data-forge]"); if (!b || b.disabled) return false;
    send({k:"forge", id:b.dataset.forge}, again(showSmith)); return true;
  });
  const sh = $("#ov .sheet"); if (sh) sh.scrollTop = top;
}

/* --- the journal: everything known and how the rest is learned --- */
function pageSkills(){
  const s = state, all = Object.keys(X.SKILLS), known = id => X.knows(s, id);
  const kind = id => TECH[id] ? TECH[id].spell ? "заклинание" : TECH[id].kit ? KITS[TECH[id].kit].toLowerCase() : "общее умение" : PASS[id] ? "боевой навык" : "дорожный навык";
  if (bookWide() && BOOK.sel == null) BOOK.sel = all[0];
  const row = id => `<button class="jrow${BOOK.sel === id ? " on" : ""}${known(id) ? "" : " unk"}" data-jsel="${id}"><i class="gem ${known(id) ? "g-act" : "g-past"}"></i><span><b>${X.SKILLS[id].name}</b><small>${kind(id)}</small></span>${X.SKILLS[id].learn && !known(id) ? `<em>${Math.min(X.SKILLS[id].learn.n, s.skills.marks[X.SKILLS[id].learn.mark] || 0)} / ${X.SKILLS[id].learn.n}</em>` : "<em></em>"}</button>`;
  const left = `<h2 class="pg-h">Изученное</h2>${jOrn()}<div class="jcols"><span>Изучено</span><span>${all.filter(known).length} из ${all.length}</span></div>${all.filter(known).map(row).join("")}<div class="jcols"><span>Ещё не изучено</span><span>Практика</span></div>${all.filter(id => !known(id)).map(row).join("")}`;
  const id = X.SKILLS[BOOK.sel] ? BOOK.sel : null;
  if (!id) return [left, jPlace("swords", "Выберите умение или навык, чтобы прочитать о нём.")];
  const t = X.SKILLS[id], need = TECH[id] && TECH[id].need;
  return [left, `<div class="jd"><h3>${t.name}</h3><div class="st${known(id) ? " ok" : ""}">${known(id) ? "Изучено" : "Ещё не изучено"} · ${kind(id)}</div>${jOrn()}<p>${t.desc}</p>
    ${need ? `<p class="where">${icon("sword")}${[need.shield && "нужен щит", need.cls && need.cls.map(c => ({sword:"меч", great:"двуручное оружие", dagger:"кинжал", bow:"лук"})[c]).join(", "), need.free && "свободная рука"].filter(Boolean).join(" · ")}</p>` : ""}
    ${known(id) ? "" : `<p>${learnNote(id)}${t.learn ? ` Или урок у наставника в главном лагере: ${t.learn.price} золота.${trialNote(id)}` : ""}</p>${t.learn ? `<p><small>Отметка даётся один раз за бой и только с врагом не слабее, чем на ${BALANCE.practice.range} вёрст ниже самой дальней из открытых.</small></p>` : ""}`}</div>`];
}
