// Подбор программ ОСП МФТИ, грантов, акселераторов, форумов и олимпиад по 6 проверенным фактам.
// Каталог программ: сотрудник ОСП обновляет его в одном файле без сервера и ИИ.
// Дедлайны не выдумываем: у каждой программы указана официальная страница для проверки открытого набора.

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
  all: "Все",
  osp: "ОСП МФТИ",
  grant: "Гранты",
  accelerator: "Акселераторы",
  forum: "Форумы и питчи",
  contest: "Конкурсы"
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
    id: "phystech-idea",
    title: "Физтех.Идея и Физтех.Идея+",
    organizer: "ОСП МФТИ",
    category: "osp",
    goals: ["team", "tests", "clients", "contacts"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["all", "ai", "games", "b2b", "ecom", "hardware", "student"],
    summary: "Акселератор на 2–3 месяца: сбор команды, трекеры, проверка спроса, MVP, эксперты и выход на демо-день. Бесплатно.",
    url: "https://inc.mipt.ru/",
    applyFormId: "phystech-idea"
  },
  {
    id: "mipt-network-chat",
    title: "Чат-нетворкинг программ ОСП МФТИ (1 000+ человек)",
    organizer: "ОСП МФТИ",
    category: "osp",
    goals: ["team", "tests", "clients", "contacts"],
    stages: ["idea", "mvp", "pilot", "sales"],
    domains: ["all"],
    summary: "Живое комьюнити участников и выпускников: найти сооснователя или маркетолога в команду, первых тестеров, фидбэк и контакты.",
    url: "https://t.me/phystech_accelerators",
    messageRecipient: "community"
  },
  {
    id: "mipt-pizza-pitch",
    title: "Пицца-питчи МФТИ",
    organizer: "ОСП МФТИ",
    category: "osp",
    goals: ["tests", "contacts"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["all"],
    summary: "Очный разбор проектов: 3 минуты на выступление и 5 минут жёстких вопросов от предпринимателей и экспертов.",
    url: "https://t.me/phystech_accelerators"
  },
  {
    id: "mipt-grant-prep",
    title: "Подготовка к грантам в ОСП МФТИ",
    organizer: "ОСП МФТИ",
    category: "osp",
    goals: ["money"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["all", "student", "ai", "hardware", "b2b"],
    summary: "Разбор заявки с экспертами Офиса перед подачей на «Студенческий стартап» и другие конкурсы.",
    url: "https://inc.mipt.ru/",
    applyFormId: "student-startup"
  },
  {
    id: "mipt-partner-tracks",
    title: "Кейс-чемпионаты, хакатоны и партнёрские треки ОСП",
    organizer: "ОСП МФТИ и партнёры",
    category: "osp",
    goals: ["money", "team", "clients", "contacts"],
    stages: ["idea", "mvp", "pilot", "sales"],
    domains: ["all", "ai", "b2b", "ecom", "hardware", "games"],
    summary: "Призовые кейс-чемпионаты, облачные гранты (Yandex Cloud и др.) и выход на корпоративных заказчиков без своего бюджета.",
    url: "https://vk.com/acceleration_mipt"
  },
  {
    id: "fsi-student-startup",
    title: "Студенческий стартап (грант 1 млн ₽)",
    organizer: "Фонд содействия инновациям",
    category: "grant",
    goals: ["money"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["all", "student", "ai", "b2b", "ecom", "hardware", "edtech", "medtech"],
    summary: "Грант 1 млн ₽ на 12 месяцев для студентов и аспирантов на разработку и запуск технологического стартапа.",
    url: "https://fasie.ru/studstartup/",
    applyFormId: "student-startup"
  },
  {
    id: "fsi-umnik",
    title: "Программа «УМНИК» (грант 500 тыс. ₽)",
    organizer: "Фонд содействия инновациям",
    category: "grant",
    goals: ["money"],
    stages: ["idea", "mvp"],
    domains: ["hardware", "ai", "medtech"],
    summary: "Грант на научно-исследовательскую разработку для молодых исследователей 18–35 лет по 6 научно-техническим трекам.",
    url: "https://fasie.ru/programs/programma-umnik/"
  },
  {
    id: "fsi-start-1",
    title: "Программа «Старт-1»",
    organizer: "Фонд содействия инновациям",
    category: "grant",
    goals: ["money"],
    stages: ["mvp", "pilot", "sales"],
    domains: ["hardware", "ai", "b2b", "medtech"],
    summary: "Грантовое финансирование НИОКР для команд с прототипом, готовых выходить на коммерциализацию и продажи.",
    url: "https://fasie.ru/programs/programma-start/"
  },
  {
    id: "rosmolodezh-grants",
    title: "Росмолодёжь.Гранты",
    organizer: "Росмолодёжь",
    category: "grant",
    goals: ["money", "tests"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["edtech", "student", "games"],
    summary: "Гранты для молодёжных, образовательных и технологических инициатив на проведение пилотов и мероприятий.",
    url: "https://myrosmol.ru/"
  },
  {
    id: "mik-academy",
    title: "Академия инноваторов",
    organizer: "Московский инновационный кластер",
    category: "accelerator",
    goals: ["team", "tests", "clients", "contacts"],
    stages: ["idea", "mvp", "pilot"],
    domains: ["all", "b2b", "ecom", "ai", "edtech", "medtech"],
    summary: "Бесплатная акселерационная программа в Москве: доработка продукта, пилоты, поиск первых клиентов и инвесторов.",
    url: "https://i.moscow/academy"
  },
  {
    id: "skolkovo-fast-track",
    title: "Fast Track и статус резидента Сколково",
    organizer: "Фонд «Сколково»",
    category: "accelerator",
    goals: ["clients", "contacts", "money"],
    stages: ["mvp", "pilot", "sales"],
    domains: ["ai", "hardware", "b2b", "medtech"],
    summary: "Экспертиза технологического проекта, налоговые льготы резидента и доступ к корпоративным заказчикам.",
    url: "https://sk.ru/"
  },
  {
    id: "moscow-vc-pitches",
    title: "Питч-сессии Московского венчурного фонда",
    organizer: "Московский венчурный фонд",
    category: "forum",
    goals: ["contacts", "money"],
    stages: ["pilot", "sales"],
    domains: ["all", "b2b", "ecom", "ai", "hardware"],
    summary: "Очные питч-сессии в кластере «Ломоносов» перед частными инвесторами, фондами и технологическими партнёрами.",
    url: "https://t.me/MoscowVC"
  },
  {
    id: "strong-ideas-forum",
    title: "Форум «Сильные идеи для нового времени»",
    organizer: "АСИ и Росконгресс",
    category: "forum",
    goals: ["contacts", "clients"],
    stages: ["mvp", "pilot", "sales"],
    domains: ["all", "hardware", "ai", "b2b", "edtech", "medtech"],
    summary: "Федеральный отбор технологических и предпринимательских проектов с экспертной оценкой и поддержкой партнёров.",
    url: "https://ideas.roscongress.org/"
  },
  {
    id: "ya-v-dele",
    title: "Программа и конкурс «Я в деле»",
    organizer: "Я в деле",
    category: "contest",
    goals: ["money", "team", "tests", "contacts"],
    stages: ["idea", "mvp"],
    domains: ["all", "student", "ecom", "b2b", "edtech"],
    summary: "Студенческий предпринимательский конкурс с наставниками, защитами проектов, опытом и выходом на финал.",
    url: "https://явделе.рф/"
  },
  {
    id: "askona",
    title: "Встреча с Владимиром Седовым",
    organizer: "Бизнес-клуб РАНХиГС",
    category: "forum",
    goals: ["contacts"],
    stages: ["idea","mvp","pilot","sales"],
    domains: ["all"],
    summary: "Москва, РАНХиГС. Вопросы основателю Askona Life Group. Проверьте допуск перед поездкой.",
    url: "https://business-club-pa.timepad.ru/event/4356408/",
    dates: "25 декабря 2026, 16:00 МСК",
    expiresAt: "2026-12-25T16:00:00+03:00"
  },
  {
    id: "mvf-comm",
    title: "Питч-сессия «Коммуникационные технологии»",
    organizer: "Московский венчурный фонд",
    category: "forum",
    goals: ["contacts","clients"],
    stages: ["mvp","pilot","sales"],
    domains: ["all"],
    summary: "Москва, кластер «Ломоносов». Для гостей, которые хотят увидеть разбор проектов и познакомиться с основателями.",
    url: "https://t.me/MoscowVC/1108",
    dates: "25 декабря 2026, 18:00 МСК",
    expiresAt: "2026-12-25T18:00:00+03:00"
  },
  {
    id: "ogonek",
    title: "Фиолетовый огонёк",
    organizer: "Лига Созидателей",
    category: "forum",
    goals: ["team","contacts"],
    stages: ["idea","mvp","pilot","sales"],
    domains: ["all"],
    summary: "Москва. Разборы бизнеса и знакомство с предпринимателями. 18+, регистрация и отбор.",
    url: "https://ligasozidateli.ru/ogonek",
    dates: "26 декабря 2026",
    expiresAt: "2026-12-26T13:00:00+03:00"
  },
  {
    id: "mipt-final",
    title: "Финал «Физтех.Решение» для зрителей",
    organizer: "ОСП МФТИ",
    category: "osp",
    goals: ["contacts"],
    stages: ["idea","mvp","pilot","sales"],
    domains: ["all"],
    summary: "Физтех.Клуб. Посмотрите защиты и вопросы жюри. Регистрация зрителей в анонсе.",
    url: "https://t.me/phystech_accelerators/1994",
    dates: "29 декабря 2026, 17:30 МСК",
    expiresAt: "2026-12-29T17:30:00+03:00"
  },
  {
    id: "elka",
    title: "Ёлка предпринимательских идей",
    organizer: "ДПИР Москвы",
    category: "contest",
    goals: ["tests"],
    stages: ["idea"],
    domains: ["all"],
    summary: "Оставьте идею, которой готовы поделиться публично, или выберите чужую для проверки.",
    url: "https://t.me/MoscowVC/1121",
    dates: "Подведение итогов 8 января 2027",
    expiresAt: "2027-01-08T00:00:00+03:00"
  },
  {
    id: "hse-acc",
    title: "«Выше идеи» · онлайн-акселератор",
    organizer: "НИУ ВШЭ",
    category: "accelerator",
    goals: ["team","tests"],
    stages: ["idea","mvp"],
    domains: ["student"],
    summary: "Командам из 1-4 человек помогут проверить спрос и подготовить прототип. Уточните требования к участникам.",
    url: "https://fest.hse.ru/accelerator",
    dates: "До 11 января 2027 включительно",
    expiresAt: "2027-01-12T00:00:00+03:00"
  },
  {
    id: "hse-fest",
    title: "«Выше идеи» · конкурс стартапов",
    organizer: "НИУ ВШЭ",
    category: "contest",
    goals: ["contacts","tests"],
    stages: ["mvp","pilot","sales"],
    domains: ["student"],
    summary: "Подготовьте работающий MVP, описание технологии и доказательства спроса. Финал в Санкт-Петербурге.",
    url: "https://fest.hse.ru/",
    dates: "До 28 февраля 2027",
    expiresAt: "2027-03-01T00:00:00+03:00"
  },
  {
    id: "sprint",
    title: "Спринт 2.0",
    organizer: "ФРИИ и Минцифры",
    category: "accelerator",
    goals: ["clients","tests"],
    stages: ["mvp","pilot","sales"],
    domains: ["b2b","ai","edtech"],
    summary: "Для российских ИТ-компаний. Проверка спроса и работа над продажами с трекером. Проверьте сроки ближайшего отбора.",
    url: "https://sprint.iidf.ru/"
  },
  {
    id: "ya-cloud",
    title: "Yandex Cloud Boost",
    organizer: "Яндекс",
    category: "grant",
    goals: ["money"],
    stages: ["idea","mvp","pilot"],
    domains: ["ai","games","edtech","b2b"],
    summary: "Поддержка ИТ-команд облачными ресурсами для запуска и развития продукта. Условия зависят от стадии проекта.",
    url: "https://yandex.cloud/ru/cloud-boost"
  },
  {
    id: "ya-ai",
    title: "Yandex AI Studio Boost",
    organizer: "Яндекс",
    category: "grant",
    goals: ["money","tests"],
    stages: ["mvp","pilot","sales"],
    domains: ["ai"],
    summary: "Для команд, которые внедряют ИИ в продукт. Грант на использование AI Studio и консультации архитекторов. Проверьте условия набора.",
    url: "https://yandex.cloud/ru/blog/yandex-ai-studio-boost"
  },
  {
    id: "evolution",
    title: "Стартовый грант «Тест Evolution»",
    organizer: "Cloud.ru",
    category: "grant",
    goals: ["money","tests"],
    stages: ["idea","mvp"],
    domains: ["ai","b2b","games"],
    summary: "Бонусы новым пользователям для тестов облачной инфраструктуры. Уточните условия привязки карты и доступные сервисы.",
    url: "https://cloud.ru/docs/billing/ug/topics/concepts__start_grant"
  },
  {
    id: "sk-micro",
    title: "Микрогранты для участников «Сколково»",
    organizer: "Фонд «Сколково»",
    category: "grant",
    goals: ["money"],
    stages: ["mvp","pilot","sales"],
    domains: ["all"],
    summary: "Для участников проекта «Сколково». Проверьте, какие расходы на исследования и коммерциализацию можно возместить или авансировать.",
    url: "https://services.sk.ru/service/1"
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
  if (Array.isArray(item.requirements)) check.push(...item.requirements);
  else {
    for (const [pattern, title, answer] of hints) if (pattern.test(about)) check.push(title + ". " + answer(text));
    check.push("Полные требования в каталоге не записаны. Сверьте их на официальной странице.");
  }
  const missing = needed.filter(key => !String(facts[key] ?? "").trim()).map(key => factTitles[key] ?? key);
  return {
    matched, check, missing,
    documents: Array.isArray(item.documents) ? item.documents : null,
    benefits: Array.isArray(item.benefits) ? item.benefits : [item.summary],
    next: missing.length ? "Допишите на «Сверке»: " + missing.join(", ") + "."
      : item.applyFormId ? "Откройте поля заявки, проверьте черновик и перенесите его в форму на сайте программы."
        : item.messageRecipient ? "Соберите пост, поправьте под себя и отправьте в чат."
          : "Откройте официальную страницу и проверьте срок и условия."
  };
}

export function recommendOpportunities(facts = {}, { rawText = "", now = Date.now(), known = {}, items: catalog = opportunities } = {}) {
  const hasFacts = Object.values(facts).some(value => String(value ?? "").trim());
  // known: стадия и темы, которые автор выбрал в профиле. Они важнее догадок по тексту.
  const found = detectProfile(facts);
  const domains = [...new Set([...(known.domains ?? []), ...found.domains])];
  const stage = known.stage ?? found.stage;
  const profile = { ...found, stage, stageLabel: stageLabels[stage], domains, domainLabels: domains.map(key => domainLabels[key]), isStageKnown: Boolean(known.stage),
    ...(known.goals?.length ? { goals: known.goals, goalLabels: known.goals.map(key => goalLabels[key]) } : {}) };

  const active = catalog.filter(item => !item.expiresAt || now < Date.parse(item.expiresAt));
  const evaluated = active.map(item => {
    const specificDomains = item.domains.filter(domain => domain !== "all");
    const matchedDomains = specificDomains.filter(domain => profile.domains.includes(domain));
    const matchedGoals = item.goals.filter(goal => profile.goals.includes(goal));
    const allowsAll = item.domains.includes("all");
    const stageMatch = item.stages.includes(profile.stage);
    const domainMatch = allowsAll || matchedDomains.length > 0 || profile.domains.length === 0;
    const goalMatch = matchedGoals.length > 0;
    const fitsProject = hasFacts && stageMatch && domainMatch && (item.category === "osp" || goalMatch || matchedDomains.length > 0);
    const score =
      (fitsProject ? 100 : 0) +
      (item.category === "osp" ? 30 : 0) +
      matchedGoals.length * 14 +
      matchedDomains.length * 12 +
      (item.stages[0] === profile.stage ? 4 : 2) +
      (item.applyFormId || item.messageRecipient ? 3 : 0);
    const stageHint = item.stages.map(key => stageLabels[key]).join(", ");
    return {
      ...item,
      categoryLabel: categoryLabels[item.category],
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

  // В «Под мой проект» оставляем до 3 лучших программ ОСП и до 4 лучших внешних (итого до 7); во «Все программы» — все актуальные.
  const ranked = [...evaluated].sort((a, b) => b.score - a.score);
  const eligible = ranked.filter(item => item.recommended);
  const topOsp = eligible.filter(item => item.category === "osp").slice(0, 3);
  const topExt = eligible.filter(item => item.category !== "osp").slice(0, 4);
  const topIds = new Set([...topOsp, ...topExt].map(item => item.id));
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
