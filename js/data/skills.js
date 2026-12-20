"use strict";
/* What a hero can prepare for a fight. Numbers are in balance.js (B.tech, B.pass); what each one does is in core/combat.js.
   kit = whose weapon technique it is (first slot); need = what must be in the hands; base = known from the first day;
   learn = how practice teaches it: the mark is given once per won fight, "price" buys the same lesson in the main camp */
const KITS = {fist:"Без оружия", sword:"Меч, свободная рука", shield:"Меч и щит", great:"Двуручное оружие", dagger:"Кинжал", bow:"Лук"};
/* what a hero notes down when he first takes up such a weapon; "ready" = the same when the technique of the second part is already prepared */
const NOTES = {
  sword:{txt:"«Парирование» отбивает обычный удар, и вы сразу отвечаете. Тяжёлый удар его пробьёт."},
  shield:{txt:"«Удар кромкой щита» срывает тяжёлый замах и встречает врага посреди рывка."},
  great:{txt:"«Полумеч» особенно хорош против врага в броне или с поднятой защитой."},
  dagger:{txt:"«Подрез» оставляет рану, и рывок её раскроет. Со свободной рукой такой рывок ещё и слабее, а после него можно нанести сильный «Укол в щель», когда изучите это умение."},
  bow:{txt:"Лук особенно хорош на расстоянии. «Отскок» поможет уйти от удара вблизи, но рывок догонит. Подготовить умение можно у костра.", tech:"stepback", ready:"Лук особенно хорош на расстоянии. Если враг подошёл и замахнулся, поможет «Отскок», но рывок догонит."},
};
const TECH = {
  deflect:{name:"Парирование", icon:"sword", kit:"sword", base:true, need:{cls:["sword"], free:true}, desc:"Отбивает обычный удар, сразу отвечает и усиливает «Финт» на следующий ход. Тяжёлый удар пробивает парирование."},
  feint:{name:"Финт", icon:"sword", kit:"sword", need:{cls:["sword"], free:true}, desc:"Сильный удар в обход поднятой защиты или сразу после удачного «Парирования». В другое время чуть слабее обычного.", learn:{mark:"deflect", n:5, txt:"Парировать обычный удар", price:120}},
  rim:{name:"Удар кромкой щита", icon:"shield", kit:"shield", base:true, need:{shield:true}, desc:"Срывает замах или рывок, встречает врага, который подходит. Против обычного удара бьёт слабо, издали не достаёт."},
  bulwark:{name:"Глухая оборона", icon:"shield", kit:"shield", need:{shield:true}, desc:"Почти полностью закрывает от удара. Принятый удар усиливает вашу следующую атаку.", learn:{mark:"rim", n:5, txt:"Сорвать замах или рывок кромкой щита", price:120}},
  halfsword:{name:"Полумеч", icon:"axe", kit:"great", base:true, need:{cls:["great"]}, desc:"Короткий точный удар в сочленение. Не замечает брони и поднятой защиты."},
  windup:{name:"Тяжёлый замах", icon:"axe", kit:"great", need:{cls:["great"]}, desc:"Ход на подготовку, следующая атака сокрушительна. Пропущенный тяжёлый удар или рывок сбивает замах.", learn:{mark:"halfsword", n:5, txt:"Попасть полумечом по врагу в броне или в защите", price:120}},
  slash:{name:"Подрез", icon:"dagger", kit:"dagger", base:true, need:{cls:["dagger"]}, desc:"Оставляет рану на три хода. Если враг пойдёт в рывок, рана раскроется. Со свободной рукой такой рывок ещё и намного слабее."},
  gap:{name:"Укол в щель", icon:"dagger", kit:"dagger", need:{cls:["dagger"]}, desc:"Сильный укол сразу после промаха врага, а со свободной рукой и после рывка, который раскрыл рану. В другое время обычный.", learn:{mark:"dodge", n:5, txt:"Увернуться от удара с кинжалом в руке", price:120}},
  aim:{name:"Прицельный выстрел", icon:"sword", kit:"bow", base:true, need:{cls:["bow"]}, desc:"Сильный выстрел издали по видимой цели. Вблизи преимущества нет."},
  legshot:{name:"Стрела в ногу", icon:"sword", kit:"bow", need:{cls:["bow"]}, desc:"Слабый выстрел, но враг не сможет подойти в этот ход.", learn:{mark:"aim", n:5, txt:"Попасть прицельным выстрелом издали", price:120}},
  stepback:{name:"Отскок", icon:"run", base:true, desc:"Обычный и тяжёлый удар не достанут, и враг останется далеко. Рывок догонит."},
  bandage:{name:"Перевязка", icon:"heal", base:true, desc:"Возвращает часть здоровья. Один раз за бой, нужен бинт."},
  rend:{name:"Рваная рана", icon:"claw", need:{cls:["sword", "great", "dagger"]}, desc:"Слабый удар, но враг теряет кровь четыре хода.", learn:{mark:"edge", n:8, txt:"Победить мечом, кинжалом или двуручным оружием", price:150}},
  listen:{name:"Прислушаться", icon:"fog", desc:"Отмечает скрытую цель на два хода: туман больше не мешает прицелиться.", learn:{mark:"fog", n:3, txt:"Победить в тумане", price:100}},
  fire:{name:"Огненная стрела", icon:"flame", spell:true, desc:"Урон огнём, броня не помогает. Дождь и снег ослабляют."},
  ice:{name:"Ледяные оковы", icon:"snow", spell:true, desc:"Урон холодом. Издали останавливает врага, который подходит или готовит рывок."},
  heal:{name:"Исцеление", icon:"heal", spell:true, desc:"Возвращает здоровье."},
};
const PASS = {
  sturdy:{name:"Прочная стойка", icon:"shield", base:true, desc:"Сквозь защиту проходит меньше урона."},
  press:{name:"Натиск", icon:"swords", base:true, desc:"После срыва атаки врага следующий удар сильнее на 40%. Срывают «Удар кромкой щита» (замах, рывок, сближение) и «Стрела в ногу» (рывок, сближение, прицел)."},
  riposte:{name:"Ответный удар", icon:"sword", desc:"После удара, принятого защитой или парированием, следующая атака сильнее.", learn:{mark:"guard", n:6, txt:"Принять удар в защите", price:140}},
  scent:{name:"По следу крови", icon:"claw", desc:"Удары по раненому врагу сильнее.", learn:{mark:"bleed", n:5, txt:"Победить врага, которому нанесли рану", price:140}},
  eye:{name:"Верный глаз", icon:"sword", desc:"Выстрелы издали сильнее.", learn:{mark:"farshot", n:6, txt:"Попасть из лука издали", price:140}},
  shadow:{name:"Увёртливость", icon:"boots", desc:"Без щита чаще уходите от ударов.", learn:{mark:"stepback", n:5, txt:"Уйти от удара отскоком", price:140}},
  grit:{name:"Второе дыхание", icon:"heart", desc:"Один раз за бой, когда здоровья мало, часть его возвращается.", learn:{mark:"brink", n:3, txt:"Победить, побывав на грани: меньше трети здоровья", price:160}},
};
/* what helps on the road, outside of fights */
const CALM = {
  careful:{name:"Осторожный шаг", icon:"boots", base:true, desc:"Больше половины ловушек и ям вы замечаете заранее."},
  guide:{name:"Проводник", icon:"map", desc:"Шанс найти путь дальше 6% вместо 5%.", learn:{mark:"way", n:3, txt:"Найти путь дальше", price:150}},
  sleeper:{name:"Чуткий сон", icon:"moon", desc:"Ночной гость не ударит первым.", learn:{mark:"night", n:2, txt:"Проспать на привале шесть часов или дольше", price:100}},
  haggle:{name:"Добрый торг", icon:"coins", desc:"Торговец платит за вещи на пятую часть больше.", learn:{mark:"sale", n:10, txt:"Продать вещь торговцу", price:100}},
};
/* how the hero defends his camp while the player is away; numbers are in balance.js (B.watch), the choice of a move in core/combat.js */
const WATCH = {
  attack:{name:"Нападение", icon:"swords", desc:"Атакует чаще. Лечится ниже 20%."},
  careful:{name:"Осторожность", icon:"shield", desc:"Срывает опасные удары. Лечится ниже 30%."},
  heal:{name:"Лечение", icon:"heal", desc:"Ниже 45% сначала пробует «Исцеление»."},
  retreat:{name:"Отступление", icon:"run", desc:"Ниже 35% ищет момент для побега. Сначала пробует лечиться.", more:"До двух попыток. При побеге награды за бой нет."},
};
if (typeof module === "object") module.exports = {KITS, NOTES, TECH, PASS, CALM, WATCH};
