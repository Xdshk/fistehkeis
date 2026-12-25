// Подбор программ ОСП МФТИ, грантов, акселераторов, форумов и конкурсов по 6 проверенным фактам.
// Каталог программ (76 верифицированных записей на 25.12.2026): сотрудник ОСП обновляет его в одном файле без сервера и ИИ.
// Дедлайны не выдумываем: у каждой программы указаны официальная страница и проверенный статус набора.

export const stageLabels = {
  idea: "Идея и проверка спроса",
  mvp: "Прототип / MVP",
  pilot: "Пилоты и первые тесты",
  sales: "Первые продажи и рост"
};

export const domainLabels = {
  ecom: "E-commerce и маркетплейсы",
  ai: "ИИ и аналитика данных",
  b2b: "B2B и автоматизация",
  hardware: "Инженерия и приборы",
  edtech: "Образование",
  medtech: "Медицина и биотех",
  games: "Игры и интерактив",
  student: "Студенческий проект"
};

export const categoryLabels = {
  all: "Все категории",
  osp: "ОСП МФТИ",
  grant: "Гранты",
  accelerator: "Акселераторы",
  forum: "Форумы и питчи",
  contest: "Конкурсы"
};

export const statusLabels = {
  all: "Все статусы",
  open: "Открыт набор",
  soon: "Скоро открытие",
  ongoing: "Круглогодично",
  unannounced: "Набор не объявлен",
  closed: "Приём завершён"
};

// Реальные задачи основателя по пути проекта: сначала деньги/опыт и тесты, затем первые клиенты и контакты для роста.
export const goalLabels = {
  all: "Любая задача",
  money: "Деньги и гранты",
  team: "Поиск команды",
  tests: "Тесты и фидбэк",
  clients: "Первые клиенты",
  contacts: "Контакты и рост"
};

export const opportunities = [
  {
    "id": "phystech-idea",
    "title": "Физтех.Идея и Физтех.Идея+",
    "organizer": "ОСП МФТИ",
    "category": "osp",
    "status": "unannounced",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "ai",
      "games",
      "b2b",
      "ecom",
      "hardware",
      "student"
    ],
    "summary": "Акселератор ОСП на 2–3 месяца: сбор команды, трекеры, проверка спроса, MVP и демо-день. Осенний сезон 2026 завершён — можно собрать черновик заявки к следующему потоку 2027.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Весенний набор 2027 пока не объявлен",
    "url": "https://inc.mipt.ru/fi11",
    "applyFormId": "phystech-idea"
  },
  {
    "id": "mipt-network-chat",
    "title": "Чат-нетворкинг программ ОСП МФТИ (1 200+ человек)",
    "organizer": "ОСП МФТИ",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all"
    ],
    "summary": "Живой Telegram-чат участников и выпускников программ ОСП МФТИ (1 224 участника): найти сооснователя или маркетолога в команду, первых тестеров, фидбэк и контакты.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Постоянно открытый чат",
    "url": "https://t.me/mipt_networking",
    "messageRecipient": "community"
  },
  {
    "id": "mipt-pizza-pitch",
    "title": "Пицца-питчи МФТИ",
    "organizer": "ОСП МФТИ",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all"
    ],
    "summary": "Очный разбор проектов в Физтех.Клубе (Долгопрудный): 3 минуты на питч и 5 минут жёстких вопросов от предпринимателей и отраслевых экспертов. Анонсы встреч 2027 — в @phystech_accelerators.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Регулярно в учебном году",
    "url": "https://inc.mipt.ru/pitch"
  },
  {
    "id": "mipt-grant-prep",
    "title": "Подготовка к грантам в ОСП МФТИ",
    "organizer": "ОСП МФТИ",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "money"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "student",
      "ai",
      "hardware",
      "b2b"
    ],
    "summary": "Консультации, подготовительные курсы и разбор заявок с экспертами Офиса на гранты ФСИ («Студенческий стартап», «УМНИК», «Старт-1») плюс сопровождение отчётности.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Консультации круглый год",
    "url": "https://inc.mipt.ru/support",
    "applyFormId": "student-startup"
  },
  {
    "id": "mipt-partner-tracks",
    "title": "Кейс-чемпионаты, хакатоны и партнёрские треки ОСП",
    "organizer": "ОСП МФТИ и партнёры",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "money",
      "team",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "ecom",
      "hardware",
      "games"
    ],
    "summary": "Призовые кейс-чемпионаты, отраслевые треки с корпорациями и партнёрские гранты без своего бюджета. Актуальные анонсы — в группе ОСП ВК и @phystech_accelerators.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Сезонные запуски в течение года",
    "url": "https://vk.ru/osp_mipt"
  },
  {
    "id": "mipt-final",
    "title": "Финал «Физтех.Решение» для зрителей",
    "organizer": "ОСП МФТИ",
    "category": "osp",
    "status": "open",
    "goals": [
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all"
    ],
    "summary": "Физтех.Клуб (Долгопрудный, Первомайская, 3А). Очные защиты кейсов развития ОСП МФТИ и вопросы жюри. Вход бесплатный, регистрация зрителей через бота в анонсе.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://t.me/phystech_accelerators/1994",
    "dates": "29 декабря 2026, 17:30 МСК",
    "expiresAt": "2026-12-29T17:30:00+03:00"
  },
  {
    "id": "mipt-startup-as-diploma",
    "title": "«Стартап как диплом» в МФТИ и Всероссийский конкурс ВКР",
    "organizer": "МФТИ (внутренний трек ВКР) / Минобрнауки РФ и оператор ГУУ (Всероссийский конкурс)",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "tests",
      "team",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Формат подготовки и защиты выпускной квалификационной работы (ВКР) в МФТИ в виде реального бизнес- или технологического стартапа (индивидуально или командой до 5 человек) с возможностью выхода на Всероссийский конкурс ВКР «Стартап как диплом».",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://rmpvo.ru/feedback/contest/",
    "schedule": "По графику ВКР; ЛК rmpvo.ru круглый год"
  },
  {
    "id": "mipt-startup-studio",
    "title": "Стартап-студия МФТИ (Venture Building и pre-seed инвестиции)",
    "organizer": "Стартап-студия МФТИ (в рамках ПУТП при поддержке Минобрнауки РФ)",
    "category": "osp",
    "status": "ongoing",
    "goals": [
      "money",
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "hardware",
      "medtech",
      "b2b",
      "student"
    ],
    "summary": "Университетская стартап-студия МФТИ, работающая по модели venture building и инвестирующая в наукоёмкие проекты на стадии pre-seed (DeepTech, BioTech, AI, робототехника, микроэлектроника, новые материалы).",
    "funding": "Pre-seed до 8–10 млн ₽",
    "cost": "Бесплатно",
    "legal": "Подача физлицом, ООО при победе",
    "url": "https://ssmipt.ru/",
    "schedule": "Круглогодичный приём"
  },
  {
    "id": "mipt-trackers-school",
    "title": "Школа трекеров ОСП МФТИ",
    "organizer": "Офис студенческого предпринимательства (ОСП) МФТИ",
    "category": "osp",
    "status": "unannounced",
    "goals": [
      "contacts",
      "team",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Образовательная программа (включая формат ДПО) от ОСП МФТИ по подготовке профессиональных бизнес-трекеров для сопровождения технологических стартапов в университетских и корпоративных акселераторах.",
    "cost": "Платно (~48 тыс. ₽)",
    "legal": "Без юрлица",
    "url": "https://inc.mipt.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "ogonek",
    "title": "Фиолетовый огонёк",
    "organizer": "Лига Созидателей",
    "category": "forum",
    "status": "open",
    "goals": [
      "team",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all"
    ],
    "summary": "Москва, Дом предпринимателя (Малый Каретный пер., 11с10). Бесплатные разборы бизнеса и нетворкинг, 18+, регистрация и отбор (слоты на менторство 1-на-1 ограничены).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://ligasozidateli.ru/ogonek",
    "dates": "26 декабря 2026, 13:00–20:30 МСК",
    "expiresAt": "2026-12-26T13:00:00+03:00"
  },
  {
    "id": "vk-cloud-quick-start",
    "title": "VK Cloud — Программа «Быстрый старт в облаке»",
    "organizer": "VK Tech (VK Cloud)",
    "category": "grant",
    "status": "open",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "b2b",
      "ecom"
    ],
    "summary": "Актуальная программа стартовых бонусов и скидок VK Cloud для новых коммерческих клиентов (старая ссылка cloud.vk.com/startup/ редиректит на витрину промо): 150 000 ₽ на 1-й месяц и скидка 50% на 2–3-й месяцы (до 30% на 4-й) + бесплатная миграция.",
    "funding": "150 тыс. ₽ + скидка 50%",
    "cost": "Бесплатно 1-й мес., далее −50%",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://cloud.vk.ru/promopage/quick-start/",
    "dates": "Приём заявок до 31 декабря 2026",
    "expiresAt": "2027-01-01T00:00:00+03:00"
  },
  {
    "id": "elka",
    "title": "Ёлка бизнес-идей",
    "organizer": "ДПИР Москвы",
    "category": "contest",
    "status": "open",
    "goals": [
      "tests"
    ],
    "stages": [
      "idea"
    ],
    "domains": [
      "all"
    ],
    "summary": "Новогодняя онлайн-акция ДПИР Москвы: поделитесь нереализованной бизнес-идеей или выберите чужую. Приз автору лучшей идеи — мерч ДПИР (вручение лично в Москве).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://elka.dpir.party/",
    "eventDate": "2027-01-08",
    "dates": "Подведение итогов 8 января 2027",
    "expiresAt": "2027-01-08T00:00:00+03:00"
  },
  {
    "id": "hse-acc",
    "title": "«Выше идеи» · онлайн-акселератор",
    "organizer": "НИУ ВШЭ — Санкт-Петербург",
    "category": "accelerator",
    "status": "open",
    "goals": [
      "team",
      "tests",
      "money"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Бесплатный онлайн-акселератор (18.01–31.03.2027) для команд 1–4 чел. (капитан — студент/сотрудник вуза или школьник РФ). MVP на входе не нужен; топ-10 выходят в полуфинал с фондом 2,25 млн ₽.",
    "funding": "Фонд финала 2,25 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://fest.hse.ru/accelerator",
    "dates": "До 11 января 2027 включительно",
    "expiresAt": "2027-01-12T00:00:00+03:00"
  },
  {
    "id": "skolkovo-fast-track",
    "title": "Fast Track и статус резидента Сколково",
    "organizer": "Фонд «Сколково»",
    "category": "accelerator",
    "status": "open",
    "goals": [
      "clients",
      "contacts",
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "hardware",
      "b2b",
      "medtech"
    ],
    "summary": "Ускоренная платная программа Fast Track (190 000 ₽ с НДС, ориентир — пилоты и выручка от 5 млн ₽/год, результат за 1 день). Стандартная подача на статус участника на sk.ru бесплатна (20 дней). Для статуса резидента нужно юрлицо РФ.",
    "cost": "190 000 ₽ (Fast Track) / бесплатно (sk.ru)",
    "legal": "Нужно ЮЛ РФ для статуса",
    "url": "https://fasttrack.sk.ru/",
    "eventDate": "2027-01-13",
    "dates": "Потоки Fast Track: 13–21 января 2027",
    "expiresAt": "2027-01-22T00:00:00+03:00",
    "applyFormId": "skolkovo-resident"
  },
  {
    "id": "mik-academy",
    "title": "Академия инноваторов (11-й поток)",
    "organizer": "Московский инновационный кластер",
    "category": "accelerator",
    "status": "open",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "b2b",
      "ecom",
      "ai",
      "edtech",
      "medtech"
    ],
    "summary": "Бесплатная акселерационная программа (онлайн + Москва) для участников от 14 лет из любого региона РФ: трекеры, доработка продукта, пилоты, поиск клиентов и демо-день в мае 2027.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://i.moscow/academy",
    "dates": "11-й поток: до 25 января 2027",
    "expiresAt": "2027-01-26T00:00:00+03:00",
    "applyFormId": "mik-academy"
  },
  {
    "id": "sk-micro",
    "title": "Микрогранты для участников «Сколково» (до 1,5 млн ₽)",
    "organizer": "Фонд «Сколково»",
    "category": "grant",
    "status": "open",
    "goals": [
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all"
    ],
    "summary": "От 180 тыс. до 1,5 млн ₽ на задачу (до 4 млн ₽/год) на прототипы, комплектующие, испытания и патентование. Строго для юрлиц-участников «Сколково» (на прототипы и испытания обязателен статус МТК); подача через promote.budget.gov.ru.",
    "funding": "180 тыс. – 1,5 млн ₽ (до 4 млн/год)",
    "cost": "Бесплатно",
    "legal": "Резидент Сколково + МТК",
    "url": "https://sk.ru/grant-financial-support/microgrants/",
    "dates": "Отбор: 10 декабря 2026 — 29 января 2027",
    "expiresAt": "2027-01-30T00:00:00+03:00"
  },
  {
    "id": "mws-ai-radar",
    "title": "MWS AI Radar — программа для ИИ-команд и стартапов",
    "organizer": "ООО «МТС Веб Сервисы» (MWS, группа МТС)",
    "category": "accelerator",
    "status": "open",
    "goals": [
      "money",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "b2b"
    ],
    "summary": "Корпоративная программа поиска, пилотирования, грантовой и инвестиционной поддержки ИИ-продуктов (ИИ-агенты, LLM/RAG, копилоты, CV, аналитика данных) с общим бюджетом 500 млн ₽. Участие бесплатное, долю в компании не берут.",
    "funding": "Бюджет 500 млн ₽",
    "cost": "Бесплатно",
    "legal": "ЮЛ/ИП (или регистрация ко 2-му этапу)",
    "url": "https://tabs.mts.ru/share/shrBQ2NPALoDSpaC74SGA",
    "dates": "Приём заявок до 31 января 2027",
    "expiresAt": "2027-02-01T00:00:00+03:00"
  },
  {
    "id": "alfa-future-grants",
    "title": "«Альфа-Будущее. Гранты студентам» (ранее «Альфа-Шанс»)",
    "organizer": "АО «Альфа-Банк» (платформа «Альфа-Будущее»)",
    "category": "grant",
    "status": "open",
    "goals": [
      "money",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Всероссийская грантовая программа для студентов вузов РФ: 100 победителей получают по 300 000 ₽ на запуск собственного стартапа/проекта, покупку оборудования, исследования или обучение без жёстких чековых ограничений.",
    "funding": "Грант 300 тыс. ₽",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://alfabank.ru/alfafuture/finance/studentgrants/",
    "dates": "Приём заявок до 31 января 2027",
    "expiresAt": "2027-02-01T00:00:00+03:00"
  },
  {
    "id": "leader-id-startupdrive-corp",
    "title": "StartupDrive: как начать работать с корпорацией (онлайн-встреча Leader-ID)",
    "organizer": "Точка кипения — Санкт-Петербург / сеть Leader-ID (АСИ и Платформа НТИ)",
    "category": "forum",
    "status": "open",
    "goals": [
      "clients",
      "contacts",
      "tests"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "student"
    ],
    "summary": "Бесплатная онлайн-встреча серии StartupDrive в сети Точек кипения о практическом выходе технологического стартапа на пилоты и контракты с крупными корпорациями. Регистрация на 9 февраля 2027 уже открыта (также в сети открыты очные питч-дни 04.03.2027 в СПб и 13.03.2027 в Новосибирске).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://leader-id.ru/events/627356",
    "dates": "9 февраля 2027 (регистрация до 09.02.2027, 13:30)",
    "expiresAt": "2027-02-09T13:30:00+03:00"
  },
  {
    "id": "hse-fest",
    "title": "«Выше идеи» · конкурс стартапов (фонд 2,25 млн ₽)",
    "organizer": "НИУ ВШЭ — Санкт-Петербург",
    "category": "contest",
    "status": "open",
    "goals": [
      "money",
      "contacts",
      "tests"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Всероссийский конкурс университетских стартапов с готовым MVP (команды 1–4 чел., капитан — студент/сотрудник вуза или школьник РФ). Призы: 1 млн / 750 тыс. / 500 тыс. ₽. Финал 24 апреля 2027 в СПб.",
    "funding": "Фонд 2,25 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://fest.hse.ru/",
    "dates": "До 28 февраля 2027",
    "expiresAt": "2027-03-01T00:00:00+03:00"
  },
  {
    "id": "vk-cloud-science",
    "title": "VK Cloud — Программа поддержки академических проектов и исследований («Облако для науки»)",
    "organizer": "VK Tech (VK Cloud)",
    "category": "grant",
    "status": "open",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "medtech",
      "edtech",
      "student",
      "all"
    ],
    "summary": "Облачный грант до 500 000 бонусных рублей на 6 месяцев (с возможностью продления ещё на 6 мес.) для научных, исследовательских и студенческих команд, решающих прикладные некоммерческие и социально значимые задачи.",
    "funding": "До 500 тыс. ₽ (облако)",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://cloud.vk.ru/promopage/oblako-dlya-nauki/",
    "dates": "Действует до 1 июня 2027",
    "expiresAt": "2027-06-02T00:00:00+03:00"
  },
  {
    "id": "sk-startup-village",
    "title": "Startup Village 2027 — технологический фестиваль и «Технологический радар» Сколково",
    "organizer": "Фонд «Сколково»",
    "category": "forum",
    "status": "open",
    "goals": [
      "contacts",
      "clients",
      "money"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "edtech",
      "student"
    ],
    "summary": "Главная ежегодная технологическая конференция и выставка «Стартап-базар» Сколково в формате открытого технологического заказа («Технологический радар»): корпорации озвучивают задачи и бюджеты, стартапы презентуют решения и общаются с инвесторами. Открыта предрегистрация на Startup Village 2027.",
    "cost": "Тарифы 2027 уточняются",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://startupvillage.ru/",
    "schedule": "Предрегистрация на 2027 открыта",
    "applyFormId": "startup-village-2027"
  },
  {
    "id": "iidf-trackers-school",
    "title": "«Школа продуктового трекинга» ФРИИ (поток в марте 2027)",
    "organizer": "Фонд развития интернет-инициатив (ФРИИ)",
    "category": "accelerator",
    "status": "open",
    "goals": [
      "team",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "ecom",
      "edtech",
      "medtech"
    ],
    "summary": "3-дневный интенсивный практический курс ФРИИ по методологии продуктового трекинга (HADI-циклы, CustDev, ABCDX-сегментация, юнит-экономика, трекшн-карта, ИИ в трекинге) с разбором реальных кейсов и собственного стартапа. Платно (85–125 тыс. ₽).",
    "cost": "Платно: 85–125 тыс. ₽",
    "legal": "Без юрлица",
    "url": "https://skills.iidf.ru/",
    "schedule": "Ближайший поток: март 2027"
  },
  {
    "id": "mik-techlab",
    "title": "«Техлаб Москва» — программа разработки и внедрения наукоёмких ИИ-продуктов",
    "organizer": "Фонд «Московский инновационный кластер» (МИК)",
    "category": "accelerator",
    "status": "soon",
    "goals": [
      "clients",
      "tests",
      "money",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "hardware",
      "medtech",
      "b2b"
    ],
    "summary": "Международная программа доработки и коммерциализации наукоёмких ИИ-продуктов (робототехника, новые материалы, агро/биотех, медиатех, прикладной ИИ) под технологические запросы крупного бизнеса. На сайте официально анонсирован запуск весной 2027 года и открыта предзапись.",
    "cost": "Бесплатно",
    "legal": "Старт без ЮЛ (ЮЛ для пилота)",
    "url": "https://i.moscow/measure-supports/site/form/b76be08030734a948bffab18cf477fc8",
    "schedule": "Старт весной 2027 (предзапись открыта)"
  },
  {
    "id": "sprint",
    "title": "Спринт 2.0",
    "organizer": "ФРИИ и Минцифры",
    "category": "accelerator",
    "status": "soon",
    "goals": [
      "clients",
      "tests"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "b2b",
      "ai",
      "edtech"
    ],
    "summary": "Бесплатный 12-недельный акселератор продаж с трекерами. Строго для российских юрлиц (ИТ-компаний), команда от 2 чел., готовый MVP (УГТ ≥ 6), приоритеты импортозамещения ПО.",
    "cost": "Бесплатно",
    "legal": "Строго ЮЛ РФ (УГТ ≥ 6)",
    "schedule": "Старт набора: январь 2027 (до февраля 2027)",
    "url": "https://sprint.iidf.ru/",
    "applyFormId": "sprint-2"
  },
  {
    "id": "gigachat-freemium",
    "title": "GigaChat API — Freemium-пакет 365 млн бесплатных токенов для разработчиков",
    "organizer": "ПАО Сбербанк (Sber Developers)",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "tests",
      "money"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "student",
      "all"
    ],
    "summary": "Бесплатный Freemium-режим GigaChat API для физических лиц и разработчиков в Studio: 365 млн токенов на 12 месяцев по всей линейке моделей GigaChat (Lite, Pro, Max, Ultra) для прототипирования и тестирования ИИ-сервисов.",
    "funding": "365 млн токенов",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://developers.sber.ru/portal/products/gigachat-api",
    "schedule": "Бессрочно (лимит на 12 мес.)"
  },
  {
    "id": "mts-startup-hub",
    "title": "MTS StartUp Hub — резидентская программа, скаутинг и пилоты с МТС",
    "organizer": "ПАО «МТС» / ООО «Экосистема МТС»",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "clients",
      "tests",
      "money",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "ecom"
    ],
    "summary": "Официальная платформа открытых инноваций МТС для запуска коммерческих пилотов с бизнес-подразделениями экосистемы, масштабирования B2C/B2B-стартапов с аналитикой Big Data МТС и доступа к Венчурному клубу МТС.",
    "funding": "Индивидуально",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://startup.mts.ru/submit-application",
    "schedule": "Круглогодичный приём заявок",
    "applyFormId": "mts-startup-hub"
  },
  {
    "id": "sber-unity",
    "title": "SberUnity — венчурная платформа Сбера для пилотов и инвестиций",
    "organizer": "ПАО Сбербанк",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "clients",
      "money",
      "tests",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "ecom",
      "hardware",
      "medtech",
      "edtech"
    ],
    "summary": "Бесплатный маркетплейс стартап-экосистемы Сбера, напрямую связывающий технологические стартапы с корпорациями («Запросы корпораций» на пилоты) и инвесторами (венчурные фонды и бизнес-ангелы, включая базу университетских стартапов).",
    "funding": "Индивидуально",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://sberunity.ru/",
    "schedule": "Круглогодичная платформа"
  },
  {
    "id": "ya-ai",
    "title": "Yandex AI Studio Boost (до 1 млн ₽ на ИИ)",
    "organizer": "Яндекс",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai"
    ],
    "summary": "Грант до 1 млн ₽ на 6 месяцев (100 тыс. сразу + до 900 тыс. по запросу) и скидка до 70% ещё на 6 мес. + архитекторы Яндекса. Строго для юрлиц и ИП РФ с готовым продуктом/MVP.",
    "funding": "До 1 млн ₽ + скидка 70%",
    "cost": "Бесплатно",
    "legal": "Только ЮЛ или ИП РФ",
    "schedule": "Круглогодично (5–10 раб. дней)",
    "url": "https://aistudio.yandex.ru/ru/boost-ai"
  },
  {
    "id": "ya-cloud",
    "title": "Yandex Cloud Boost (облачный грант от 50 тыс. до 1 млн ₽)",
    "organizer": "Яндекс",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "games",
      "edtech",
      "b2b"
    ],
    "summary": "Облачные гранты: 50 тыс. ₽ (Start, 180 дней) и до 1 млн ₽ (Migrate; расширенные лимиты — через партнёрские фонды и акселераторы). Строго для юрлиц и ИП РФ с бизнес-аккаунтом (физлицам недоступно).",
    "funding": "50 тыс. – 1 млн ₽ (облако)",
    "cost": "Бесплатно",
    "legal": "Только ЮЛ или ИП РФ",
    "schedule": "Круглогодично (рассмотрение до 7 дней)",
    "url": "https://yandex.cloud/ru/cloud-boost"
  },
  {
    "id": "rzd-eoi",
    "title": "«Единое окно инноваций» ОАО «РЖД»",
    "organizer": "ОАО «РЖД» (Центр инновационного развития)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "clients",
      "tests",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "hardware",
      "b2b",
      "ai"
    ],
    "summary": "Официальный портал приёма инициативных технологических разработок и откликов на открытые технологические запросы холдинга РЖД с выходом на полигоны опытной эксплуатации и закупки.",
    "funding": "Индивидуально",
    "cost": "Бесплатно",
    "legal": "Старт без ЮЛ (ЮЛ для пилота)",
    "url": "https://eoi.rzd.ru/",
    "schedule": "Круглогодичный приём предложений"
  },
  {
    "id": "rosmolodezh-predprinimay",
    "title": "«Росмолодёжь.Предпринимай» и Клуб молодых предпринимателей",
    "organizer": "Федеральное агентство по делам молодёжи (Росмолодёжь)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "contacts",
      "clients",
      "team",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ecom",
      "b2b",
      "student"
    ],
    "summary": "Всероссийская программа развития молодёжного предпринимательства с 10 бесплатными образовательными модулями (право, финансы, меры господдержки, маркетплейсы, инвестиции, масштабирование), работой с наставниками, региональными клубами и премией «Молодой предприниматель России».",
    "cost": "Бесплатно",
    "legal": "Без ЮЛ на старте",
    "url": "https://молодёжь-развивайся.рф/",
    "schedule": "Круглогодичная программа"
  },
  {
    "id": "mbm-startup-school",
    "title": "«Стартап-школа МБМ» (бесплатный 5-дневный интенсив по запуску бизнеса)",
    "organizer": "ГБУ «Малый бизнес Москвы» (ДПиИР г. Москвы)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "team",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "ecom",
      "b2b",
      "student"
    ],
    "summary": "Бесплатный 5-дневный интенсив (10 модулей) для запуска бизнеса с нуля: проверка бизнес-идеи, конкуренты, маркетинг, юнит-экономика, право и налоги (самозанятость/ИП/ООО), бизнес-план и защита проекта перед экспертами.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://mbm.mos.ru/education",
    "schedule": "Регулярные 5-дневные потоки"
  },
  {
    "id": "itmo-acc",
    "title": "Акселератор ИТМО и Стартап-студия ИТМО",
    "organizer": "Университет ИТМО (Технопарк ИТМО и Факультет технологического менеджмента и инноваций — ФТМИ ИТМО)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "money",
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "medtech",
      "hardware",
      "b2b",
      "student"
    ],
    "summary": "Двухкомпонентная стартап-экосистема ИТМО: (1) Акселератор ИТМО (преакселератор от идеи до продукта + акселератор для роста продаж и инвестиций, аккредитован ФСИ для преакселерации грантополучателей «УМНИК»); (2) Стартап-студия ИТМО для deep-tech проектов (AI/ML, Biotech, Life Sciences, FoodTech, оптика и фотоника, IT-сервисы) с прямым финансированием до PMF и первых продаж.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://accel.itmo.ru/",
    "schedule": "2 потока в год; студия круглый год"
  },
  {
    "id": "hse-inc",
    "title": "Бизнес-инкубатор НИУ ВШЭ (HSE {Inc}): консалтинг и предпринимательские треки",
    "organizer": "Бизнес-инкубатор НИУ ВШЭ (HSE {Inc}) и Школа инноватики и предпринимательства НИУ ВШЭ",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Программы и сервисы Бизнес-инкубатора ВШЭ (сверх «Выше идеи» / HSE FEST): бесплатные 60-минутные онлайн-консультации с практикующими экспертами по финансам и праву (налоги, финмодель, инвесторы, ИС, аккредитация ИТ-компаний, договоры, маркетплейсы), выдача справок для «Студенческого стартапа», а также практико-ориентированные треки «Предпринимательская мастерская» (майнор/МагоЛего) и «Бизнес-акселератор ВШЭ».",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://inc.hse.ru/",
    "schedule": "Консалтинг круглый год по записи"
  },
  {
    "id": "bcmsu-club-forum",
    "title": "Бизнес-клуб МГУ и ежегодный Бизнес-форум МГУ 2027",
    "organizer": "Бизнес-клуб МГУ (на базе Экономического факультета МГУ им. М.В. Ломоносова)",
    "category": "forum",
    "status": "ongoing",
    "goals": [
      "team",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Активное университетское сообщество предпринимателей, студентов и выпускников при ЭФ МГУ: круглогодичный приём заявок на вступление в клуб и на вхождение в команды стартапов (IT, НИОКР, менеджмент, маркетинг, финансы, HR, PR), регулярные Open Talk с фаундерами и MSU Startup Day. Также официально анонсирован Бизнес-форум МГУ на 22 мая 2027 года (2000 участников, 10 часов программы).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://bc.msu.ru/",
    "schedule": "Клуб круглый год; форум 22 мая 2027"
  },
  {
    "id": "mik-contract-exchange",
    "title": "Биржа контрактного производства МИК",
    "organizer": "Фонд «Московский инновационный кластер» (МИК)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "tests",
      "contacts",
      "clients"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "hardware",
      "b2b",
      "medtech"
    ],
    "summary": "Бесплатная цифровая площадка на i.moscow для поиска проверенных российских контрактных производств (мехобработка, приборостроение, сборка компонентов) под опытные прототипы и серийные партии: 1 300+ аккредитованных заводов в 65+ регионах РФ.",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://i.moscow/contract_exchange/",
    "schedule": "Круглогодичная площадка"
  },
  {
    "id": "iidf-invest-accel",
    "title": "Инвестиции и Бизнес-акселератор ФРИИ (от 3 до 200 млн ₽)",
    "organizer": "Фонд развития интернет-инициатив (ФРИИ)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "money",
      "clients",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "b2b",
      "ecom",
      "hardware",
      "edtech",
      "medtech",
      "games"
    ],
    "summary": "Венчурные инвестиции ФРИИ от 3 до 200 млн ₽ в ИТ-стартапы (software, hardware, web, mobile) с готовым продуктом и первыми продажами в связке с 3-месячной акселерацией, либо коммерческий трекинг без передачи доли.",
    "funding": "Инвестиции 3–200 млн ₽",
    "cost": "За долю / платный трек",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://invest.iidf.ru/",
    "schedule": "Круглогодичный отбор"
  },
  {
    "id": "mvf-dev-loans",
    "title": "Льготные займы на развитие МВФ (соинвестирование 1:1 с бизнес-ангелами до 50 млн ₽)",
    "organizer": "Московский венчурный фонд (МВФ)",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "edtech"
    ],
    "summary": "Льготное соинвестирование для ранних московских стартапов (Pre-seed / Seed) с рабочим MVP: целевой заём МВФ до 50 млн ₽ под 10% годовых до 5 лет без размытия доли в пропорции >= 1:1 к вложениям аккредитованного бизнес-ангела.",
    "funding": "Заём до 50 млн ₽ (10%)",
    "cost": "Подача бесплатно (заём 10%)",
    "legal": "Нужно ЮЛ/ИП в Москве",
    "url": "https://i.moscow/VC",
    "schedule": "Круглогодичный приём заявок"
  },
  {
    "id": "asi-leader-projects",
    "title": "Отбор лидерских проектов АСИ (нефинансовая и GR-поддержка зрелых проектов)",
    "organizer": "Агентство стратегических инициатив (АСИ)",
    "category": "contest",
    "status": "ongoing",
    "goals": [
      "clients",
      "tests",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "edtech",
      "medtech"
    ],
    "summary": "Программа безвозмездной нефинансовой поддержки зрелых технологических и социально значимых проектов (от MVP): снятие регуляторных барьеров, выход на министерства, регионы и индустриальных партнёров (Сбер, РЖД, Ростех, Роскосмос, ВШЭ и др.).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://asi.ru/leaders/lead-projects/",
    "schedule": "Волны отбора в течение года"
  },
  {
    "id": "severstal-innovations",
    "title": "Открытые инновации ПАО «Северсталь» (пилотирование и Severstal Ventures)",
    "organizer": "ПАО «Северсталь»",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "clients",
      "tests",
      "money",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "hardware",
      "b2b",
      "ai"
    ],
    "summary": "Непрерывная программа открытых инноваций «Северстали» (развитие Severstal SteelTech Accelerator): приём технологических решений под производственные челленджи с пилотированием на активах компании и потенциальными инвестициями от Severstal Ventures.",
    "funding": "Индивидуально",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://innovations.severstal.com/",
    "schedule": "Круглогодично (оценка до 2 недель)"
  },
  {
    "id": "moscow-vc-pitches",
    "title": "Питч-сессии Московского венчурного фонда",
    "organizer": "Московский венчурный фонд",
    "category": "forum",
    "status": "ongoing",
    "goals": [
      "contacts",
      "money"
    ],
    "stages": [
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "b2b",
      "ecom",
      "ai",
      "hardware"
    ],
    "summary": "Очные питч-сессии в кластере «Ломоносов» перед частными инвесторами и фондами. Гостям — вход по анонсам в @MoscowVC; для выступления на сцене нужен отбор / «Инвестиционная упаковка».",
    "cost": "Бесплатно",
    "legal": "Зритель без ЮЛ / спикер после отбора",
    "schedule": "Регулярно (расписание 2027 в @MoscowVC)",
    "url": "https://moscow.vc/"
  },
  {
    "id": "nti-boiling-points",
    "title": "Предпринимательские Точки кипения и экосистема Leader-ID (ПУТП / НТИ)",
    "organizer": "Платформа НТИ / АНО «Платформа НТИ» при поддержке Минобрнауки РФ (ПУТП)",
    "category": "forum",
    "status": "ongoing",
    "goals": [
      "team",
      "contacts",
      "tests",
      "clients"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "ai",
      "hardware",
      "b2b",
      "student"
    ],
    "summary": "Сеть университетских пространств коллективной работы и цифровая платформа Leader-ID для бесплатного доступа к питч-сессиям, университетским акселераторам, коворкингам, экспертам НТИ и индустриальным партнёрам.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://leader-id.ru/",
    "schedule": "Ежедневная афиша на Leader-ID"
  },
  {
    "id": "mvf-invest-pack",
    "title": "Программа «Инвестиционная упаковка» (МВФ и МИК)",
    "organizer": "Московский венчурный фонд (МВФ) и Московский инновационный кластер (МИК)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "money",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "edtech",
      "ecom"
    ],
    "summary": "Бесплатная программа подготовки технологических стартапов к привлечению инвестиций: 31 час видеолекций (19 модулей — от Data Room и финмодели до Term Sheet, SAFE и питча), готовые шаблоны, двухдневный интенсив, индивидуальная доработка с менторами и питч перед фондами.",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://i.moscow/invest/packaging",
    "schedule": "Онлайн-курс доступен круглый год"
  },
  {
    "id": "mik-pilot-testing",
    "title": "Программа пилотного тестирования инноваций МИК (+ гранты на пилотирование до 4 млн ₽)",
    "organizer": "Фонд «Московский инновационный кластер» (МИК)",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "tests",
      "money",
      "clients"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "edtech"
    ],
    "summary": "Апробация технологических продуктов на 354 городских, федеральных и коммерческих площадках Москвы (вкл. «Сколково») в 8 отраслевых хабах с возможностью компенсировать расходы грантом МИК до 2–4 млн ₽ в периоды открытых отборов.",
    "funding": "Грант до 2–4 млн ₽",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП в Москве",
    "url": "https://i.moscow/pilot",
    "schedule": "Пилоты круглый год; грант пока закрыт"
  },
  {
    "id": "mai-startup-ecosystem",
    "title": "Стартап-экосистема МАИ («Бизнес.Сборка», «Бизнес.Запуск», «Бизнес.Полёт»)",
    "organizer": "ФГБОУ ВО «Московский авиационный институт (НИУ)», Центр развития технологического предпринимательства (ЦРТП МАИ)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "hardware",
      "ai",
      "b2b",
      "student"
    ],
    "summary": "Трёхуровневая стартап-экосистема МАИ: нижний акселератор «Бизнес.Сборка» (8 недель, от идеи до МЖП/MVP), верхний акселератор «Бизнес.Запуск» (9 недель, от MVP до PMF, первых клиентов и пилотов) и постакселератор-инкубатор «Бизнес.Полёт» с правовыми и ИС-консультациями.",
    "funding": "Фонд 1 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://startup.mai360.ru/",
    "schedule": "Входные заявки круглый год"
  },
  {
    "id": "evolution",
    "title": "Стартовый грант «Тест Evolution» (4 000 бонусов)",
    "organizer": "Cloud.ru",
    "category": "grant",
    "status": "ongoing",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "b2b",
      "games",
      "ecom",
      "edtech"
    ],
    "summary": "4 000 бонусов (= 4 000 ₽) на 180 дней физлицам за первую привязку новой банковской карты. Важно: НЕ действует на GPU, Foundation Models, ML Inference, Container Apps и Маркетплейс — только базовый хостинг.",
    "funding": "4 000 ₽ (CPU-облако)",
    "cost": "Бесплатно",
    "legal": "Только физлица",
    "schedule": "Круглогодично (на 180 дней)",
    "url": "https://cloud.ru/docs/billing/ug/topics/concepts__start_grant"
  },
  {
    "id": "sber-student",
    "title": "Студенческий акселератор Сбера (SberStudent / Цифровой помощник «Кофаундер»)",
    "organizer": "ПАО Сбербанк (СберКласс / «Поколение Tech»)",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts",
      "money"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "ai",
      "student"
    ],
    "summary": "Бесплатная цифровая программа технологического предпринимательства Сбера для студентов, аспирантов, преподавателей и школьников: путь от поиска идеи до питч-дека, прототипа через вайбкодинг и публикации на Витрине стартапов с доступом к партнёрским программам.",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://cofounder-ai.ru/?login=gigaid",
    "schedule": "Постоянный онлайн-доступ",
    "applyFormId": "sber-student"
  },
  {
    "id": "putp-techtraining",
    "title": "Тренинги предпринимательских компетенций (ПУТП, оператор — МФТИ)",
    "organizer": "МФТИ (федеральный оператор) в рамках федерального проекта «Технологии» / ПУТП",
    "category": "accelerator",
    "status": "ongoing",
    "goals": [
      "team",
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "student"
    ],
    "summary": "Федеральная сеть бесплатных однодневных практических бизнес-интенсивов и деловых игр для студентов вузов РФ, оператором которой выступает МФТИ. Помогает с нуля протестировать роль техпредпринимателя, собрать команду и сформулировать концепцию MVP.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://study-techtraining.mipt.ru/",
    "schedule": "Сессии круглый год в вузах РФ"
  },
  {
    "id": "sber500",
    "title": "Sber500 — международный IT-акселератор Сбера",
    "organizer": "ПАО Сбербанк",
    "category": "accelerator",
    "status": "unannounced",
    "goals": [
      "clients",
      "money",
      "tests",
      "contacts"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "ecom",
      "all"
    ],
    "summary": "Флагманский международный IT-акселератор Сбера с треками GigaChat и Disrupt (фокус — GenAI и DeepTech): 3-недельный онлайн-буткемп для 150 команд, основная акселерация для топ-25 стартапов и Демо-день на Moscow Startup Summit.",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ или ИП",
    "url": "https://sberbank-500.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "yandex-cup",
    "title": "Yandex Cup — международный чемпионат по программированию, ML и аналитике",
    "organizer": "ООО «Яндекс»",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "money",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "ai",
      "student",
      "all"
    ],
    "summary": "Международный чемпионат Яндекса по направлениям «Машинное обучение», «Алгоритм» и «Аналитика» для разработчиков (18+) и юниоров (14–17 лет). Сезон 2026 года официально перенесён организаторами на 2027 год.",
    "funding": "Фонд 9 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://yandex.ru/cup/",
    "schedule": "Перенесён на 2027 (даты не объявлены)"
  },
  {
    "id": "rosmolodezh-microgrants",
    "title": "«Росмолодёжь.Гранты: Микрогранты»",
    "organizer": "Федеральное агентство по делам молодёжи (Росмолодёжь)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "edtech",
      "student"
    ],
    "summary": "Заочный грантовый конкурс для физических лиц на запуск компактных социально значимых и научно-образовательных молодёжных проектов (18–19 номинаций, включая #создавай_возможности и #вклад_в_будущее) с упрощённой системой отчётности.",
    "funding": "Грант 5–300 тыс. ₽",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://grants.myrosmol.ru/",
    "schedule": "Набор на 2027 пока не объявлен",
    "applyFormId": "rosmolodezh-grants"
  },
  {
    "id": "msu-formula-uspekha",
    "title": "Акселератор МГУ «Формула Успеха» (Научный парк МГУ)",
    "organizer": "Научный парк МГУ им. М.В. Ломоносова совместно с Экономическим и Химическим факультетами МГУ",
    "category": "accelerator",
    "status": "unannounced",
    "goals": [
      "money",
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "hardware",
      "ai",
      "medtech",
      "b2b",
      "edtech",
      "student"
    ],
    "summary": "Флагманская deep-tech акселерационная программа Научного парка МГУ (линейка программ «Формула») для студентов, аспирантов, учёных и недавних выпускников ЛЮБОГО вуза РФ. 4 трека по зрелости: «Желание» (без идеи, по задачам корпораций), «Идея» (TRL 1–2), «Наработки» (TRL 3–4) и «Масштабирование» (TRL 5–7, с зарегистрированной компанией).",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://x-startup.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "misis-acc",
    "title": "Акселератор Университета МИСИС",
    "organizer": "НИТУ МИСИС (Отдел развития технологического предпринимательства, в рамках ПУТП Минобрнауки РФ)",
    "category": "accelerator",
    "status": "unannounced",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "hardware",
      "ai",
      "medtech",
      "b2b",
      "student"
    ],
    "summary": "Интенсивная университетская программа ускоренного развития технологических стартапов ранних стадий (6 этапов: обучение, еженедельный трекинг, отраслевая экспертиза, нетворкинг, Демо-день и постакселерационное сопровождение), включая специализированный трек «Аддитивные технологии» на базе ПИШ МИСИС и модуль по ИИ.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://misis.ru/university/struktura-universiteta/centers/ortp/accelerator/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "bmstu-crtp-acc",
    "title": "Акселерационные программы ЦРТП МГТУ им. Н.Э. Баумана",
    "organizer": "Центр развития технологического предпринимательства (ЦРТП) МГТУ им. Н.Э. Баумана при поддержке Платформы НТИ / ПУТП",
    "category": "accelerator",
    "status": "unannounced",
    "goals": [
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "hardware",
      "ai",
      "b2b",
      "student"
    ],
    "summary": "Проектный интенсив длительностью 2–3 месяца для студенческих инженерных и технологических стартапов (включая отраслевые треки «Умный город» и «Робототехника и БАС»), а также экосистема «Бауманское Братство» для взаимодействия с выпускниками-предпринимателями, инвесторами и индустриальными партнёрами.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://business.bmstu.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "changellenge-cup",
    "title": "Всероссийские кейс-чемпионаты Changellenge >> Cup Russia и Cup IT",
    "organizer": "Changellenge >>",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "team",
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "ai",
      "b2b",
      "ecom",
      "student"
    ],
    "summary": "Флагманские весенние всероссийские кейс-чемпионаты Changellenge >>: Cup Russia (бизнес-стратегия, финансы, маркетинг, консалтинг) и Cup IT (аналитика данных, B2B/B2C продакт-менеджмент, ИТ-бизнес без обязательного глубокого кодинга). Решение реальных бизнес- и продуктовых задач от ВТБ, Альфа-Банка, X5, МТС и других партнёров.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://changellenge.com/championships/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "digital-breakthrough-ai",
    "title": "Всероссийский конкурс «Цифровой прорыв. Сезон: Искусственный интеллект»",
    "organizer": "АНО «Россия — страна возможностей» при поддержке Минэкономразвития РФ",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "money",
      "team",
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "b2b",
      "student"
    ],
    "summary": "Федеральная серия окружных, всероссийских, международных хакатонов и спецпроектов по искусственному интеллекту, машинному обучению, компьютерному зрению, LLM и Big Data по кейсам бизнеса и госорганов.",
    "funding": "Фонды 1,5–10 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://hacks-ai.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "tvoy-hod-delayu",
    "title": "Всероссийский студенческий проект «Твой Ход» — конкурсный трек «Делаю»",
    "organizer": "АНО «Россия — страна возможностей», Росмолодёжь, Министерство науки и высшего образования РФ",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "money",
      "team",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "edtech",
      "student"
    ],
    "summary": "Флагманский конкурсный трек всероссийского студенческого проекта «Твой Ход» для студентов-лидеров, реализующих собственные социально значимые и студенческие проекты. Победители получают премию 1 000 000 ₽ без требования открывать юрлицо.",
    "funding": "Премия 1 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://tvoyhod.online/",
    "schedule": "Новый сезон 2027 пока не объявлен"
  },
  {
    "id": "mik-patent-grants",
    "title": "Гранты МИК на патентование в РФ и за рубежом",
    "organizer": "Фонд «Московский инновационный кластер» (МИК)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "hardware",
      "medtech",
      "ai",
      "b2b"
    ],
    "summary": "Финансовая компенсация затрат московских технологических компаний, вузов и НИИ на получение патентов РФ (изобретения, полезные модели, промышленные образцы) и подачу международных (PCT) и зарубежных патентных заявок.",
    "funding": "До 1 млн ₽ РФ / до 5 млн ₽ мир",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП в Москве",
    "url": "https://i.moscow/ip/patent_russia",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "phystech-union-mentors",
    "title": "Клуб менторов Физтех-Союза",
    "organizer": "Союз «Физтех-Союз» (сообщество выпускников-предпринимателей и партнёров МФТИ)",
    "category": "forum",
    "status": "unannounced",
    "goals": [
      "contacts",
      "tests",
      "clients"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "hardware",
      "b2b",
      "student"
    ],
    "summary": "Регулярная программа персонального наставничества от 68 успешных выпускников МФТИ — предпринимателей, топ-менеджеров и инвесторов (более 650 студентов и 90 проектов уже прошли программу). Помогает проработать стратегию стартапа, первые продажи, карьерный трек и получить прямые контакты в индустрии.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://phystech-union.org/klub-mentorov/",
    "schedule": "2 сезона в год (Весна'27 не объявлена)"
  },
  {
    "id": "mts-true-tech-hack",
    "title": "МТС True Tech Hack — хакатон по ИИ-решениям для платформ MWS",
    "organizer": "ООО «МТС Веб Сервисы» (MWS / МТС)",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "money",
      "team",
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "ai",
      "b2b",
      "student"
    ],
    "summary": "Ежегодный ИИ-хакатон МТС и MWS с внешним треком для независимых команд (1 500 000 ₽) и внутренним треком (1 500 000 ₽): разработка прикладных ИИ-решений для платформ MWS с офлайн-защитой финалистов в Москве.",
    "funding": "Фонд 3 млн ₽",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://truetechhack.ru/",
    "schedule": "Анонсирован на 2027 (даты не объявлены)"
  },
  {
    "id": "lct-moscow",
    "title": "Международный хакатон «Лидеры цифровой трансформации» (ЛЦТ)",
    "organizer": "Правительство Москвы, Фонд «Московский инновационный кластер» (i.moscow)",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "money",
      "team",
      "tests",
      "clients",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "b2b",
      "hardware",
      "medtech",
      "edtech",
      "student"
    ],
    "summary": "Ежегодный масштабный международный хакатон Мэра Москвы для IT-разработчиков, DS/ML-специалистов, дизайнеров, продактов и аналитиков. Участники в командах 2–5 человек решают прикладные технологические задачи (20 кейсов в 2026 году) от городских ведомств Москвы и крупных корпораций (ИИ, Big Data, CV, робототехника, городские сервисы).",
    "funding": "Фонд 40 млн ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://i.moscow/lct",
    "schedule": "Новый сезон 2027 пока не объявлен"
  },
  {
    "id": "sk-minigrants-pilot",
    "title": "Минигранты «Сколково» на показательное внедрение и доращивание технологий (до 10 млн ₽)",
    "organizer": "Фонд «Сколково»",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests",
      "clients"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "hardware",
      "b2b",
      "medtech"
    ],
    "summary": "Целевые минигранты Сколково до 10 млн ₽ для резидентов (сверх микрогрантов): пилотное (показательное) внедрение на площадках «Сколково» или индустриальных партнёров, а также доращивание технологий (повышение TRL, испытания, прототип).",
    "funding": "Минигрант до 10 млн ₽",
    "cost": "Бесплатно",
    "legal": "Резидент Сколково (ЮЛ)",
    "url": "https://sk.ru/grant-financial-support/minigrants/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "ya-v-dele",
    "title": "Программа и конкурс «Я в деле»",
    "organizer": "Я в деле",
    "category": "contest",
    "status": "unannounced",
    "goals": [
      "team",
      "tests",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "student",
      "ecom",
      "b2b",
      "edtech"
    ],
    "summary": "Бесплатный практический предпринимательский курс и конкурс для студентов вузов и колледжей с наставниками и финалом «Битва проектов». 10-й сезон завершён в декабре 2026; открыта предзапись на 11-й.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "11-й сезон 2027 пока не объявлен",
    "url": "https://явделе.рф/"
  },
  {
    "id": "rosmolodezh-grants",
    "title": "Росмолодёжь.Гранты (до 1 млн ₽)",
    "organizer": "Росмолодёжь",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "edtech",
      "student",
      "games"
    ],
    "summary": "Гранты от 5 тыс. до 1 млн ₽ (микрогранты до 300 тыс. ₽) для граждан РФ 14–35 лет строго на социально значимые и образовательные некоммерческие проекты (не для коммерческих стартапов).",
    "funding": "Грант до 1 млн ₽",
    "cost": "Бесплатно",
    "legal": "Только физлица 14–35 лет",
    "schedule": "1-й сезон 2027 пока не объявлен",
    "url": "https://myrosmol.ru/",
    "applyFormId": "rosmolodezh-grants"
  },
  {
    "id": "tbank-scholarship",
    "title": "Стипендия Т-Банка (Т-Образование: «Разработка», «Аналитика», «Наука»)",
    "organizer": "АО «ТБанк» (платформа «Т-Образование»)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "ai",
      "student",
      "all"
    ],
    "summary": "Ежегодная стипендиальная программа Т-Образования для сильных студентов и молодых исследователей: 30 000 ₽/мес. в течение учебного года (треки «Разработка» и «Аналитика») или гранты 50 000–200 000 ₽ за научные публикации и конференции («Наука»).",
    "funding": "30 тыс. ₽/мес (до 300 тыс. ₽)",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://education.tbank.ru/scholarship/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "fsi-business-start",
    "title": "ФСИ «Бизнес-Старт»",
    "organizer": "Фонд содействия инновациям (ФСИ) в рамках федпроекта «Технологии»",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "clients"
    ],
    "stages": [
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "ai",
      "hardware",
      "b2b",
      "medtech"
    ],
    "summary": "Грантовая поддержка коммерциализации, создания, расширения или модернизации производства инновационной продукции для малых предприятий, ранее успешно завершивших НИОКР по программе «Старт».",
    "funding": "Грант до 18 млн ₽",
    "cost": "Бесплатно (софин ≥ 30%)",
    "legal": "Нужно ЮЛ (МСП)",
    "url": "https://online.fasie.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "fsi-start-vzlet",
    "title": "ФСИ «Старт-Взлёт» (программа «Старт»)",
    "organizer": "Фонд содействия инновациям (ФСИ)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "ai",
      "hardware",
      "medtech",
      "b2b",
      "student"
    ],
    "summary": "Грантовый конкурс ФСИ для физических лиц на проведение НИОКР (8–12 месяцев в 2 этапа) по созданию ранних технологических продуктов в 6 направлениях (Н1–Н6: цифровые технологии, медицина, новые материалы, приборы, биотех, энергетика) без требования внебюджетного софинансирования.",
    "funding": "Грант до 3 млн ₽",
    "cost": "Бесплатно",
    "legal": "Подача физлицом, ООО при победе",
    "url": "https://online.fasie.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "fsi-start-ai",
    "title": "ФСИ «Старт-Искусственный интеллект» (Старт-ИИ)",
    "organizer": "Фонд содействия инновациям (ФСИ)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "b2b",
      "medtech",
      "hardware",
      "student"
    ],
    "summary": "Специализированный грантовый конкурс программы «Старт» на проведение 12-месячных НИОКР по разработке продуктов, сервисов и платформенных решений с применением технологий искусственного интеллекта (CV, NLP/LLM, распознавание речи, СППР и др.).",
    "funding": "Грант до 5 млн ₽",
    "cost": "Бесплатно",
    "legal": "Подача физлицом, ООО при победе",
    "url": "https://online.fasie.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "fsi-start-ct",
    "title": "ФСИ «Старт-Цифровые технологии» (Старт-ЦТ)",
    "organizer": "Фонд содействия инновациям (ФСИ)",
    "category": "grant",
    "status": "unannounced",
    "goals": [
      "money",
      "tests"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "ai",
      "b2b",
      "edtech",
      "ecom",
      "student"
    ],
    "summary": "Специализированный грантовый конкурс программы «Старт» на 12-месячные НИОКР по разработке российских программных продуктов и цифровых платформ без внебюджетного софинансирования.",
    "funding": "Грант до 5 млн ₽",
    "cost": "Бесплатно",
    "legal": "Подача физлицом, ООО при победе",
    "url": "https://online.fasie.ru/",
    "schedule": "Набор на 2027 пока не объявлен"
  },
  {
    "id": "ya-profi",
    "title": "Всероссийская олимпиада студентов «Я — профессионал» (X сезон 2026/2027)",
    "organizer": "Ассоциация организаторов студенческих олимпиад «Я — профессионал», АНО «Россия — страна возможностей», Минобрнауки РФ, Яндекс и ведущие вузы РФ (вкл. МФТИ, НИУ ВШЭ, ИТМО, МГУ)",
    "category": "contest",
    "status": "closed",
    "goals": [
      "money",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "all",
      "ai",
      "hardware",
      "medtech",
      "b2b",
      "edtech",
      "student"
    ],
    "summary": "Крупнейшая всероссийская студенческая олимпиада (в X сезоне 2026/2027 — 230 608 уникальных участников). Включает профильные для стартаперов направления: «Искусственный интеллект» (МФТИ), «Инновационное предпринимательство» (ТПУ), «Продуктовый менеджмент в цифровом бизнесе» (ИТМО), «Управление цифровым продуктом и инноватика» (РАНХиГС), «Программирование и ИТ» (ИТМО), «Бизнес-информатика» (ВШЭ).",
    "funding": "Премии 100–300 тыс. ₽",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "url": "https://yandex.ru/profi/",
    "schedule": "Отбор закрыт 10.11.2026; финалы фев.–апр. 2027"
  },
  {
    "id": "mts-true-tech-champ",
    "title": "МТС True Tech Champ — Всероссийский ИТ-чемпионат",
    "organizer": "ООО «МТС Веб Сервисы» (MWS)",
    "category": "contest",
    "status": "closed",
    "goals": [
      "money",
      "team",
      "contacts"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "ai",
      "hardware",
      "student",
      "all"
    ],
    "summary": "Всероссийский чемпионат по алгоритмическому программированию (индивидуальный трек) и программированию роботов — робособак и манипуляторов (командный трек) с призовым фондом 10 250 000 ₽. Отборы 4-го сезона завершены осенью 2026, очный финал в Москве состоится весной 2027.",
    "funding": "Фонд 10,25 млн ₽",
    "cost": "Бесплатно",
    "legal": "Нужно ЮЛ/ИП",
    "url": "https://truetechchamp.ru/",
    "schedule": "Отбор закрыт; финал весной 2027"
  },
  {
    "id": "fsi-start-1",
    "title": "Программа «Старт-1» (грант до 5 млн ₽)",
    "organizer": "Фонд содействия инновациям",
    "category": "grant",
    "status": "closed",
    "goals": [
      "money"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "hardware",
      "ai",
      "b2b",
      "medtech"
    ],
    "summary": "Грант до 5 млн ₽ на НИОКР на 12 мес. без софинансирования для физлиц (с созданием ООО при победе) или юрлиц-МСП не старше 2 лет. Очередь 2026 завершена, даты на 2027 пока не объявлены.",
    "funding": "Грант до 5 млн ₽",
    "cost": "Бесплатно (0% софин)",
    "legal": "Физлица (ООО при победе) или МСП ≤ 2 лет",
    "schedule": "Отбор 2026 закрыт; новый в 2027 не объявлен",
    "url": "https://fasie.ru/programs/programma-start/"
  },
  {
    "id": "fsi-umnik",
    "title": "Программа «УМНИК» (грант 500 тыс. ₽)",
    "organizer": "Фонд содействия инновациям",
    "category": "grant",
    "status": "closed",
    "goals": [
      "money"
    ],
    "stages": [
      "idea",
      "mvp"
    ],
    "domains": [
      "hardware",
      "ai",
      "medtech"
    ],
    "summary": "Грант 500 тыс. ₽ на 12 мес. НИР для граждан РФ 18–35 лет, ранее не получавших гранты ФСИ (обязательны преакселерация и заявка на РИД). Приём 2026 закрыт, даты 2027 не объявлены.",
    "funding": "Грант 500 тыс. ₽",
    "cost": "Бесплатно",
    "legal": "Только физлица 18–35 лет",
    "schedule": "Отбор 2026 закрыт; даты 2027 не объявлены",
    "url": "https://fasie.ru/programs/programma-umnik/"
  },
  {
    "id": "fsi-student-startup",
    "title": "Студенческий стартап (грант 1 млн ₽)",
    "organizer": "Фонд содействия инновациям",
    "category": "grant",
    "status": "closed",
    "goals": [
      "money"
    ],
    "stages": [
      "idea",
      "mvp",
      "pilot"
    ],
    "domains": [
      "all",
      "student",
      "ai",
      "b2b",
      "ecom",
      "hardware",
      "edtech",
      "medtech"
    ],
    "summary": "Грант 1 млн ₽ на 12 месяцев для студентов и аспирантов вузов РФ (при победе обязательна регистрация ООО с долей ≥ 51%). 8-я очередь закрыта 01.12.2026; даты 9-й очереди 2027 не объявлены.",
    "funding": "Грант 1 млн ₽",
    "cost": "Бесплатно",
    "legal": "Подача физлицом, ООО при победе",
    "schedule": "8-я оч. закрыта 01.12.2026; 9-я оч. ожидается в 2027",
    "url": "https://fasie.ru/studstartup/",
    "applyFormId": "student-startup"
  },
  {
    "id": "strong-ideas-forum",
    "title": "Форум «Сильные идеи для нового времени»",
    "organizer": "АСИ и Росконгресс",
    "category": "forum",
    "status": "closed",
    "goals": [
      "contacts",
      "clients"
    ],
    "stages": [
      "mvp",
      "pilot",
      "sales"
    ],
    "domains": [
      "all",
      "hardware",
      "ai",
      "b2b",
      "edtech",
      "medtech"
    ],
    "summary": "Федеральный отбор проектов с экспертной оценкой, ТОП-100 и поддержкой партнёров (без прямого денежного гранта). Цикл 2026 завершён, даты сбора 2027 не объявлены.",
    "cost": "Бесплатно",
    "legal": "Без юрлица",
    "schedule": "Цикл 2026 завершён; 2027 не объявлен",
    "url": "https://ideas.roscongress.org/"
  }
];

const domainMatchers = [
  ["ecom", /селлер|маркетплейс|wildberries|\bwb\b|ozon|авито|avito|1688|taobao|poizon|карго|закупк|товар|e-?commerce|ритейл|интернет-магазин/iu],
  ["ai", /\bии\b|\bai\b|\bllm\b|\bgpt\b|\bml\b|нейросет|машинн\p{L}*\s+обучен|аналитик\p{L}*\s+данн|распознаван|компьютерн\p{L}*\s+зрен|чат-?бот|telegram-?бот/iu],
  ["b2b", /\bb2b\b|\bsaas\b|подписк|компан|бизнес|предприят|завод|производств|кофе|ресторан|агентств|смен\p{L}*|автоматизац|логистик|\bcrm\b/iu],
  ["hardware", /прибор|датчик|стенд|робот|дрон|бпла|станок|электроник|микросхем|материал|энергетик|биотех|хими|лаборатор|промышленн/iu],
  ["edtech", /обучен|образован|курс\p{L}*|школьник|ученик|репетитор|тренаж[её]р|учебн/iu],
  ["medtech", /медиц|врач|клиник|пациент|здоров|диагност|биомед|фарм/iu],
  ["games", /игр\p{L}*|гейм|gamedev|unity|unreal|киберспорт/iu],
  ["student", /студент|мфти|маи|мисис|вшэ|мгу|бауман|вуз|университет|аспирант|физтех|бакалавр|магистр|диплом|учусь/iu]
];

const noSalesPattern = /(?:оплат\p{L}*\s+(?:от\s+\p{L}+\s+)?пока\s+нет|нет\s+(?:оплат|продаж|выручк)|без\s+(?:продаж|оплат|выручк)|выручк\p{L}*\s*(?:[:—–-]\s*)?0\b|платящ\p{L}*\s+клиент\p{L}*\s*(?:[:—–-]\s*)?0\b|0\s+(?:оплат|продаж|платящ))/iu;
const hasSalesPattern = /(?:выручк|оплаченн|контракт|платящ\p{L}*\s+клиент|продаж|mrr|оборот|тыс\.?\s*₽|млн\s*₽|руб\s*\/\s*мес|₽\s*\/\s*мес)/iu;
const positiveMoneyPattern = /(?:[1-9]\d*(?:[\s.,]\d+)?\s*(?:тыс|млн|к\b|₽|руб)|(?:оплачен\p{L}*\s+контракт|[1-9]\d*\s+платящ|[1-9]\d*\s+оплат))/iu;
const pilotPattern = /пилот|регистрац|аккаунт|пользовател|проверен|тест\p{L}*\s+на|сайт\s+и\s+.*работа|запущен|клиент\p{L}*\s+тестир/iu;
const mvpPattern = /\bmvp\b|прототип|рабоч\p{L}*\s+продукт|работающ\p{L}*\s+продукт|бета|демо|сайт|бот|приложен|сервис|сборщик/iu;

export function detectProfile(facts = {}) {
  // Стадию подтверждают и сами слова автора, и его результаты.
  const stageText = [facts.stage, facts.results].map(text => String(text ?? "").trim()).filter(Boolean).join("\n");
  const fullText = Object.values(facts).map(v => String(v ?? "")).join("\n");

  const explicitlyNoSales = noSalesPattern.test(stageText);
  let stage = "idea";
  if (stageText && !explicitlyNoSales && hasSalesPattern.test(stageText) && positiveMoneyPattern.test(stageText)) {
    stage = "sales";
  } else if (stageText && pilotPattern.test(stageText)) {
    stage = "pilot";
  } else if (mvpPattern.test(stageText || fullText)) {
    stage = "mvp";
  }

  const domains = domainMatchers
    .filter(([, pattern]) => pattern.test(fullText))
    .map(([key]) => key);

  // Определяем приоритетные задачи основателя по запросу и стадии.
  const askText = String(facts.ask ?? "").trim();
  const teamText = String(facts.team ?? "").trim();
  const goals = [];
  if (/грант|бюджет|инвестиц|раунд|₽|р\.|руб|тыс|млн|финанс|разработк/iu.test(askText)) goals.push("money");
  if (/в команду|команд|маркетолог|разработчик|дизайнер|сооснов|напарник|продажник|привлечен/iu.test(askText) ||
      (teamText && /разработ|програм|продукт/iu.test(teamText) && !/продаж|маркетинг|привлечен|менеджер/iu.test(teamText))) {
    goals.push("team");
  }
  if (/тест|фидбэк|обратн|интервью|проверить|разбер/iu.test(askText)) goals.push("tests");
  if (/пилот|клиент|продавц|селлер|продаж|заказчик|компан/iu.test(askText)) goals.push("clients");
  if (/контакт|эксперт|трекер|ментор|партн[её]р|инвестор|знакомств/iu.test(askText)) goals.push("contacts");
  if (goals.length === 0) {
    const byStage = { idea: ["money", "team", "tests"], mvp: ["tests", "team", "money"], pilot: ["clients", "contacts"], sales: ["contacts", "clients"] };
    goals.push(...byStage[stage]);
  }

  return {
    stage,
    stageLabel: stageLabels[stage],
    domains,
    domainLabels: domains.map(key => domainLabels[key]),
    goals,
    goalLabels: goals.map(key => goalLabels[key]),
    explicitlyNoSales
  };
}

function buildReason(item, profile, matchedDomains) {
  const parts = [];
  if (item.category === "osp") {
    parts.push("программа ОСП МФТИ под стадию «" + profile.stageLabel + "»");
  } else {
    parts.push("подходит под стадию «" + profile.stageLabel + "»");
  }
  if (matchedDomains.length > 0) {
    parts.push("совпадает по теме: " + matchedDomains.slice(0, 2).map(key => domainLabels[key]).join(", "));
  }
  const text = parts.join("; ");
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

export function diagnoseGaps(facts = {}, profile = detectProfile(facts)) {
  const gaps = [];
  const val = key => String(facts[key] ?? "").trim();
  const problem = val("problem");
  const audience = val("audience");
  const stage = [val("stage"), val("results")].filter(Boolean).join("\n");
  const team = val("team");
  const ask = val("ask");

  if (!stage) {
    gaps.push({
      field: "stage",
      title: "Нет текущей стадии и метрик",
      detail: "Без подтверждённой стадии (прототип, пилоты, цифры) заявка в гранты и письма инвесторам почти всегда отсеиваются на первом просмотре."
    });
  } else if (profile.explicitlyNoSales) {
    gaps.push({
      field: "stage",
      title: "Есть пилоты, но нет подтверждённых оплат",
      detail: "На питче и в ФСИ первым вопросом спросят, почему клиенты ещё не платят и какую конкретную проверку конверсии вы делаете дальше."
    });
  } else if (!/\d/u.test(stage)) {
    gaps.push({
      field: "stage",
      title: "В стадии нет ни одной цифры",
      detail: "Добавьте измеримый факт: число интервью, пилотов, пользователей, регистраций или выручку за месяц."
    });
  }

  if (!audience) {
    gaps.push({
      field: "audience",
      title: "Не описано, кто именно платит",
      detail: "Уточните конкретный сегмент клиентов (роль, размер бизнеса или чек) — широкая формулировка выглядит как неподтверждённый спрос."
    });
  } else if (audience.length < 24) {
    gaps.push({
      field: "audience",
      title: "Слишком короткое описание аудитории",
      detail: "Поясните, кто принимает решение о покупке и за что именно готов платить клиент."
    });
  }

  if (!team) {
    gaps.push({
      field: "team",
      title: "Не указана команда",
      detail: "В грантах и акселераторах оценивают, способна ли команда довести продукт до результата. Укажите роли и релевантный опыт."
    });
  } else if (/разработ|програм|код|техн|инженер|продукт/iu.test(team) && !/продаж|маркетинг|привлечен|коммерц|бизнес|менеджер|bd/iu.test(team)) {
    gaps.push({
      field: "team",
      title: "В команде видна разработка, но не видно продаж",
      detail: "Эксперты часто спрашивают, кто будет приводить платящих клиентов. Если вы ищете маркетолога или продавца — вынесите это в «Запрос»."
    });
  }

  if (!ask) {
    gaps.push({
      field: "ask",
      title: "Не сформулирован конкретный запрос",
      detail: "Напишите, что именно нужно от собеседника: число пилотов, бюджет этапа, эксперт или партнёр. Без этого письму сложно ответить."
    });
  }

  if (!problem) {
    gaps.push({
      field: "problem",
      title: "Не заполнена проблема",
      detail: "Сформулируйте в 2–3 предложениях, какую задачу клиент решает сейчас дорого или долго и что меняет ваш продукт."
    });
  }

  return gaps.slice(0, 5);
}

// Пошаговый план проверки для текущей стадии проекта (от идеи до первых продаж).
// Если тема уже явно упомянута в фактах или презентации, шаг не дублируем.
export function buildNextSteps(facts = {}, profile = detectProfile(facts), rawText = "") {
  const haystack = [
    ...Object.values(facts).map(v => String(v ?? "")),
    String(rawText ?? "")
  ].join("\n");

  const hasUnitEcon = /юнит-?эконом|\bltv\b|\bcac\b|марж[аиуе]|себестоимост|эквайринг|окупаемост|средн\p{L}*\s+чек|подписк\p{L}*\s+\d/iu.test(haystack);
  const hasCompetitors = /конкурент|аналог|альтернатив|чем\s+лучше|отличи[ея]\s+от|замен\p{L}*\s+excel/iu.test(haystack);
  const hasMarket = /\btam\b|\bsam\b|\bsom\b|объ[её]м\s+рынк|анализ\s+рынк|размер\s+рынк|рынок\s+[\d≈]/iu.test(haystack);
  const hasInterviews = /интервью|кастдев|custdev|опрос|созвон|поговорил/iu.test(haystack);

  const byStage = {
    idea: [
      !hasInterviews && {
        title: "Провести 5–10 интервью с будущими клиентами",
        detail: "Узнайте, как люди решают эту задачу сейчас, сколько тратят времени или денег и готовы ли платить — до написания кода."
      },
      !hasCompetitors && {
        title: "Разобрать 3–5 прямых и косвенных конкурентов",
        detail: "Выпишите, чем клиенты пользуются сейчас (включая Excel, чаты и подрядчиков), сколько платят и чего им не хватает."
      },
      !hasMarket && {
        title: "Оценить свой первый узкий рынок (SAM / SOM)",
        detail: "Посчитайте не общие миллиарды, а сколько реальных клиентов в вашем стартовом сегменте и какой чек они готовы платить в год."
      },
      !hasUnitEcon && {
        title: "Прикинуть базовую юнит-экономику на 1 клиента",
        detail: "Цена продукта минус прямые расходы (налог, эквайринг, API/себестоимость) и примерная стоимость привлечения — сходится ли маржа."
      }
    ],
    mvp: [
      {
        title: "Провести 3–5 тестов прототипа на реальных задачах пользователей",
        detail: "Посмотрите, доходит ли человек до результата без подсказок. Первых тестеров можно найти через чат-нетворкинг ОСП МФТИ."
      },
      !hasUnitEcon && {
        title: "Посчитать юнит-экономику и проверить цену",
        detail: "Зафиксируйте цену подписки или контракта, прямые расходы на пользователя и гипотезу окупаемости (LTV / CAC)."
      },
      !hasCompetitors && {
        title: "Сформулировать отличие от текущих решений",
        detail: "В одном абзаце объясните, почему клиент перейдёт к вам с привычного инструмента и что мешает конкурентам это скопировать."
      },
      !hasMarket && {
        title: "Уточнить объём стартового сегмента",
        detail: "Для заявок в «Студенческий стартап» ФСИ и акселераторы нужен понятный расчёт: сколько клиентов и откуда возьмутся первые 20–100 продаж."
      }
    ],
    pilot: [
      {
        title: "Перевести 1–2 пилота в первую подтверждённую оплату",
        detail: "Зафиксируйте с пилотным клиентом цену, дату и критерий успеха, чтобы проверить реальную конверсию в деньги."
      },
      {
        title: "Найти второго независимого клиента",
        detail: "Повторная продажа без переписывания продукта под заказчика — главное доказательство масштабируемого стартапа."
      },
      !hasUnitEcon && {
        title: "Сверить юнит-экономику по фактическим расходам пилота",
        detail: "Посчитайте реальные затраты на подключение, данные/ИИ и время команды на одного клиента."
      },
      !hasMarket && {
        title: "Зафиксировать объём рынка и план на 12 месяцев",
        detail: "Пригодится для подачи на «Студенческий стартап» ФСИ и питч-сессий венчурных фондов."
      }
    ],
    sales: [
      {
        title: "Зафиксировать повторяемый канал привлечения и фактический CAC",
        detail: "Посчитайте, во сколько обходится привлечение одного платящего клиента и какой канал можно масштабировать."
      },
      !hasUnitEcon && {
        title: "Свести фактическую юнит-экономику и удержание",
        detail: "Инвесторам и корпоративным партнёрам важны маржинальность, отток и срок окупаемости клиента."
      },
      {
        title: "Подготовить запрос на корпоративный пилот или раунд",
        detail: "Соберите свежий PDF-лист с выручкой, динамикой и конкретным следующим шагом для партнёров и фондов."
      }
    ]
  };

  return (byStage[profile.stage] ?? byStage.idea).filter(Boolean).slice(0, 4);
}

// Требования, которые прямо видны в описании программы. Остальное честно отправляем проверять на официальную страницу.
const hints = [
  [/студент|аспирант/iu, "Участник учится: студент или аспирант", facts => (/студент|аспирант|бакалавр|магистр|учусь/iu.test(facts) ? "В ваших фактах учёба упомянута, проверьте, подходит ли вуз и форма." : "В ваших фактах об учёбе ничего нет.")],
  [/(\d+)[–-](\d+)\s+лет/iu, "Возраст", () => "Возраст в фактах не хранится, сверьте сами."],
  [/из\s+\d+-\d+\s+человек/iu, "Размер команды", () => "Сверьте с числом людей в вашей команде."],
  [/18\+/u, "Участие с 18 лет", () => "Возраст в фактах не хранится, сверьте сами."],
  [/компани/iu, "Может понадобиться юрлицо", facts => (/\bооо\b|\bип\b|юрлиц|самозанят/iu.test(facts) ? "Статус в ваших фактах есть, сверьте его с условиями." : "О статусе (самозанятый, ИП, ООО) в ваших фактах ничего нет.")],
  [/участник\p{L}*\s+проекта|резидент/iu, "Может понадобиться статус участника или резидента", () => "Уточните, выдаётся ли он до подачи."],
  [/москв|кластер «ломоносов»|физтех\.клуб|очн/iu, "Очное участие", () => "Город проекта в фактах не хранится: проверьте, сможете ли приехать."],
  [/петербург/iu, "Финал в Санкт-Петербурге", () => "Заложите дорогу."]
];
const factTitles = { name: "название", problem: "проблема", solution: "решение", audience: "для кого", stage: "стадия", results: "результаты", team: "команда", ask: "запрос", market: "рынок", business: "бизнес-модель" };

/** Статус набора с учётом правок сотрудника: его отметка и даты важнее записи в исходном списке. */
export function statusOf(item, now = Date.now()) {
  if (item.isClosed) return "closed";
  const today = new Date(now + 3 * 3600000).toISOString().slice(0, 10);
  if (item.openFrom && item.openFrom > today) return "soon";
  if (item.deadline) return item.deadline < today ? "closed" : "open";
  return item.status ?? null;
}

/**
 * Почему программа попала в подборку: только совпадения по словам каталога и фактам автора, без процентов.
 * needed: ключи фактов, которые понадобятся для заявки. Поля каталога requirements, documents, benefits (списки строк) показываем как есть, когда они появятся.
 */
export function explainOpportunity(item, facts, profile, needed = ["name", "problem", "solution", "stage", "team"]) {
  const text = Object.values(facts).join("\n");
  const about = item.title + ". " + item.summary;
  const hasStage = Boolean(profile.isStageKnown || String(facts.stage ?? "").trim() || String(facts.results ?? "").trim());
  const matched = [];
  const check = [];
  if (!hasStage) check.push("Стадия в фактах не указана, поэтому подбор приблизительный.");
  else if (item.stages.includes(profile.stage)) matched.push("Стадия: " + stageLabels[profile.stage]);
  else check.push("Программа для другой стадии: " + item.stages.map(key => stageLabels[key]).join(", ") + ".");
  const domains = item.domains.filter(key => key !== "all" && profile.domains.includes(key));
  if (domains.length) matched.push("Направление: " + domains.map(key => domainLabels[key]).join(", "));
  else if (item.domains.includes("all")) matched.push("Направление: берут любые проекты");
  else check.push("Направление программы: " + item.domains.map(key => domainLabels[key]).join(", ") + ". В ваших фактах совпадения не нашлось.");
  // Цель считаем совпавшей, только если автор сам её назвал в запросе.
  const goals = String(facts.ask ?? "").trim() ? item.goals.filter(key => profile.goals.includes(key)) : [];
  if (goals.length) matched.push("Ваша задача: " + goals.map(key => goalLabels[key].toLowerCase()).join(", "));
  else if (!String(facts.ask ?? "").trim()) check.push("Запрос не заполнен: неизвестно, что вам нужно сейчас.");
  if (/работающ\p{L}*\s+mvp|прототип/iu.test(about) && profile.stage === "idea") check.push("Нужен работающий прототип, а в фактах его нет.");
  const status = statusOf(item);
  if (status === "closed") check.push("Приём завершён. " + (item.schedule ? item.schedule + "." : "Следите за новым набором."));
  if (status === "unannounced") check.push("Набор пока не объявлен: можно готовить черновик.");
  if (item.legal && item.legal !== "Без юрлица") check.push("Кто может участвовать: " + item.legal + ".");
  if (item.cost && !/^бесплатно$/iu.test(item.cost)) check.push("Стоимость: " + item.cost + ".");
  if (Array.isArray(item.requirements)) check.push(...item.requirements);
  else {
    for (const [pattern, title, answer] of hints) if (pattern.test(about) && !(item.legal && title.includes("юрлицо"))) check.push(title + ". " + answer(text));
    check.push("Полные требования в каталоге не записаны. Сверьте их на официальной странице.");
  }
  const missing = needed.filter(key => !String(facts[key] ?? "").trim()).map(key => factTitles[key] ?? key);
  return {
    matched, check, missing,
    documents: Array.isArray(item.documents) ? item.documents : null,
    benefits: Array.isArray(item.benefits) ? item.benefits : [...(item.funding ? ["Поддержка: " + item.funding] : []), item.summary],
    next: missing.length ? "Допишите на «Сверке»: " + missing.join(", ") + "."
      : item.applyFormId ? "Откройте поля заявки, проверьте черновик и перенесите его в форму на сайте программы."
        : item.messageRecipient ? "Соберите пост, поправьте под себя и отправьте в чат."
          : "Откройте официальную страницу и проверьте срок и условия."
  };
}

export function recommendOpportunities(facts = {}, { rawText = "", now = Date.now(), known = {}, items: catalog = opportunities } = {}) {
  const hasFacts = Object.values(facts).some(value => String(value ?? "").trim());
  // known: стадия и темы, которые автор выбрал в профиле. Они важнее догадок по тексту.
  // isExternal: команда не из МФТИ. Программы ОСП ей не поднимаем выше других, внутренний трек диплома не предлагаем.
  const found = detectProfile(facts);
  const domains = [...new Set([...(known.domains ?? []), ...found.domains])];
  const stage = known.stage ?? found.stage;
  const profile = { ...found, stage, stageLabel: stageLabels[stage], domains, domainLabels: domains.map(key => domainLabels[key]), isStageKnown: Boolean(known.stage),
    ...(known.goals?.length ? { goals: known.goals, goalLabels: known.goals.map(key => goalLabels[key]) } : {}) };

  const active = catalog.filter(item => !item.expiresAt || now < Date.parse(item.expiresAt));
  const statusBoost = { open: 18, soon: 10, ongoing: 6, unannounced: 0, closed: -6 };
  const evaluated = active.map(item => {
    const specificDomains = item.domains.filter(domain => domain !== "all");
    const matchedDomains = specificDomains.filter(domain => profile.domains.includes(domain));
    const matchedGoals = item.goals.filter(goal => profile.goals.includes(goal));
    const allowsAll = item.domains.includes("all");
    const stageMatch = item.stages.includes(profile.stage);
    const domainMatch = allowsAll || matchedDomains.length > 0 || profile.domains.length === 0;
    const goalMatch = matchedGoals.length > 0;
    const fitsProject = hasFacts && stageMatch && domainMatch && ((item.category === "osp" && !known.isExternal) || goalMatch || matchedDomains.length > 0) && !(known.isExternal && item.id === "mipt-startup-as-diploma");
    const paidPenalty = /^Платно/iu.test(item.cost ?? "") ? -22 : 0;
    const score =
      (fitsProject ? 100 : 0) +
      (item.category === "osp" && !known.isExternal ? 30 : 0) +
      matchedGoals.length * 14 +
      matchedDomains.length * 12 +
      (statusBoost[statusOf(item, now)] ?? 0) +
      paidPenalty +
      (item.stages[0] === profile.stage ? 4 : 2) +
      (item.applyFormId || item.messageRecipient ? 4 : 0);
    const stageHint = item.stages.map(key => stageLabels[key]).join(", ");
    return {
      ...item,
      categoryLabel: categoryLabels[item.category],
      status: statusOf(item, now),
      statusLabel: statusLabels[statusOf(item, now)] ?? "",
      goalLabels: item.goals.map(key => goalLabels[key]),
      matchedDomains,
      matchedGoals,
      recommended: fitsProject,
      score,
      reason: fitsProject
        ? buildReason(item, profile, matchedDomains)
        : "Подходит для стадий: " + stageHint + "."
    };
  });

  // В «Под мой проект» собираем сбалансированную подборку по типам (до 4 ОСП, до 4 грантов, до 4 акселераторов, до 3 форумов и до 2 конкурсов — до 17 лучших); во «Все программы» — весь актуальный каталог.
  const ranked = [...evaluated].sort((a, b) => b.score - a.score);
  const eligible = ranked.filter(item => item.recommended);
  const pick = (cat, limit) => eligible.filter(item => item.category === cat).slice(0, limit);
  const topIds = new Set([
    ...pick("osp", 4),
    ...pick("grant", 4),
    ...pick("accelerator", 4),
    ...pick("forum", 3),
    ...pick("contest", 2)
  ].map(item => item.id));
  const allItems = ranked.map(item => ({
    ...item,
    recommended: hasFacts && topIds.has(item.id)
  }));
  const matchedItems = hasFacts ? allItems.filter(item => item.recommended) : allItems;

  return {
    hasFacts,
    profile,
    items: matchedItems,
    allItems,
    gaps: hasFacts ? diagnoseGaps(facts, profile) : [],
    nextSteps: hasFacts ? buildNextSteps(facts, profile, rawText) : []
  };
}
