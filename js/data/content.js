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
  wood_shield:{name:"Деревянный щит", icon:"shield", tone:"wood", slot:"shield", def:2, kind:"Щит", desc:"Обитый кожей щит. С ним защита в бою крепче и доступны умения со щитом."},
  tower_shield:{name:"Щит стража", icon:"shield", tone:"steel", slot:"shield", def:4, block:.1, kind:"Щит", desc:"Окованный железом щит городской стражи. Чаще принимает удар целиком."},
  hood:{name:"Капюшон странника", icon:"hood", tone:"cloth", slot:"head", def:1, kind:"Голова", desc:"Выцветшая шерсть. Прячет лицо и немного — от дождя."},
  iron_helm:{name:"Железный шлем", icon:"helm", tone:"steel", slot:"head", def:3, kind:"Голова", desc:"Вмятина на виске говорит о прошлом владельце больше, чем хотелось бы."},
  leather:{name:"Кожаная куртка", icon:"armor", tone:"leather", slot:"chest", def:2, kind:"Доспех", desc:"Потёртая, но крепкая. Пахнет дымом костров."},
  chainmail:{name:"Кольчуга", icon:"armor", tone:"steel", slot:"chest", def:5, kind:"Доспех", desc:"Тяжёлые кольца звенят при каждом шаге."},
  gloves:{name:"Перчатки ловкача", icon:"gloves", tone:"leather", slot:"hands", def:1, atk:1, kind:"Руки", desc:"Тонкая кожа. Рукоять не скользит даже в крови."},
  boots:{name:"Сапоги следопыта", icon:"boots", tone:"leather", slot:"feet", def:1, flee:.2, kind:"Ноги", desc:"Мягкая подошва. Убегать в них заметно проще."},
  blood_ring:{name:"Кольцо крови", icon:"ring", tone:"blood", slot:"ring", atk:2, crit:.05, kind:"Кольцо", desc:"Камень тёплый на ощупь и будто пульсирует."},
  moon_amulet:{name:"Лунный амулет", icon:"amulet", tone:"mana", slot:"amulet", mp:15, kind:"Амулет", desc:"Серебро, потемневшее от времени. Под луной камень светится."},
  hp_potion:{short:"Здоровье", name:"Зелье здоровья", icon:"potion", tone:"blood", use:"heal", power:35, stack:true, kind:"Зелье", desc:"Густое, горькое, с привкусом железа."},
  mp_potion:{short:"Мана", name:"Зелье маны", icon:"potion", tone:"mana", use:"mana", power:25, stack:true, kind:"Зелье", desc:"Холодное, как вода из горного ручья. Покалывает язык."},
  bandage:{name:"Бинт", icon:"heal", tone:"cloth", stack:true, kind:"Припас", desc:"Чистая полоса льна. Нужен для умения «Перевязка»."},
  raw_meat:{res:true, name:"Сырое мясо", icon:"claw", tone:"blood", stack:true, price:2, cook:"roast_meat", unit:["кусок мяса", "куска мяса", "кусков мяса"], kind:"Ресурс", desc:"Свежая дичь. Из куска выходит одна порция жареного мяса: пожарить можно у любого костра."},
  roast_meat:{name:"Жареное мясо", icon:"fire", tone:"leather", stack:true, meal:true, kind:"Еда", desc:"Горячая порция с дымком. Если поесть перед сном на привале, силы вернутся быстрее."},
  herbs:{res:true, name:"Душистые травы", icon:"heal", tone:"wood", stack:true, price:2, brew:true, unit:["пучок трав", "пучка трав", "пучков трав"], kind:"Ресурс", desc:"Из 3 пучков у костра можно заварить отвар и восстановить до 10 маны."},
  /* a book teaches for good (teach = any skill or spell) and is gone; its id is from the days when it was called a scroll */
  ice_scroll:{name:"Книга ледяных оков", icon:"scroll", mark:"star", tone:"gold", use:"learn", teach:"ice", stack:true, kind:"Книга", desc:"Обложка холодная на ощупь. Учит заклинанию навсегда, после чтения исчезает."},
  /* a scroll is read once in a fight by anybody: no mana, no knowledge; numbers are in balance.js (B.scroll) */
  cast_fire:{short:"Свиток огня", name:"Свиток огненной стрелы", icon:"scroll", mark:"flame", tone:"blood", use:"cast", spell:"fire", stack:true, kind:"Свиток", desc:"Края обуглены, буквы ещё тёплые. Обжигает врага, броня не помогает."},
  cast_ice:{short:"Свиток оков", name:"Свиток ледяных оков", icon:"scroll", mark:"snow", tone:"mana", use:"cast", spell:"ice", stack:true, kind:"Свиток", desc:"Пергамент покрыт инеем. Ранит врага и отнимает у него ход, даже вплотную. Выученное заклинание вблизи так не умеет."},
  cast_heal:{short:"Свиток лечения", name:"Свиток исцеления", icon:"scroll", mark:"heal", tone:"bone", use:"cast", spell:"heal", stack:true, kind:"Свиток", desc:"Строки написаны мягкой рукой. Затягивает раны."},
};


const SPELLS = {
  fire:{name:"Огненная стрела", icon:"flame", cost:8, combat:true, desc:"урон огнём, игнорирует броню"},
  heal:{name:"Исцеление", icon:"heal", cost:10, combat:false, desc:"восстанавливает здоровье"},
  ice:{name:"Ледяные оковы", icon:"snow", cost:12, combat:true, desc:"урон и остановка врага издали"},
};

const ENEMIES = {
  rat:{style:{hit:.7, heavy:0, rush:.3, guard:0}, name:"Амбарная крыса", f:1, stub:"03 · foe.grain_rat", icon:"claw", hp:20, atk:6, def:0, xp:8, gold:[0,3], intro:"Мешок с зерном шевелится. Из него выбирается крыса размером с собаку и скалит жёлтые зубы.", hits:["кусает за сапог","прыгает на грудь","рвёт плащ зубами"]},
  bandit:{stub:"foe.bandit", style:{hit:.45, heavy:.35, rush:.1, guard:.1}, name:"Грязный разбойник", icon:"hood", hp:28, atk:7, def:1, xp:12, gold:[6,14], intro:"Грязный разбойник бросается на вас с кинжалом!", hits:["полосует кинжалом","бьёт исподтишка","пинает вас под колено"]},
  wolf:{stub:"foe.wolf", style:{hit:.5, heavy:0, rush:.5, guard:0}, name:"Голодный волк", icon:"claw", hp:22, atk:8, def:0, xp:10, gold:[0,0], intro:"Из тумана выходит голодный волк. Шерсть дыбом, клыки обнажены.", hits:["вгрызается в руку","рвёт когтями","сбивает вас с ног"]},
  deserter:{style:{hit:.4, heavy:.25, rush:0, guard:.35}, name:"Дезертир", stub:"foe.deserter", icon:"helm", hp:30, atk:8, def:3, xp:13, gold:[6,16], intro:"С обочины поднимается человек в рваном гербовом плаще. Меч он держит так, будто давно отвык от него.", hits:["рубит наотмашь","бьёт рукоятью","толкает плечом"]},
  /* style = how often it does what; order = a fixed round of moves that can be learnt by heart; ranged = aims and shoots
     from afar; tell = its own words for a move; from = first frontier; w = how often (1 = usual); sign = a keepsake it leaves */
  road_bolt:{still:true, ranged:true, stub:"foe.road_bolt", name:"Стрелок за телегой", icon:"hood", hp:24, atk:7, def:0, xp:13, gold:[5,12], sign:["tag", "Под сломанной телегой осталась бирка обозника. Вы прячете её: хозяина ещё можно встретить."], intro:"За разбитым колесом щёлкнула тетива.", hits:["бьёт прикладом самострела","бьёт в упор","тычет болтом, как ножом"]},
  ditch_slime:{f:1, order:["rest", "heavy", "hit"], tell:{rest:"Собирается в ком", heavy:"Готовится брызнуть"}, stub:"foe.ditch_slime", name:"Слизь из канавы", icon:"claw", hp:28, atk:7, def:0, xp:11, gold:[0,3], sign:["sickle", "На дне канавы блестит серп с меткой на рукояти. Кто-то его ищет."], intro:"Лужа ползёт против течения.", hits:["обжигает руку","брызжет едкой слизью","обвивает сапог"]},
  boar:{style:{hit:.45, heavy:0, rush:.55, guard:0}, tell:{rush:"Роет землю перед рывком"}, stub:"foe.boar", name:"Беглый кабан", icon:"claw", hp:29, atk:8, def:1, xp:13, gold:[0,0], intro:"Из-под корней летит земля. На боку зверя обрывок упряжи.", hits:["бьёт клыком","сбивает с ног","топчет копытами"], spoils:[["raw_meat", .3]]},
  field_straw:{f:2, still:true, from:3, w:.35, order:["heavy", "guard", "hit"], tell:{heavy:"Отводит руку для широкой дуги"}, stub:"foe.field_straw", name:"Пугало на меже", icon:"hood", hp:34, atk:8, def:1, xp:18, gold:[6,14], intro:"Ветер стих. Рука чучела всё ещё качается.", hits:["хлещет рукавом, полным зерна","бьёт поперечиной","скребёт соломенными пальцами"]},
  tollman:{from:2, style:{hit:.45, heavy:.45, rush:0, guard:.1}, tell:{heavy:"Рука под плащом"}, stub:"foe.tollman", name:"Самозваный мытарь", icon:"hood", hp:29, atk:8, def:1, xp:15, gold:[12,24], intro:"Мытарь роняет грамоту и выхватывает то, что прятал под плащом.", hits:["колет из-под плаща","бьёт свинчаткой","швыряет в лицо горсть песка"]},
  reeds:{still:true, from:6, ranged:true, tell:{aim:"Выбирает, куда бросить", shot:"Отводит руку с дротиком"}, stub:"foe.reeds", name:"Болотный ловец", icon:"claw", hp:26, atk:7, def:1, xp:15, gold:[4,12], intro:"В камышах на миг показался наконечник.", hits:["бьёт дротиком","полосует когтями","сбивает хвостом"]},
  barge:{from:10, w:.3, elite:true, order:["heavy", "rest", "hit"], tell:{rest:"Потерял равновесие"}, stub:"foe.barge", name:"Громила с парома", icon:"axe", hp:42, atk:9, def:2, xp:28, gold:[16,30], intro:"Настил прогибается под чужими сапогами. Громила разминает плечи и не торопится.", hits:["бьёт кулаком сверху","толкает грудью","вколачивает в настил"]},
  loophole:{still:true, from:10, ranged:true, stub:"foe.loophole", name:"Стрелок на насыпи", icon:"hood", hp:27, atk:8, def:1, xp:16, gold:[6,16], intro:"Болт прибивает край плаща к доскам.", hits:["бьёт ложем самострела","всаживает болт","пинает с насыпи"]},
  outpost_orc:{still:true, from:10, w:.5, order:["hit", "heavy", "rest"], tell:{rest:"Вытаскивает топор из земли"}, stub:"foe.outpost_orc", name:"Сторож вырубки", icon:"axe", hp:36, atk:9, def:1, xp:19, gold:[8,18], intro:"Топор с хрустом входит в колоду и выходит обратно. Орк идёт к вам.", hits:["рубит топором","бьёт обухом","толкает плечом"]},
  pit_miner:{still:true, from:10, order:["hit", "hit", "heavy"], tell:{heavy:"Третий удар запаздывает"}, stub:"foe.pit_miner", name:"Надсмотрщик забоя", icon:"axe", hp:29, atk:8, def:1, xp:15, gold:[5,14], intro:"Два удара киркой отдаются эхом. Третий запаздывает.", hits:["бьёт киркой","цепляет остриём","швыряет камень"]},
  tunnel:{from:10, style:{hit:.5, heavy:.1, rush:.1, guard:.3}, stub:"foe.tunnel", name:"Слепой забойщик", icon:"claw", hp:32, atk:8, def:2, xp:16, gold:[3,10], intro:"Он поворачивает голову на звон застёжки.", hits:["бьёт на слух","хватает за ворот","наотмашь бьёт кайлом"]},
  spore:{still:true, from:10, style:{hit:.4, heavy:.6, rush:0, guard:0}, tell:{heavy:"Распускает споры"}, stub:"foe.spore", name:"Споровик", icon:"claw", hp:27, atk:7, def:0, xp:15, gold:[0,6], intro:"Из трещин в шляпке потянулась жёлтая пыль.", hits:["обдаёт жёлтой пылью","бьёт корнем","душит спорами"]},
  coffer:{from:10, elite:true, order:["hit", "rest"], tell:{hit:"Щёлкает крышкой", rest:"Пасть ещё открыта"}, stub:"foe.coffer", name:"Сундук десятника", icon:"chest", hp:36, atk:11, def:3, xp:26, gold:[20,36], intro:"Крышка откидывается сама. Внутри не монеты, а зубы.", hits:["кусает за руку","захлопывает крышку на ноге","рвёт плащ зубами"]},
  sluice:{from:10, elite:true, order:["guard", "rest", "heavy"], tell:{guard:"Поднимает плиту", rest:"Ядро открыто"}, stub:"foe.sluice", name:"Каменный страж", icon:"shield", hp:46, atk:9, def:4, xp:34, gold:[14,28], intro:"Между плитами проступили светлые жилы.", hits:["обрушивает плиту","бьёт каменной рукой","давит всей тяжестью"]},
  bridge:{from:10, elite:true, order:["guard", "heavy"], tell:{guard:"Закрывается щитом", heavy:"Заносит меч над головой"}, stub:"foe.bridge", name:"Последний привратник", icon:"helm", hp:42, atk:8, def:4, xp:32, gold:[12,26], intro:"Рыцарь ставит ногу на рычаг подъёмного моста. «Не велено», — говорит он, и больше ничего.", hits:["рубит сверху вниз","бьёт кромкой щита","наступает и теснит к краю"]},
  bolt:{still:true, from:10, ranged:true, stub:"foe.bolt", name:"Стрелок в проломе", icon:"helm", hp:28, atk:8, def:2, xp:17, gold:[6,14], intro:"Под бойницей посыпалась известь.", hits:["бьёт прикладом","стреляет в упор","всаживает болт"]},
  engine:{from:10, elite:true, order:["hit", "hit", "rest"], tell:{rest:"Завод кончился"}, stub:"foe.engine", name:"Заводной латник", icon:"helm", hp:44, atk:10, def:5, xp:34, gold:[14,30], intro:"В нагруднике с натугой провернулся ключ.", hits:["бьёт железным кулаком","рубит без замаха","наступает, не замечая ударов"]},
  grave:{from:14, order:["hit", "guard", "hit", "heavy"], stub:"foe.grave", name:"Дозорный погоста", icon:"skull", hp:30, atk:8, def:2, xp:17, gold:[4,12], intro:"Кости стучат о медную пряжку в такт шагам.", hits:["рубит ржавым клинком","бьёт щитом","скребёт костяными пальцами"]},
  ghoul:{from:14, style:{hit:.45, heavy:.05, rush:.5, guard:0}, stub:"foe.ghoul", name:"Могильный упырь", icon:"claw", hp:28, atk:9, def:0, xp:17, gold:[0,8], intro:"У пролома слышно, как зубы скребут по извести.", hits:["вгрызается в плечо","рвёт когтями","валит на плиты"]},
  keener:{still:true, from:14, style:{hit:.35, heavy:.55, rush:0, guard:.1}, tell:{heavy:"Набирает воздух", guard:"Тает в тени"}, stub:"foe.keener", name:"Голос звонницы", icon:"skull", hp:26, atk:8, def:0, xp:18, gold:[0,8], intro:"За стеной звучит имя пропавшего помощника.", hits:["кричит так, что темнеет в глазах","проходит сквозь вас холодом","тянет руки к горлу"]},
  bone_scribe:{from:14, elite:true, ranged:true, tell:{aim:"Дописывает строку", shot:"Последняя буква готова"}, stub:"foe.bone_scribe", name:"Костяной писарь", icon:"skull", hp:40, atk:9, def:2, xp:34, gold:[14,30], intro:"На плите сама проступает ещё одна строка.", hits:["бьёт холодным светом","царапает пером по щеке","тычет в грудь костяным пальцем"]},
};
/* f: 1 = she, 2 = it (повержена -> повержено) */
const g = (e, m, f) => e.f === 2 ? f.replace(/а$/, "о") : e.f ? f : m;

/* weather: rolled on entering a location, 20% chance to shift on every exploration step.
   fire/ice/heal = spell multipliers, miss = enemy miss chance, flee = escape bonus,
   chill = cold damage to both sides each round, lightning = strike chance each round,
   mana = mana regen each round, enemyAtk / reward = enemy strength and loot multipliers */
const WEATHER = {
  clear:{name:"Ясно", icon:"moon", desc:"Чистое небо. Никаких особых эффектов — просто хорошая погода для дороги.", start:"Тучи расходятся. Небо чистое и высокое."},
  overcast:{name:"Пасмурно", icon:"cloud", desc:"Серое небо. Никаких особых эффектов.", start:"Небо затягивает ровной серой пеленой."},
  fog:{name:"Туман", icon:"fog", desc:"Враги промахиваются в 15% случаев. Издали не прицелиться, пока цель не отмечена. Сбежать на 20% проще.", start:"Наползает густой туман. В нём легко затеряться — и легко промахнуться.", miss:.15, hide:true, flee:.2},
  rain:{name:"Дождь", icon:"rain", desc:"Огонь слабее на 30%. Лёд сильнее на 20%.", start:"Начинается холодный дождь. Огню будет непросто.", fire:.7, ice:1.2},
  storm:{gust:true, name:"Гроза", icon:"bolt", desc:"Огонь слабее на 30%. Каждый ход в бою молния может ударить в вас или во врага. Порывы ветра сбивают прицел.", start:"Небо раскалывает гром. Начинается гроза.", fire:.7, ice:1.2, lightning:.2},
  snow:{name:"Снегопад", icon:"snow", desc:"Лёд сильнее на 40%. Огонь слабее на 20%.", start:"С неба падает крупный, тихий снег.", ice:1.4, fire:.8},
  blizzard:{gust:true, name:"Метель", icon:"wind", desc:"Холод отнимает 2 здоровья у вас и врага каждый ход. Порывы ветра сбивают прицел. Враги промахиваются в 12% случаев.", start:"Поднимается метель. Ветер режет лицо, мир тонет в белом.", chill:2, miss:.12, ice:1.4, fire:.8},
  under:{name:"Под землёй", icon:"torch", desc:"Сюда не достают ни дождь, ни ветер. Погода в бою не действует.", start:""},
  frost:{name:"Трескучий мороз", icon:"snow", desc:"Исцеление слабее на 20%.", start:"Ветер стихает, и мороз берёт своё. Воздух звенит.", heal:.8},
};
const wx = () => R.weather(state), wxKey = () => R.below(state) ? "under" : state.weather;
const wxMul = k => wx()[k] || 1;

const BOTS = ["Морвен","Ксарт","Ильда_Рысь","Гримбольд","Вереск"];
const BOT_AMBIENT = ["Торговец опять поднял цены","Кто-нибудь видел путь дальше за деревней? Третий час хожу","Видел рассвет над лугом. Ради такого и стоит идти","Крыса в амбаре чуть сапог не отгрызла","Вернулся на версту пониже. Спокойнее, и зелья целы","Говорят, на десятой версте горит путевой очаг","Смотритель сегодня в духе, рассказывает истории у костра","Продам хорошие сапоги, недорого","Угли ещё тёплые, садитесь"];
const BOT_GREET = ["Привет, странник","И тебе не хворать","О, новенький. Держись поближе к кострам"];
const BOT_ASK = ["Спроси у смотрителя","Не знаю, сам ищу","Походи ещё, путь найдётся. Когда — никто не скажет","Зелья пей заранее, а не когда уже поздно"];
const BOT_ANY = ["+","Согласен","Удачи там","Ха","Огня тебе в дорогу","Береги щит"];
if (typeof module === "object") module.exports = {SLOTS, ITEMS, SPELLS, ENEMIES, WEATHER};
