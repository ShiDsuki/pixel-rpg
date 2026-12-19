"use strict";
/* ================= data ================= */
const SLOTS = {
  head:{name:"Голова", icon:"hood"}, chest:{name:"Тело", icon:"armor"}, hands:{name:"Руки", icon:"gloves"}, feet:{name:"Ноги", icon:"boots"},
  amulet:{name:"Шея", icon:"amulet"}, ring:{name:"Палец", icon:"ring"}, weapon:{name:"Оружие", icon:"sword"}, shield:{name:"Левая рука", icon:"shield"}
};
const LEFT = ["head","chest","hands","feet"], RIGHT = ["amulet","ring","weapon","shield"];

const ITEMS = {
  rusty_sword:{name:"Ржавый меч", icon:"sword", tone:"steel", slot:"weapon", atk:3, vis:"sword", kind:"Оружие", desc:"Старый клинок с зазубринами. Лучше, чем ничего."},
  iron_sword:{name:"Железный меч", icon:"sword", tone:"steel", slot:"weapon", atk:6, vis:"sword", kind:"Оружие", desc:"Добротная работа деревенского кузнеца. Держит заточку."},
  bone_dagger:{name:"Костяной кинжал", icon:"dagger", tone:"bone", slot:"weapon", atk:4, crit:.12, cls:"dagger", vis:"dagger", kind:"Оружие", desc:"Лёгкий и злой. Чаще находит щели в броне."},
  hunting_bow:{name:"Охотничий лук", icon:"sword", tone:"steel", slot:"weapon", atk:5, crit:.08, cls:"bow", vis:"bow", two:1, kind:"Оружие · лук", desc:"Тетива из жил, стрелы с гусиным пером. Сильнее всего бьёт издали."},
  yew_bow:{name:"Тисовый лук", icon:"sword", tone:"steel", slot:"weapon", atk:8, crit:.12, cls:"bow", vis:"bow", two:1, kind:"Оружие · лук", desc:"Длинный лук из старого тиса. Натянуть его может не каждый, но стрела пробивает кольчугу."},
  greatsword:{name:"Двуручный меч", icon:"sword", tone:"steel", slot:"weapon", atk:8, cls:"great", two:1, vis:"great", kind:"Оружие · двуручное", desc:"Тяжёлый длинный клинок. Держать его приходится обеими руками, зато броня перед ним мало что значит."},
  war_axe:{name:"Секира палача", icon:"axe", tone:"steel", slot:"weapon", atk:10, cls:"great", two:1, vis:"axe", kind:"Оружие · двуручное", desc:"Тяжёлая. На лезвии засохло что-то тёмное."},
  wood_shield:{name:"Деревянный щит", icon:"shield", tone:"wood", slot:"shield", def:2, kind:"Щит", desc:"Обитый кожей щит. С ним защита в бою крепче и доступны приёмы щита."},
  tower_shield:{name:"Щит стража", icon:"shield", tone:"steel", slot:"shield", def:4, block:.1, kind:"Щит", desc:"Окованный железом щит склепной стражи. Чаще принимает удар целиком."},
  hood:{name:"Капюшон странника", icon:"hood", tone:"cloth", slot:"head", def:1, kind:"Голова", desc:"Выцветшая шерсть. Прячет лицо и немного — от дождя."},
  iron_helm:{name:"Железный шлем", icon:"helm", tone:"steel", slot:"head", def:3, kind:"Голова", desc:"Вмятина на виске говорит о прошлом владельце больше, чем хотелось бы."},
  leather:{name:"Кожаная куртка", icon:"armor", tone:"leather", slot:"chest", def:2, kind:"Доспех", desc:"Потёртая, но крепкая. Пахнет дымом костров."},
  chainmail:{name:"Кольчуга", icon:"armor", tone:"steel", slot:"chest", def:5, kind:"Доспех", desc:"Тяжёлые кольца звенят при каждом шаге."},
  gloves:{name:"Перчатки ловкача", icon:"gloves", tone:"leather", slot:"hands", def:1, atk:1, kind:"Руки", desc:"Тонкая кожа. Рукоять не скользит даже в крови."},
  boots:{name:"Сапоги следопыта", icon:"boots", tone:"leather", slot:"feet", def:1, flee:.2, kind:"Ноги", desc:"Мягкая подошва. Убегать в них заметно проще."},
  blood_ring:{name:"Кольцо крови", icon:"ring", tone:"blood", slot:"ring", atk:2, crit:.05, kind:"Кольцо", desc:"Камень тёплый на ощупь и будто пульсирует."},
  moon_amulet:{name:"Лунный амулет", icon:"amulet", tone:"mana", slot:"amulet", mp:15, kind:"Амулет", desc:"Серебро, потемневшее от времени. Под луной камень светится."},
  hp_potion:{name:"Зелье здоровья", icon:"potion", tone:"blood", use:"heal", power:35, stack:true, kind:"Зелье", desc:"Густое, горькое, с привкусом железа."},
  mp_potion:{name:"Зелье маны", icon:"potion", tone:"mana", use:"mana", power:25, stack:true, kind:"Зелье", desc:"Холодное, как вода из горного ручья. Покалывает язык."},
  bandage:{name:"Бинт", icon:"heal", tone:"cloth", stack:true, kind:"Припас", desc:"Чистая полоса льна. Нужен для приёма «Перевязка»."},
  ice_scroll:{name:"Свиток ледяных оков", icon:"scroll", tone:"bone", use:"learn", spell:"ice", stack:true, kind:"Свиток", desc:"Пергамент покрыт инеем. Прочтите, чтобы выучить заклинание."},
};


const SPELLS = {
  fire:{name:"Огненная стрела", icon:"flame", cost:8, combat:true, desc:"урон огнём, игнорирует броню"},
  heal:{name:"Исцеление", icon:"heal", cost:10, combat:false, desc:"восстанавливает здоровье"},
  ice:{name:"Ледяные оковы", icon:"snow", cost:12, combat:true, desc:"урон и враг пропускает ход"},
};

const ENEMIES = {
  rat:{style:{hit:.7, heavy:0, rush:.3, guard:0}, name:"Амбарная крыса", f:1, stub:"03 · foe.grain_rat", icon:"claw", hp:20, atk:6, def:0, xp:8, gold:[0,3], intro:"Мешок с зерном шевелится. Из него выбирается крыса размером с собаку и скалит жёлтые зубы.", hits:["кусает за сапог","прыгает на грудь","рвёт плащ зубами"]},
  bandit:{style:{hit:.45, heavy:.35, rush:.1, guard:.1}, name:"Грязный разбойник", icon:"hood", hp:28, atk:7, def:1, xp:12, gold:[6,14], intro:"Грязный разбойник бросается на вас с кинжалом!", hits:["полосует кинжалом","бьёт исподтишка","пинает вас под колено"]},
  wolf:{style:{hit:.5, heavy:0, rush:.5, guard:0}, name:"Голодный волк", icon:"claw", hp:22, atk:8, def:0, xp:10, gold:[0,0], intro:"Из тумана выходит голодный волк. Шерсть дыбом, клыки обнажены.", hits:["вгрызается в руку","рвёт когтями","сбивает вас с ног"]},
  witch:{name:"Болотная ведьма", f:1, icon:"hood", hp:30, atk:9, def:1, xp:15, gold:[8,18], intro:"Болотная ведьма шипит проклятие и поднимает костлявую руку.", hits:["насылает гниль","швыряет горсть жгучего порошка","шепчет проклятие"]},
  skeleton:{name:"Скелет-страж", icon:"skull", hp:40, atk:11, def:4, xp:20, gold:[5,15], intro:"Кости гремят — из ниши поднимается скелет-страж с ржавой алебардой.", hits:["рубит алебардой","бьёт древком","колет остриём"]},
  ghoul:{style:{hit:.55, heavy:.1, rush:.35, guard:0}, name:"Трупоед", icon:"claw", hp:46, atk:12, def:2, xp:22, gold:[2,10], intro:"Из-под надгробия выползает трупоед. Пахнет так, что слезятся глаза.", hits:["рвёт когтями","впивается зубами","наваливается всей тушей"]},
  cultist:{name:"Культист Бездны", icon:"hood", hp:38, atk:14, def:2, xp:24, gold:[12,25], intro:"Культист Бездны обрывает молитву и выхватывает ритуальный нож.", hits:["режет ритуальным ножом","обжигает чёрным огнём","бьёт посохом"]},
  knight:{name:"Чёрный рыцарь", icon:"helm", hp:62, atk:16, def:7, xp:38, gold:[20,40], intro:"Чёрный рыцарь молча опускает забрало и идёт на вас.", hits:["обрушивает двуручный меч","бьёт латной перчаткой","толкает щитом"]},
  wraith:{name:"Призрачная дева", f:1, icon:"skull", hp:50, atk:17, def:3, xp:36, gold:[10,30], intro:"Воздух леденеет. Призрачная дева тянет к вам прозрачные руки.", hits:["касается ледяной рукой","кричит так, что звенит в ушах","вытягивает из вас тепло"]},
  snow_wolf:{style:{hit:.55, heavy:.1, rush:.35, guard:0}, name:"Снежный волк", art:"wolf", rim:"#a8d8f5", icon:"claw", hp:50, atk:14, def:3, xp:28, gold:[0,4], intro:"Из метели выныривает белый волк. Его почти не видно — только глаза.", hits:["рвёт клыками","сбивает в снег","вцепляется в ногу"]},
  frost_ghoul:{style:{hit:.55, heavy:.1, rush:.35, guard:0}, name:"Ледяной упырь", art:"ghoul", rim:"#8fc8e8", icon:"claw", hp:54, atk:15, def:4, xp:30, gold:[4,14], intro:"Сугроб шевелится. Из него поднимается упырь, обросший инеем.", hits:["полосует ледяными когтями","дышит стужей","впивается зубами"]},
  frozen_knight:{name:"Замёрзший рыцарь", art:"knight", rim:"#b0dcf2", icon:"helm", hp:58, atk:15, def:6, xp:32, gold:[14,28], intro:"Вмёрзший в лёд рыцарь с треском выдирается наружу и поднимает меч.", hits:["рубит заиндевевшим мечом","бьёт ледяной перчаткой","толкает плечом"]},
  deserter:{style:{hit:.4, heavy:.25, rush:0, guard:.35}, name:"Дезертир", art:"knight", rim:"#c8a060", icon:"helm", hp:30, atk:8, def:3, xp:13, gold:[6,16], intro:"С обочины поднимается человек в рваном гербовом плаще. Меч он держит так, будто давно отвык от него.", hits:["рубит наотмашь","бьёт рукоятью","толкает плечом"]},
  spider:{style:{hit:.55, heavy:.1, rush:.35, guard:0}, name:"Пещерный паук", icon:"claw", hp:34, atk:10, def:2, xp:17, gold:[0,6], intro:"С потолка беззвучно спускается паук размером с телёнка.", hits:["впрыскивает яд","хлещет лапой","опутывает липкой нитью"]},
  blind_ghoul:{style:{hit:.55, heavy:.1, rush:.35, guard:0}, name:"Слепой трупоед", art:"ghoul", rim:"#a8a888", icon:"claw", hp:40, atk:11, def:2, xp:19, gold:[2,9], intro:"Из темноты выползает бледная тварь без глаз. Она слышит, как бьётся ваше сердце.", hits:["рвёт когтями","кусает","бросается на звук"]},
  convict:{name:"Беглый каторжник", art:"bandit", rim:"#b08850", icon:"hood", hp:32, atk:10, def:1, xp:16, gold:[8,18], intro:"С кандалами на запястьях и киркой в руках — каторжник не намерен возвращаться в рудники.", hits:["бьёт киркой","хлещет цепью","швыряет камень"]},
  bone_flail:{name:"Костяной цепник", art:"skeleton", sheet:"skel", elite:true, rim:"#e0c878", icon:"skull", hp:72, atk:15, def:4, xp:55, gold:[25,50], intro:"Из темноты доносится звон цепи. Скелет в истлевшем плаще волочит за собой шипастый шар — и раскручивает его над головой.", hits:["обрушивает кистень","хлещет цепью","бьёт шипастым шаром"]},
  lord:{name:"Владыка Чёрного замка", icon:"helm", hp:130, atk:20, def:6, xp:120, gold:[150,200], boss:true, intro:"С трона поднимается Владыка. Его корона горит холодным огнём.", hits:["рассекает воздух клинком","бьёт волной тьмы","хохочет и бьёт эфесом"]},
};
const g = (e, m, f) => e.f ? f : m;

/* weather: rolled on entering a location, 20% chance to shift on every exploration step.
   fire/ice/heal = spell multipliers, miss = enemy miss chance, flee = escape bonus,
   chill = cold damage to both sides each round, lightning = strike chance each round,
   mana = mana regen each round, enemyAtk / reward = enemy strength and loot multipliers, freeze = turns Ice holds */
const WEATHER = {
  clear:{name:"Ясно", icon:"moon", desc:"Чистое небо. Никаких особых эффектов — просто хорошая погода для дороги.", start:"Тучи расходятся. Небо чистое и высокое."},
  overcast:{name:"Пасмурно", icon:"cloud", desc:"Серое небо. Никаких особых эффектов.", start:"Небо затягивает ровной серой пеленой."},
  fog:{name:"Туман", icon:"fog", desc:"Враги промахиваются в 15% случаев. Издали не прицелиться, пока цель не отмечена. Сбежать на 20% проще.", start:"Наползает густой туман. В нём легко затеряться — и легко промахнуться.", miss:.15, hide:true, flee:.2},
  rain:{name:"Дождь", icon:"rain", desc:"Огонь слабее на 30%. Лёд сильнее на 20%.", start:"Начинается холодный дождь. Огню будет непросто.", fire:.7, ice:1.2},
  storm:{gust:true, name:"Гроза", icon:"bolt", desc:"Огонь слабее на 30%. Каждый ход в бою молния может ударить в вас или во врага. Порывы ветра сбивают прицел.", start:"Небо раскалывает гром. Начинается гроза.", fire:.7, ice:1.2, lightning:.2},
  snow:{name:"Снегопад", icon:"snow", desc:"Лёд сильнее на 40%. Огонь слабее на 20%.", start:"С неба падает крупный, тихий снег.", ice:1.4, fire:.8},
  blizzard:{gust:true, name:"Метель", icon:"wind", desc:"Холод отнимает 2 здоровья у вас и врага каждый ход. Порывы ветра сбивают прицел. Враги промахиваются в 12% случаев. Ледяные оковы держат 2 хода.", start:"Поднимается метель. Ветер режет лицо, мир тонет в белом.", chill:2, miss:.12, ice:1.4, fire:.8, freeze:2},
  frost:{name:"Трескучий мороз", icon:"snow", desc:"Исцеление слабее на 20%. Ледяные оковы держат 2 хода.", start:"Ветер стихает, и мороз берёт своё. Воздух звенит.", heal:.8, freeze:2},
  still:{name:"Затишье", icon:"moon", desc:"Пыль и тишина. Никаких особых эффектов.", start:"Сквозняк стихает. В склепе мёртвая тишина."},
  gravecold:{name:"Могильный холод", icon:"snow", desc:"Лёд сильнее на 30%. Исцеление слабее на 30%.", start:"Из глубины тянет могильным холодом. На стенах проступает иней.", ice:1.3, heal:.7},
  wisps:{name:"Блуждающие огни", icon:"flame", desc:"+3 маны каждый ход боя. Огонь сильнее на 20%.", start:"Между гробниц загораются блуждающие огни. Воздух гудит от магии.", mana:3, fire:1.2},
  bloodmoon:{name:"Кровавая луна", icon:"moon", desc:"Враги бьют на 20% сильнее, но дают вдвое больше опыта и золота.", start:"Луна наливается кровью. Твари становятся злее — и богаче.", enemyAtk:1.2, reward:2, night:1},
};
const wx = () => WEATHER[state.weather] || WEATHER.clear;
const wxMul = k => wx()[k] || 1;

const BOTS = ["Морвен","Ксарт","Ильда_Рысь","Гримбольд","Вереск"];
const BOT_AMBIENT = ["Торговец опять поднял цены","Кто-нибудь видел путь дальше за деревней? Третий час хожу","Видел рассвет над лугом. Ради такого и стоит идти","Крыса в амбаре чуть сапог не отгрызла","Вернулся на рубеж пониже. Спокойнее, и зелья целы","Говорят, на десятом рубеже горит путевой очаг","Смотритель сегодня в духе, рассказывает истории у костра","Продам хорошие сапоги, недорого","Угли ещё тёплые, садитесь"];
const BOT_GREET = ["Привет, странник","И тебе не хворать","О, новенький. Держись поближе к кострам"];
const BOT_ASK = ["Спроси у смотрителя","Не знаю, сам ищу","Походи ещё, путь найдётся. Когда — никто не скажет","Зелья пей заранее, а не когда уже поздно"];
const BOT_ANY = ["+","Согласен","Удачи там","Ха","Огня тебе в дорогу","Береги щит"];
if (typeof module === "object") module.exports = {SLOTS, ITEMS, SPELLS, ENEMIES, WEATHER};
