// Результат шага 3. Факты вставляются дословно, от нас только подписи и связки.
// facts: { name, problem, audience, stage, team, ask }, пустое поле означает «неизвестно».

// Эти подписи сервис узнаёт сам, поэтому сохранённый лист читается при следующем обновлении.
const sections = [
  ["problem", "Проблема и решение"],
  ["audience", "Для кого"],
  ["stage", "Стадия и результат"],
  ["team", "Команда"],
  ["ask", "Запрос и следующий шаг"]
];

const value = (facts, key) => (facts[key] ?? "").trim();
const oneLine = text => text.trim().replace(/([.;,!?:])?\s*\n\s*/gu, (_, sign) => (sign ?? ";") + " ").replace(/\s+/gu, " ");

export function buildSheet(facts) {
  return {
    name: value(facts, "name"),
    sections: sections
      .map(([key, title]) => ({ key, title, value: value(facts, key) }))
      .filter(section => section.value)
  };
}

// Короткое описание под названием. Длинный текст не режем посреди фразы:
// берём первую фразу целиком, а полный ответ остаётся среди фактов.
const INTRO_LIMIT = 160;

export function sheetIntro(facts) {
  const problem = value(facts, "problem");
  if (problem.length <= INTRO_LIMIT) return { intro: problem, complete: true };
  const first = problem.split("\n")[0].match(/^.+?[.!?](?=\s|$)|^.+$/u)?.[0].trim() ?? "";
  return { intro: first.length <= INTRO_LIMIT ? first : "", complete: false };
}

export function sheetText(facts, checkedOn) {
  const { name, sections: filled } = buildSheet(facts);
  return [
    name && "Название проекта: " + oneLine(name),
    ...filled.map(section => section.title + "\n" + section.value),
    "Факты проверены автором " + checkedOn
  ].filter(Boolean).join("\n\n");
}

// Клиенту важны задача и результат, инвестору ещё рынок и команда, чату — суть и запрос на тесты или поиск в команду.
const messageOrder = {
  client: [["problem", ""], ["stage", "Что уже есть"], ["ask", "Следующий шаг"]],
  investor: [["problem", ""], ["audience", "Для кого"], ["stage", "Что уже есть"], ["team", "Команда"], ["ask", "Запрос"]],
  community: [["problem", "Что делаем"], ["audience", "Для кого"], ["stage", "Что уже готово"], ["ask", "Кого ищу на тест / в команду"]],
  teammate: [["problem", "О проекте"], ["stage", "Что уже сделано"], ["team", "Кто уже в команде"], ["ask", "Кого ищу в команду"]]
};

export function buildMessage(facts, recipient, checkedOn) {
  const order = messageOrder[recipient];
  if (!order) throw new RangeError("Неизвестный получатель: " + recipient);
  const parts = order.flatMap(([key, title]) => {
    const text = value(facts, key);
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

// Поля заявок, которые называются иначе, но спрашивают о том же.
const sameFact = { goal: "ask", annotation: "problem", market: "audience" };

export function buildApplication(form, facts) {
  const fields = form.fields.map(({ key, label, from, maxChars, required, note }) => ({
    key,
    label,
    value: value(facts, from ?? sameFact[key] ?? key),
    ...(maxChars ? { maxChars } : {}),
    ...(required ? { required } : {}),
    ...(note ? { note } : {})
  }));
  const text = fields.map(({ label, value: answer }) => label + (answer ? ": " + answer : ":")).join("\n");
  return { fields, text };
}

// Одна строка для Офиса. Без стадии обновлять нечего.
export function buildOfficeRow(facts, date) {
  const stage = oneLine(value(facts, "stage"));
  if (!stage) return null;
  const cells = [oneLine(value(facts, "name")), stage, oneLine(value(facts, "ask")), date];
  // Табуляция раскладывает строку по ячейкам Excel. Знак в начале не должен стать формулой.
  const text = cells.map(cell => (/^[=+\-@]/u.test(cell) ? "'" + cell : cell)).join("\t");
  return { name: cells[0], stage, ask: cells[2], date, text };
}

// Страница, с которой удобнее искать ответ руками. Это подсказка места, ответ она не заполняет.
const signals = {
  problem: /проблем|боль|теря|сложно|вручную|решени|уходит|трат[ия]т|наугад/giu,
  audience: /кому|для кого|клиент|аудитори|сегмент|рынок|рынк|покупател|селлер|подписк|монетизац|\bsam\b|\btam\b/giu,
  stage: /платят|платящ|пилот|выручк|продаж|прототип|mvp|результат|проверен|регистрац|аккаунт|сделан|₽|руб/giu,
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
