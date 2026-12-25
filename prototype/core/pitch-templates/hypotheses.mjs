// «Гипотезы и юнит-экономика»: структура, раскладка и цвета питча команды-участника, 9 слайдов.
// Логотипов, фото и картинок оригинала здесь нет, фон нарисован фигурами.
const LIME = "BFFF00";
const VIOLET = "8E5BBE";
const INK = "111111";
const TITLE = { font: "Arial", color: VIOLET, bold: true, size: 38 };
const BODY = { font: "Arial", color: INK, accent: "7B45AD" };
const BOLD = { font: "Arial", color: INK, bold: true };
const SIZES = [16, 14, 12];

const sections = [["goals", "ЦЕЛИ"], ["hypotheses", "ГИПОТЕЗЫ"], ["details", "РАСКРЫТИЕ"], ["cjm", "CJM"], ["finance", "UNIT"], ["solution", "ИТОГ"], ["team", "КОМАНДА"], ["sources", "ИСТОЧНИКИ"]];

// Верхняя полоса с разделами, текущий раздел чёрный.
const bar = current => [
  { type: "rect", box: [0, 0, 960, 38], fill: LIME },
  ...sections.map(([id, text], index) => ({ text, box: [28 + index * 113, 6, 112, 26], style: { font: "Arial", color: id === current ? INK : "4D5C1A", bold: id === current, size: 12 }, anchor: "ctr" }))
];

// Цветок из четырёх лепестков вместо хромовых картинок оригинала.
const flower = (x, y, size) => [45, 135, 225, 315].map(angle => {
  const [w, h] = [size * 0.62, size * 0.3];
  const shift = size * 0.29;
  const [cx, cy] = [x + shift * Math.cos(angle * Math.PI / 180), y + shift * Math.sin(angle * Math.PI / 180)];
  return { type: "ellipse", box: [cx - w / 2, cy - h / 2, w, h].map(Math.round), fill: "E3E5EA", line: "8C919C", rotate: angle };
});
const divider = { type: "rect", box: [424, 124, 1, 370], fill: "E9B8A0" };

const head = text => ({ text, box: [36, 58, 700, 54], style: TITLE, anchor: "ctr" });
const rows = [
  ["steps", "Этапы", "Шаги клиента от первой встречи с продуктом до оплаты и повтора."],
  ["actions", "Действия", "Что клиент делает на каждом шаге."],
  ["touchpoints", "Точки контакта", "Где он встречается с продуктом: сайт, чат, приложение, встреча."],
  ["emotions", "Эмоции", "Что чувствует и где раздражается. Берите из интервью."],
  ["questions", "Вопросы", "О чём спрашивает перед решением."],
  ["barriers", "Барьеры", "Что мешает перейти к следующему шагу."]
];

const cards = (accent, ...items) => ({ cards: { accent, items: items.map(([label, value, text, labelHint]) => ({ label, value, text, labelHint })) } });

export const hypotheses = {
  id: "hypotheses",
  title: "Гипотезы и юнит-экономика",
  about: "Короткая защита: какие гипотезы проверяли, что показали цифры и к чему пришли.",
  fileName: "Гипотезы",
  images: {},
  chartStyle: { colors: ["8A52BC", "4C8F0A", "1F6FB8"], tint: "D9C8EA", ink: INK, muted: "5B616E", grid: "DADCE2", font: "Arial" },
  cards: { font: "Arial", fill: "F3EEF8", dark: INK, ink: INK, muted: "5B616E", accent: "7B45AD", onDark: "FFFFFF", mutedOnDark: "C9CCD3", accentOnDark: LIME },
  blank: {
    id: "blank",
    title: "Новый слайд",
    fill: "FFFFFF",
    decor: bar("blank"),
    heading: head("Новый слайд"),
    area: [36, 126, 888, 366],
    side: 290,
    fields: [{ key: "blank", label: "Текст слайда", hint: "Одна мысль и доказательство к ней.", box: [36, 126, 888, 366], style: BODY, sizes: [18, ...SIZES], gap: 0.6 }]
  },
  slides: [
    {
      id: "cover",
      title: "Титул",
      fill: "FFFFFF",
      decor: [...bar("cover"), ...flower(790, 300, 380)],
      labels: [{ before: "name", text: "ПРОЕКТ", box: [36, 66, 300, 30], style: { ...BOLD, size: 16 }, anchor: "ctr" }],
      fields: [
        { key: "name", label: "Название проекта", hint: "Как проект называется сейчас.", heading: true, box: [36, 98, 540, 130], style: TITLE, sizes: [54, 48, 40, 36, 32, 28, 24, 20], anchor: "t" },
        { key: "authors", label: "Участники", hint: "Имена участников, каждое с новой строки.", box: [36, 250, 500, 240], style: BOLD, sizes: [18, 16, 14, 12], gap: 0.7 }
      ]
    },
    {
      id: "goals",
      title: "Цели и следующие шаги",
      fill: "FFFFFF",
      decor: [...bar("goals"), divider],
      heading: { ...head("Цели"), box: [36, 58, 370, 54] },
      labels: [{ before: "roadmap", text: "Следующие шаги", box: [440, 58, 420, 54], style: TITLE, anchor: "ctr" }],
      fields: [
        { key: "goals", label: "Цели", hint: "Чего хотите добиться этим проектом, 2–4 пункта с измеримым итогом.", box: [36, 126, 370, 370], style: BODY, sizes: SIZES, gap: 0.6 },
        { key: "roadmap", label: "Следующие шаги", hint: "Что сделать, чтобы дойти до целей, и что нужно от других.", box: [440, 126, 420, 370], style: BODY, sizes: SIZES, gap: 0.6 }
      ]
    },
    {
      id: "hypotheses",
      title: "Гипотезы",
      fill: "FFFFFF",
      decor: [...bar("hypotheses"), ...flower(850, 290, 250)],
      heading: head("Гипотезы"),
      fields: [{ key: "hypotheses", label: "Гипотезы", hint: "Какие предположения проверяли и как поймёте, что они верны.", box: [36, 126, 660, 370], style: BODY, sizes: [18, ...SIZES], gap: 0.6 }],
      area: [36, 126, 700, 366],
      side: 250,
      start: cards(-1, ["ГИПОТЕЗА 1", "Что проверяли", "Что показал тест"], ["ГИПОТЕЗА 2", "Что проверяли", "Что показал тест"], ["ГИПОТЕЗА 3", "Что проверяли", "Что показал тест"])
    },
    {
      id: "details",
      title: "Раскрытие гипотезы",
      fill: "FFFFFF",
      decor: [...bar("details"), divider],
      heading: head("Главная гипотеза"),
      labels: [{ before: "mechanics", text: "В чём её суть", box: [440, 126, 460, 30], style: { ...BOLD, size: 16 }, anchor: "ctr" }],
      fields: [
        { key: "hypothesis", label: "Главная гипотеза", hint: "Одна гипотеза, на которой держится проект.", box: [36, 126, 370, 370], style: BODY, sizes: SIZES, gap: 0.6 },
        { key: "mechanics", label: "В чём её суть", hint: "Почему это сработает: логика, проверка, результат теста.", box: [440, 160, 460, 336], style: BODY, sizes: SIZES, gap: 0.6 }
      ]
    },
    {
      id: "cjm",
      title: "Путь клиента, CJM",
      fill: "FFFFFF",
      decor: [...bar("cjm"), ...rows.map((_, index) => ({ type: "rect", box: [36, 122 + index * 65, 170, 60], fill: index ? "F0F1F4" : LIME }))],
      heading: head("Путь клиента"),
      labels: rows.map(([key, text], index) => ({ before: key, text, box: [40, 122 + index * 65, 162, 60], style: { ...BOLD, size: 14 }, anchor: "ctr" })),
      fields: rows.map(([key, label, hint], index) => ({ key, label, hint, box: [214, 122 + index * 65, 700, 60], style: BODY, sizes: [14, 12, 11], anchor: "ctr", gap: 0 }))
    },
    {
      id: "finance",
      title: "Юнит-экономика",
      fill: "FFFFFF",
      decor: bar("finance"),
      heading: head("UNIT-экономика"),
      fields: [
        { key: "finance", label: "Показатели", hint: "Выручка, расходы, прибыль, CAC и LTV.", box: [36, 126, 400, 370], style: BODY, sizes: SIZES, gap: 0.6 },
        { key: "unit", label: "Вывод из цифр", hint: "Сходится ли экономика и что на неё сильнее всего влияет.", box: [460, 126, 440, 370], style: BODY, sizes: SIZES, gap: 0.6 }
      ],
      area: [36, 126, 888, 366],
      side: 290,
      startWithText: true,
      start: cards(3, ["ВЫРУЧКА", "Сумма в месяц", "Из чего складывается"], ["РАСХОДЫ", "Сумма в месяц", "Главные статьи"], ["CAC И LTV", "Привлечение и доход", "Факт или гипотеза"], ["ОСТАЁТСЯ", "Прибыль", "При каком условии"])
    },
    {
      id: "solution",
      title: "Итоговое решение",
      fill: "FFFFFF",
      decor: [...bar("solution"), ...flower(840, 300, 260)],
      heading: head("Итоговое решение"),
      fields: [{ key: "solution", label: "Итоговое решение", hint: "К какому решению пришли и в чём выигрыш для клиента.", box: [36, 126, 640, 370], style: BODY, sizes: [18, ...SIZES], gap: 0.6 }],
      area: [36, 126, 680, 366],
      side: 250,
      start: cards(-1, ["ШАГ 1", "Что делает клиент", "Что он получает на этом шаге"], ["ШАГ 2", "Что делаете вы", "Как это работает"], ["ШАГ 3", "Итог", "Выигрыш в деньгах или времени"])
    },
    {
      id: "team",
      title: "Команда",
      fill: "FFFFFF",
      decor: [...bar("team"), ...flower(880, 460, 170)],
      heading: head("Команда"),
      area: [36, 126, 760, 366],
      side: 250,
      start: cards(-1, ["", "Имя", "Опыт и за что отвечает", "Роль"], ["", "Имя", "Опыт и за что отвечает", "Роль"], ["КОГО ИЩЕМ", "Роль", "Какие задачи закроет"]),
      startWithText: true,
      noChart: true,
      fields: [{ key: "team", label: "Команда и роли", hint: "Кто в команде, роль и опыт каждого. Фото добавьте в PowerPoint.", box: [36, 126, 720, 370], style: BODY, sizes: [18, ...SIZES], gap: 0.6 }]
    },
    {
      id: "sources",
      title: "Источники",
      fill: "FFFFFF",
      decor: [...bar("sources"), ...flower(880, 460, 170)],
      heading: head("Источники"),
      fields: [{ key: "sources", label: "Источники", hint: "Откуда взяты цифры: исследования, отчёты, свои интервью.", box: [36, 126, 720, 370], style: BODY, sizes: [18, ...SIZES], gap: 0.6 }]
    }
  ]
};
