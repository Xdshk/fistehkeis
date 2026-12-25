// Результат шага 3. Факты вставляются дословно, от нас только подписи и связки.
// facts: ответы по ключам из forms.mjs, пустое поле означает «неизвестно».

// Эти подписи сервис узнаёт сам, поэтому сохранённый лист читается при следующем обновлении.
// extra: в лист на одну страницу не выводим, но в тексте листа ответ остаётся.
const sections = [
  ["about", "Краткое описание", "extra"],
  ["problem", "Проблема"],
  ["solution", "Решение"],
  ["audience", "Для кого"],
  ["stage", "Стадия"],
  ["results", "Подтверждённые результаты"],
  ["product", "Продукт", "extra"],
  ["technology", "Технология", "extra"],
  ["market", "Рынок", "extra"],
  ["competitors", "Конкуренты", "extra"],
  ["advantages", "Преимущества перед конкурентами", "extra"],
  ["business", "Бизнес-модель"],
  ["channels", "Каналы привлечения", "extra"],
  ["finance", "Финансовые показатели", "extra"],
  ["roadmap", "Дорожная карта", "extra"],
  ["team", "Команда"],
  ["ask", "Запрос и следующий шаг"],
  ["contacts", "Контакты"]
];

const value = (facts, key) => (facts[key] ?? "").trim();
const oneLine = text => text.trim().replace(/([.;,!?:])?\s*\n\s*/gu, (_, sign) => (sign ?? ";") + " ").replace(/\s+/gu, " ");

// Несколько ответов в одном поле: если их больше одного, каждый со своей подписью.
function joined(facts, parts) {
  const filled = parts.map(([key, title]) => [title, value(facts, key)]).filter(([, text]) => text);
  if (filled.length < 2) return filled[0]?.[1] ?? "";
  return filled.map(([title, text]) => (title ? title + ":" + (text.includes("\n") ? "\n" : " ") : "") + text).join("\n");
}

export function buildSheet(facts, { full = false } = {}) {
  return {
    name: value(facts, "name"),
    sections: sections.filter(([, , extra]) => full || !extra)
      .map(([key, title]) => ({ key, title, value: value(facts, key) }))
      .filter(section => section.value)
  };
}

// Короткое описание под названием. Длинный текст не режем посреди фразы:
// берём первую фразу целиком, а полный ответ остаётся среди фактов.
const INTRO_LIMIT = 160;

export function sheetIntro(facts) {
  const about = value(facts, "about");
  if (about && about.length <= INTRO_LIMIT) return { intro: about, complete: false };
  const problem = value(facts, "problem");
  if (problem.length <= INTRO_LIMIT) return { intro: problem, complete: true };
  const first = problem.split("\n")[0].match(/^.+?[.!?](?=\s|$)|^.+$/u)?.[0].trim() ?? "";
  return { intro: first.length <= INTRO_LIMIT ? first : "", complete: false };
}

export function sheetText(facts, checkedOn) {
  const { name, sections: filled } = buildSheet(facts, { full: true });
  return [
    name && "Название проекта: " + oneLine(name),
    ...filled.map(section => section.title + "\n" + section.value),
    "Факты проверены автором " + checkedOn
  ].filter(Boolean).join("\n\n");
}

// Клиенту важны задача и результат, инвестору ещё рынок и команда, чату — суть и запрос на тесты или поиск в команду.
const proof = ["stage", "results"];
const messageOrder = {
  client: [["problem", ""], ["solution", "Как решаем"], [proof, "Что уже есть"], ["ask", "Следующий шаг"]],
  investor: [["problem", ""], ["solution", "Как решаем"], ["audience", "Для кого"], [proof, "Что уже есть"], ["business", "Бизнес-модель"], ["team", "Команда"], ["ask", "Запрос"]],
  community: [["problem", "Какую проблему решаем"], ["solution", "Что делаем"], ["audience", "Для кого"], [proof, "Что уже готово"], ["ask", "Кого ищу на тест / в команду"]],
  teammate: [["problem", "Какую проблему решаем"], ["solution", "Что делаем"], [proof, "Что уже сделано"], ["team", "Кто уже в команде"], ["ask", "Кого ищу в команду"]]
};

export function buildMessage(facts, recipient, checkedOn) {
  const order = messageOrder[recipient];
  if (!order) throw new RangeError("Неизвестный получатель: " + recipient);
  const parts = order.flatMap(([key, title]) => {
    const text = joined(facts, [key].flat().map(name => [name, ""]));
    if (!text) return [];
    if (!title) return [text];
    return [title + ":" + (text.includes("\n") ? "\n" : " ") + text];
  });
  const name = oneLine(value(facts, "name"));
  if (!name && !parts.length) return "";
  const opening = recipient === "community"
    ? "Всем привет!" + (name ? " Делаю проект " + name + "." : "")
    : recipient === "teammate"
      ? "Всем привет! Ищу людей в команду" + (name ? " проекта " + name + "." : ".")
      : "Здравствуйте!" + (name ? " Пишу о проекте " + name + "." : "");
  return [opening, ...parts, "Данные на " + checkedOn + "."].join("\n\n");
}

// Из каких ответов складывается поле заявки. Подписи появляются, только если ответов несколько.
const sources = {
  problem: [["problem", "Проблема"], ["solution", "Решение"]],
  stage: [["stage", ""], ["results", "Результаты"]],
  goal: [["ask", ""]],
  annotation: [["about", ""], ["problem", "Проблема"], ["solution", "Решение"]],
  market: [["audience", "Клиенты"], ["market", "Рынок"], ["competitors", "Конкуренты"], ["advantages", "Преимущества"]],
  commercialization: [["business", "Бизнес-модель"], ["channels", "Каналы привлечения"], ["finance", "Финансовые показатели"], ["economy", "Прогноз за месяц"]]
};

function partsOf(key, from) {
  const own = sources[key] ?? sources[from] ?? [[from ?? key, ""]];
  // Поле «Коммерциализация и рынок» опирается на ответ «Для кого»: он идёт первым.
  return from === "audience" && !own.some(([name]) => name === from) ? [...sources.market, ...own] : own;
}

/** economy: строки расчёта, если автор добавил его кнопкой. from: из какого ответа брать поле, если его ключ свой у программы. */
export function buildApplication(form, facts, { economy = null } = {}) {
  const all = { ...facts, economy: (economy ?? []).join("\n") };
  const fields = form.fields.map(({ key, label, from, maxChars, required, note }) => ({
    key,
    label,
    value: joined(all, partsOf(key, from)),
    ...(maxChars ? { maxChars } : {}),
    ...(required ? { required } : {}),
    ...(note ? { note } : {})
  }));
  const text = fields.map(({ label, value: answer }) => label + (answer ? ": " + answer : ":")).join("\n");
  return { fields, text };
}

// Одна строка для Офиса. Без стадии обновлять нечего.
export function buildOfficeRow(facts, date) {
  const stage = oneLine(value(facts, "stage") || value(facts, "results"));
  if (!stage) return null;
  const cells = [oneLine(value(facts, "name")), stage, oneLine(value(facts, "ask")), date];
  // Табуляция раскладывает строку по ячейкам Excel. Знак в начале не должен стать формулой.
  const text = cells.map(cell => (/^[=+\-@]/u.test(cell) ? "'" + cell : cell)).join("\t");
  return { name: cells[0], stage, ask: cells[2], date, text };
}

// Страница, с которой удобнее искать ответ руками. Это подсказка места, ответ она не заполняет.
const signals = {
  about: /помога|сервис|платформ|приложени|проект/giu,
  problem: /проблем|боль|теря|сложно|вручную|уходит|трат[ия]т|наугад/giu,
  solution: /решени|помога|вместо|автоматич|сервис|быстрее/giu,
  audience: /кому|для кого|клиент|аудитори|сегмент|покупател|селлер/giu,
  stage: /прототип|mvp|пилот|стади|этап|запущен|иде[яи]|продаж/giu,
  results: /платят|платящ|пилот|выручк|продаж|результат|проверен|регистрац|аккаунт|сделан|интервью|₽|руб/giu,
  product: /продукт|функци|экран|кабинет|приложени|как работает/giu,
  technology: /технолог|алгоритм|модел|точност|патент|api|данны/giu,
  market: /рынок|рынк|\btam\b|\bsam\b|\bsom\b|млрд|рост/giu,
  competitors: /конкурент|аналог|excel|сравнени/giu,
  advantages: /преимуществ|лучше|отлич|быстрее|дешевле/giu,
  business: /подписк|тариф|монетизац|комисси|платит|цена/giu,
  channels: /канал|реклам|привлеч|рассылк|выставк|партн[её]р/giu,
  finance: /выручк|прибыл|расход|маржин|cac|ltv|окупаем/giu,
  roadmap: /дорожн|план|квартал|январ|феврал|март|апрел|202[67]/giu,
  contacts: /контакт|@|телеграм|telegram|почт|телефон/giu,
  team: /команд|основател|разработчик|кто мы|кто делает|сооснов|опыт/giu,
  ask: /ищем|ищу|нужн|запрос|инвестици|раунд|предлага|дальше|этап|бюджет/giu
};

export function suggestPlace(documents, key) {
  const pattern = signals[key];
  let best = { documentIndex: documents.length - 1, page: 1, line: null };
  let top = 0;
  documents.forEach(({ pages }, documentIndex) => pages.forEach((text, index) => {
    const score = pattern ? text.match(pattern)?.length ?? 0 : 0;
    // При равенстве берём более свежий документ, он стоит вторым.
    if (score > top || (score && score === top && documentIndex > best.documentIndex)) {
      top = score;
      best = { documentIndex, page: index + 1, line: null };
    }
  }));
  return best;
}
