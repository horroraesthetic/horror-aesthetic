export const themes = {
  signal: ['Экраны и сигналы', 'Screens and signals'],
  ghosts: ['Призраки и память', 'Ghosts and memory'],
  ritual: ['Культы и обряды', 'Cults and rituals'],
  body: ['Боди-хоррор', 'Body horror'],
  pursuit: ['Погони и ловушки', 'Pursuit and confinement'],
};

// The order is intentional. Each note points to something to watch for without revealing the ending.
export const pairs = [
  {
    id: 'after-the-static', theme: 'signal', films: ['ringu', 'kairo'],
    title: ['После помех', 'After the Static'],
    note: [
      'Начните со «Звонка», где у проклятия есть носитель, правила и срок. Затем включите «Пульс»: сеть уже повсюду, а самый страшный кадр может оказаться почти пустым.',
      'Start with Ringu, where the curse has a carrier, rules and a deadline. Then watch Pulse, where the network is everywhere and the most frightening frame might be almost empty.',
    ],
  },
  {
    id: 'flesh-and-frequency', theme: 'signal', films: ['videodrome', 'tetsuo'],
    title: ['Плоть и частота', 'Flesh and Frequency'],
    note: [
      'В «Видеодроме» сигнал постепенно меняет то, как герой воспринимает собственное тело. «Тэцуо» превращает ту же тревогу в рваный монтаж, скрежет и чёрно-белый кошмар.',
      'In Videodrome, a signal slowly alters how its hero perceives his body. Tetsuo turns that anxiety into jagged editing, clanging metal and a black-and-white nightmare.',
    ],
  },
  {
    id: 'live-connection', theme: 'signal', films: ['ghostwatch', 'host2020'],
    title: ['Смертельный эфир', 'Dead Air'],
    note: [
      'Сначала «Призрачный дозор» заставляет искать что-то лишнее в углу телеэкрана. В «Астрале. Онлайн» та же привычка смотреть по краям кадра переносится в окна видеозвонка.',
      'Ghostwatch gets you scanning the corners of a television frame. Host then carries that habit into the little windows of a video call.',
    ],
  },
  {
    id: 'walls-remember', theme: 'ghosts', films: ['darkwater', 'n2hishouse20'],
    title: ['Стены помнят', 'The Walls Remember'],
    note: [
      'Начните с «Тёмных вод» и прислушайтесь к звукам в старом доме. В «Его доме» само право назвать жильё своим становится частью страха. Вместе фильмы меняют то, как воспринимаешь привычный звук за стеной.',
      'Start with Dark Water and listen to the noises in the old building. In His House, the right to call a place your own becomes part of the fear. Together they change how you hear an ordinary sound through a wall.',
    ],
  },
  {
    id: 'kaidan-at-dusk', theme: 'ghosts', films: ['kwaidan', 'kuroneko'],
    title: ['Кайдан после заката', 'Kaidan at Dusk'],
    note: [
      '«Кайдан» приучает глаз к нарисованным небесам и театральным цветам, в которых оживают японские предания. «Чёрные кошки в бамбуковых зарослях» оставляют от той же традиции туман, силуэты и резкий чёрно-белый свет.',
      'Kwaidan trains the eye on painted skies and theatrical colours as Japanese folktales come alive. Kuroneko pares that tradition down to mist, silhouettes and stark black-and-white light.',
    ],
  },
  {
    id: 'one-frame-too-long', theme: 'ghosts', films: ['carnival', 'lakemungo'],
    title: ['Кадр, который остался', 'The Frame That Stayed'],
    note: [
      '«Карнавал душ» делает обычное пространство чужим с помощью пауз и пустых планов. После него «Озеро Мунго» предлагает искать тревогу в том, что обычно пролистывают, — семейных фотографиях и любительских записях.',
      'Carnival of Souls makes ordinary spaces feel alien with pauses and empty frames. Lake Mungo then asks you to look for the unease in things you would usually skip past: family photos and home video.',
    ],
  },
  {
    id: 'the-house-listens', theme: 'ghosts', films: ['haunting63', 'babadook'],
    title: ['Дом слушает', 'The House Is Listening'],
    note: [
      'В «Призраке дома на холме» следите за тем, как звук за дверью держит целую сцену. В «Бабадуке» домашние звуки так же давят, но размер страха уже задают бессонница и усталость.',
      'In The Haunting, notice how a sound behind a door can sustain a whole scene. The Babadook makes household noises just as oppressive, with sleeplessness and exhaustion setting the scale of the fear.',
    ],
  },
  {
    id: 'sunlit-rituals', theme: 'ritual', films: ['wickerman', 'midsommar'],
    title: ['Обряды при солнце', 'Rituals in Daylight'],
    note: [
      'Начните с «Плетёного человека», где песни и гостеприимство постепенно выдают устройство островной общины. В «Солнцестоянии» попробуйте заметить похожие сигналы среди цветов и на залитой солнцем поляне.',
      'Start with The Wicker Man, where songs and hospitality slowly reveal how the island community works. In Midsommar, look for similar signals among the flowers and in a sunlit clearing.',
    ],
  },
  {
    id: 'past-the-tree-line', theme: 'ritual', films: ['witch', 'wailing'],
    title: ['За краем леса', 'Past the Tree Line'],
    note: [
      'В «Ведьме» недоверие растёт внутри одной семьи на краю леса. «Вопль» расширяет эту тревогу до целой деревни, где слухи, религия и обряды предлагают несовместимые объяснения.',
      'The Witch lets suspicion grow inside one family at the edge of a forest. The Wailing expands that dread to a whole village, where rumours, religion and rituals offer incompatible explanations.',
    ],
  },
  {
    id: 'family-ritual', theme: 'ritual', films: ['rosemary', 'hereditary'],
    title: ['Семейный обряд', 'The Family Ritual'],
    note: [
      '«Ребёнок Розмари» показывает, как обычная забота соседей становится способом всё контролировать. Затем в «Реинкарнации» присмотритесь к миниатюрам и жуткому ощущению, что за семью уже всё решили.',
      'Rosemary’s Baby shows how ordinary neighbourly concern becomes a means of control. In Hereditary, watch the miniatures and the growing sense that the family’s choices have already been made for them.',
    ],
  },
  {
    id: 'the-fly-experiment', theme: 'body', films: ['n2fly58', 'fly'],
    title: ['Один эксперимент', 'One Experiment'],
    note: [
      'Оригинальная «Муха» подаёт эксперимент как загадку, которую предстоит разгадывать. Следом версия Кроненберга превращает знакомую идею в болезненно постепенное превращение. Обратите внимание, когда каждый фильм решает показать тело.',
      'The original Fly frames the experiment as a mystery to unravel. Cronenberg’s version makes the familiar idea a painfully gradual transformation. Notice when each film decides to show the body.',
    ],
  },
  {
    id: 'faces-and-mirrors', theme: 'body', films: ['eyeswithout', 'substance'],
    title: ['Лицо в зеркале', 'A Face in the Mirror'],
    note: [
      '«Глаза без лица» делают маску и тишину страшнее любой вспышки. «Субстанция» раскручивает страх перед телом, которое оценивают и переделывают, до рекламы, яркого света и гротеска.',
      'Eyes Without a Face makes a mask and silence more unnerving than any shock cut. The Substance takes the fear of a body being judged and reshaped into the glare and excess of advertising.',
    ],
  },
  {
    id: 'point-of-no-return', theme: 'body', films: ['audition', 'martyrs'],
    title: ['Точка невозврата', 'Point of No Return'],
    note: [
      '«Кинопроба» долго прячет угрозу в интонациях и паузах. «Мученицы» начинают с гораздо более прямого удара, а затем снова меняют правила. У обоих следите за моментом, когда привычное объяснение происходящего перестаёт работать.',
      'Audition hides its threat in pauses and inflections. Martyrs opens with a far more direct blow, then changes the rules again. In both, watch for the point when your familiar explanation stops working.',
    ],
  },
  {
    id: 'no-way-out', theme: 'pursuit', films: ['alien', 'descent'],
    title: ['Выхода нет', 'No Way Out'],
    note: [
      '«Чужой» начинает с промышленных коридоров, где ещё можно вообразить путь спасения. «Спуск» буквально сдавливает пространство вокруг людей. Сравните, как оба фильма сначала заставляют бояться самого места.',
      'Alien starts in industrial corridors where an escape route still seems imaginable. The Descent literally closes the space around its characters. Compare how both films first teach you to fear the place itself.',
    ],
  },
  {
    id: 'someone-is-home', theme: 'pursuit', films: ['blackxmas', 'halloween'],
    title: ['Кто-то в доме', 'Someone Is Home'],
    note: [
      '«Чёрное Рождество» прячет угрозу внутри дома, в голосе и точке зрения. «Хэллоуин» выводит её в тихий пригород. После первого фильма особенно тревожно смотреть, как второй работает с фоном и расстоянием.',
      'Black Christmas hides the threat indoors, in a voice and a point of view. Halloween moves it into a quiet suburb. After the first film, the second’s use of background and distance is especially unnerving.',
    ],
  },
  {
    id: 'keep-the-camera-on', theme: 'pursuit', films: ['blairwitch', 'rec'],
    title: ['Камеру не выключать', 'Keep the Camera On'],
    note: [
      '«Ведьма из Блэр» учит вслушиваться в то, что остаётся за камерой. «Репортаж» сохраняет ту же близость к происходящему, но меняет лес на закрытый подъезд и резко ускоряет ритм.',
      'The Blair Witch Project teaches you to listen to what stays off camera. [REC] preserves that immediacy, trades the woods for a sealed building and sharply accelerates the pace.',
    ],
  },
];
