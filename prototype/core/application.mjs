// Модуль работает с текстом страниц локально. Номера страниц и строк начинаются с 1.
function clean(text) {
  return text.trim().replace(/\s+/gu, " ");
}

// Длинный ответ показываем до этого числа строк. Если текст идёт дальше, ставим truncated.
const MAX_LINES = 8;

// Снимает маркеры списков, нумерацию, markdown-выделение, пояснение в скобках и знаки в конце.
function labelText(text) {
  return clean(text)
    .replace(/^(?:[\s•●▪◦‣–—\-*#]+|\d+[.)]\s+)+/u, "")
    .replace(/[*_`]+/gu, "")
    .replace(/[:：?]+$/u, "")
    .replace(/\s*\([^()]*\)$/u, "")
    .replace(/[:：?]+$/u, "")
    .trim();
}

const labelKey = text => labelText(text).toLowerCase().replace(/ё/gu, "е");

// Разделы, которых нет среди полей. Они заканчивают предыдущий ответ, сами ничего не заполняют.
const otherSections = new Set(["экономика проекта за месяц"]);
// Итог нашего калькулятора узнаём и без заголовка: на слайде он стоит под «Финансовыми показателями».
const isForecast = line => otherSections.has(labelKey(line)) || /^(?:прибыль|убыток|выход в ноль) после налогов:/iu.test(line.trim());

function indexForm(form) {
  if (!Array.isArray(form) || form.length === 0) {
    throw new TypeError("Укажите хотя бы одно поле формы");
  }

  const labels = new Map();
  // Слова вроде «Проект» слишком общие: считаем их вопросом только перед двоеточием или в таблице.
  labels.strict = new Set();
  // «80 тыс. ₽» без слова «Выручка» теряет смысл, для таких подписей храним и вариант с подписью.
  labels.kept = new Set();
  // Внутри «Финансовых показателей» строка «Выручка: …» часть ответа, а не новый вопрос.
  labels.absorbs = new Map();
  const keys = new Set();
  for (const { key, label, aliases = [], inlineOnly = [], keepLabel = [], absorbs = [] } of form) {
    if (typeof key !== "string" || !key.trim() || keys.has(key)) {
      throw new TypeError("Каждому полю нужен уникальный ключ");
    }
    keys.add(key);
    if (!Array.isArray(aliases) || !Array.isArray(inlineOnly)) throw new TypeError("Укажите варианты названия списком");
    for (const title of [label, ...aliases, ...inlineOnly]) {
      const normalized = labelKey(title);
      if (!normalized || (labels.has(normalized) && labels.get(normalized) !== key)) {
        throw new TypeError("Проверьте название поля: " + title);
      }
      labels.set(normalized, key);
    }
    for (const title of keepLabel) labels.kept.add(labelKey(title));
    labels.absorbs.set(key, new Set(absorbs.map(labelKey)));
    for (const title of inlineOnly) labels.strict.add(labelKey(title));
  }
  return labels;
}

// Живые заголовки слайдов без двоеточия: «ИЩУ СЕЛЛЕРОВ ДЛЯ ПИЛОТА», «От 150 000 ₽ на следующий этап»,
// «ЧТО Я СДЕЛАЛ С ОТБОРА 31.10», «За что платит селлер?».
const naturalHeaders = [
  { keys: ["ask"], pattern: /^(?:кого\s+ищ(?:у|ем)\b|запрос\s+(?:на|к)\s+\S)/iu, includeSelf: false, capsOnly: false },
  { keys: ["ask"], pattern: /^ищ(?:у|ем)\s+\S/iu, includeSelf: false, capsOnly: true },
  { keys: ["ask"], pattern: /^(?:от\s+[\d\s]+(?:₽|р\.|руб|тыс|млн).*(?:этап|пилот|запуск|развити)|нужн[оаы]?\s+[\d\s]+(?:₽|р\.|руб|тыс|млн))/iu, includeSelf: true, capsOnly: false },
  { keys: ["results", "stage"], pattern: /^(?:что\s+(?:я|мы)\s+сделал[иа]?\b|первые\s+результат|текущие\s+результат|что\s+уже\s+(?:проверен|работает|сделан))/iu, includeSelf: false, capsOnly: false },
  { keys: ["business", "audience"], pattern: /^за\s+что\s+платит\b/iu, includeSelf: false, capsOnly: false },
  { keys: ["audience"], pattern: /^(?:кто\s+(?:наш|ваш)?\s*клиент\b|первый\s+клиент\b)/iu, includeSelf: false, capsOnly: false }
];

function matchNaturalHeader(line, labels, byField) {
  const raw = line.trim().replace(/^[\s•●▪◦‣–—\-*#]+/u, "");
  if (!raw || raw.length > 68 || /^\p{Ll}/u.test(raw) || /\.\s*$/u.test(raw)) return null;
  const title = labelText(raw);
  if (!title) return null;
  const isAllCaps = raw === raw.toUpperCase() && /\p{Lu}/u.test(raw);
  for (const { keys, pattern, includeSelf, capsOnly } of naturalHeaders) {
    if (capsOnly && !isAllCaps) continue;
    const key = keys.find(name => byField.has(name));
    if (key && pattern.test(title)) {
      return { key, title, includeSelf };
    }
  }
  return null;
}

// Отдельная строка считается заголовком, только если начинается не со строчной буквы:
// «продукт» под именем на слайде команды означает роль, а не вопрос.
function bareHeader(line, labels, page = 0) {
  const text = line.trim().replace(/^[\s•●▪◦‣–—\-*#]+/u, "");
  const title = labelKey(line);
  if (/^\p{Ll}/u.test(text)) return undefined;
  // На титульном слайде «ПРОЕКТ» на отдельной строке стоит прямо над названием.
  if (labels.strict.has(title)) return page === 1 ? labels.get(title) : undefined;
  return labels.get(title);
}

function matchInlineHeader(line, labels) {
  // Табуляция отделяет ячейки таблицы: слева вопрос, справа ответ.
  // Два заголовка рядом означают колонки, ответа в такой строке нет.
  const tab = line.trim().indexOf("\t");
  if (tab >= 0) {
    const [left, right] = [line.trim().slice(0, tab), line.trim().slice(tab + 1).trim()];
    const key = labels.get(labelKey(left));
    if (key) return labels.has(labelKey(right)) ? null : { key, title: labelText(left), value: right };
  }
  const colon = line.search(/[:：]/u);
  if (colon >= 0) {
    const key = labels.get(labelKey(line.slice(0, colon)));
    if (key) return { key, title: labelText(line.slice(0, colon)), value: line.slice(colon + 1).trim() };
  }
  const dash = /\s+[—–-]\s+/u.exec(line);
  if (dash) {
    const title = labelText(line.slice(0, dash.index));
    const key = labels.get(labelKey(title));
    if (key && !labels.strict.has(labelKey(title))) return { key, title, value: line.slice(dash.index + dash[0].length).trim() };
  }
  return null;
}

function isKnownHeader(line, labels, byField, page = 0) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (matchInlineHeader(trimmed, labels)) return true;
  if (isForecast(trimmed) || bareHeader(trimmed, labels, page) !== undefined) return true;
  return byField ? matchNaturalHeader(trimmed, labels, byField) !== null : false;
}

// Строка со строчной буквы продолжает предыдущую, остальные оставляем отдельными строками.
const continues = line => /^\p{Ll}/u.test(line.trim());

export function joinLines(parts) {
  return parts.reduce((text, part) => text + (continues(part) ? " " : "\n") + part);
}

// «Проблема и решение» одним блоком: делим только там, где автор сам начал рассказ о решении. Обе части дословные.
const sharedTitles = new Set(["проблема и решение", "боль клиента и решение"]);
const solutionStart = /^(?:решение|наш[еа]?\s|мы\s|сервис|приложение|платформа|продукт)/iu;

function splitShared(byField, title, lines) {
  if (!byField.has("solution") || !sharedTitles.has(labelKey(title))) return 0;
  const at = lines.findIndex((line, index) => index > 0 && solutionStart.test(line.trim()));
  return Math.max(0, at);
}

function recordMatch(byField, labels, key, title, value, source, lineNumber, endLine = lineNumber, truncated = false) {
  // Ячейки таблицы разделяем чертой, иначе строка сравнения слипнется.
  const trimmed = value.replace(/ *\t+ */gu, " | ").replace(/[^\S\n]+/gu, " ").trim();
  const normalized = clean(trimmed);
  const { numbers, captions, ...document } = source;
  if (!normalized || captions?.has(runningKey(normalized))) return;
  // Регистр и пунктуация могут менять смысл ссылки или названия.
  const options = byField.get(key);
  if (!options.has(normalized)) options.set(normalized, { value: trimmed, sources: [] });
  const at = number => numbers?.[number - 1] ?? number;
  const place = { ...document, line: at(lineNumber) };
  if (endLine > lineNumber) place.endLine = at(endLine);
  const option = options.get(normalized);
  option.sources.push(place);
  option.titles ??= new Set();
  option.titles.add(labelKey(title));
  if (labels.kept.has(labelKey(title))) option.labelled ??= title + ":" + (trimmed.includes("\n") ? "\n" : " ") + trimmed;
  if (truncated) option.truncated = true;
}

const splitLines = text => text.split(/\r\n|[\r\n]/u);

// Номер слайда рядом с названием меняется: «СменаПлан | 3» и «4 СменаПлан» это одна и та же надпись.
const runningKey = text => labelKey(text.replace(/^\s*\d+(?=[\s|/•·])[\s|/•·]*|[\s|/•·]+\d+\s*$/gu, ""));

export const sameTitle = (a, b) => runningKey(a) === runningKey(b);

// Название проекта и колонтитулы повторяются на слайдах и не отвечают на вопросы формы.
// Колонтитулом считаем короткую надпись, которая стоит минимум на трёх страницах и на 60% документа.
function repeatedCaptions(pages, labels, names) {
  const counts = new Map();
  for (const page of pages) {
    const cells = new Set(splitLines(page).flatMap(line => line.split("\t")).map(runningKey));
    for (const key of cells) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const captions = new Set(names);
  for (const [key, count] of counts) {
    if (key && key.length <= 60 && count >= 3 && count >= pages.length * 0.6 && !labels.has(key)) captions.add(key);
  }
  return captions;
}

// Убирает повторяющиеся надписи, но помнит, какой строкой страницы был каждый оставшийся кусок.
function withoutCaptions(text, captions) {
  const lines = [];
  const numbers = [];
  splitLines(text).forEach((line, index) => {
    const cells = line.split("\t");
    const kept = cells.filter(cell => !captions.has(runningKey(cell)));
    if (line.trim() && !kept.some(cell => cell.trim())) return;
    lines.push(kept.length === cells.length ? line : kept.join("\t"));
    numbers.push(index + 1);
  });
  return { lines, numbers };
}

function collectPage(lines, labels, byField, source) {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;

    // Итог экономики из нашего листа не ответ: «Выручка: …» внутри него посчитана, а не достигнута.
    if (isForecast(line)) {
      while (lines[i + 1]?.trim() && bareHeader(lines[i + 1], labels, source.page) === undefined && matchInlineHeader(lines[i + 1], labels)?.key !== "name") i += 1;
      continue;
    }

    // 1. Строка вида «Поле: значение» или «• Поле — значение».
    const inline = matchInlineHeader(line, labels);
    if (inline && inline.value) {
      const parts = [inline.value];
      let end = i;
      while (end + 1 < lines.length && parts.length < MAX_LINES && continues(lines[end + 1]) &&
             !isKnownHeader(lines[end + 1], labels, byField, source.page)) {
        end += 1;
        parts.push(lines[end].trim());
      }
      recordMatch(byField, labels, inline.key, inline.title, joinLines(parts), source, i + 1, end + 1);
      i = end;
      continue;
    }

    // 2. Заголовок поля на отдельной строке («Поле», «Поле:», «1. Поле?»), значение на следующей.
    const strictTitleOnCover = source.page === 1 && !inline && labels.strict.has(labelKey(line));
    const exactKey = inline ? inline.key : bareHeader(line, labels, source.page);
    const natural = exactKey ? null : matchNaturalHeader(line, labels, byField);
    const headerKey = exactKey ?? natural?.key;
    if (!headerKey) continue;

    let start = i + 1;
    // Допускаем максимум одну пустую строку между заголовком и значением (как в PDF-анкетах).
    if (start < lines.length && !lines[start].trim()) start += 1;
    const absorbs = line => labels.absorbs.get(headerKey).has(labelKey(matchInlineHeader(line, labels)?.title ?? ""));
    const nextMissing = start >= lines.length || !lines[start].trim() || (!absorbs(lines[start]) && isKnownHeader(lines[start], labels, byField, source.page));
    if (nextMissing) {
      if (natural?.includeSelf) {
        recordMatch(byField, labels, headerKey, natural.title, clean(line), source, i + 1, i + 1);
      }
      continue;
    }

    // На титульном слайде после «ПРОЕКТ» берём только строку с названием, а не подзаголовок.
    if (strictTitleOnCover) {
      recordMatch(byField, labels, headerKey, labelText(line), lines[start].trim(), source, start + 1, start + 1);
      i = start;
      continue;
    }

    const parts = natural?.includeSelf ? [clean(line), lines[start].trim()] : [lines[start].trim()];
    let logicalLines = natural?.includeSelf ? 2 : 1;
    let end = start;
    let truncated = false;
    const numbered = /^\s*\d+[.)]\s/u.test(line);
    // Ответ идёт до пустой строки, следующего вопроса или конца страницы.
    while (end + 1 < lines.length) {
      const next = lines[end + 1].trim();
      if (!next || (!absorbs(next) && isKnownHeader(next, labels, byField, source.page)) || /[:：?]$/u.test(next)) break;
      if (numbered && /^\d+[.)]\s/u.test(next)) break;
      const addsLine = !continues(next);
      if ((addsLine && logicalLines === MAX_LINES) || parts.length >= MAX_LINES * 2) {
        truncated = true;
        break;
      }
      parts.push(next);
      if (addsLine) logicalLines += 1;
      end += 1;
    }

    const startLine = natural?.includeSelf ? i + 1 : start + 1;
    const title = natural ? natural.title : labelText(line);
    const at = splitShared(byField, title, parts);
    if (at) {
      recordMatch(byField, labels, headerKey, title, joinLines(parts.slice(0, at)), source, startLine, startLine + at - 1);
      recordMatch(byField, labels, "solution", title, joinLines(parts.slice(at)), source, startLine + at, end + 1, truncated);
    } else recordMatch(byField, labels, headerKey, title, joinLines(parts), source, startLine, end + 1, truncated);
    i = end;
  }
}

// Для многостраничной презентации без подписи «Проект» первая короткая строка титульного слайда — кандидат в название.
function collectCoverTitle(pages, labels, byField, source) {
  if (!byField.has("name") || pages.length < 3) return;
  const alreadyHasName = [...byField.get("name").values()].some(option =>
    option.sources.some(place => place.documentIndex === source.documentIndex)
  );
  if (alreadyHasName) return;
  const lines = splitLines(pages[0]);
  const index = lines.findIndex(line => line.trim());
  if (index < 0) return;
  const first = lines[index].trim();
  if (first.length < 2 || first.length > 48) return;
  if (!/^\p{Lu}/u.test(first) || /^\d/u.test(first) || /\.\s*$/u.test(first)) return;
  if (isKnownHeader(first, labels, byField, 1)) return;
  recordMatch(byField, labels, "name", "Название проекта", first, { ...source, page: 1 }, index + 1, index + 1);
}

// «Проблема» и «Решение» на разных слайдах дополняют друг друга, а не спорят.
// Для таких полей добавляем вариант «всё вместе» дословно, выбор остаётся за автором.
function withCombined(options, documentCount) {
  const extra = [];
  for (let index = 0; index < documentCount; index += 1) {
    const own = options.filter(option => option.sources.some(source => source.documentIndex === index));
    const titles = new Set(own.flatMap(option => [...option.titles]));
    if (own.length < 2 || titles.size < 2) continue;
    extra.push({
      value: own.map(option => option.value).join("\n"),
      sources: own.flatMap(option => option.sources.filter(source => source.documentIndex === index)),
      combined: true,
      parts: own.map(option => ({ title: [...option.titles][0], value: option.labelled ?? option.value })),
      ...(own.some(option => option.labelled) && { labelled: own.map(option => option.labelled ?? option.value).join("\n") }),
      ...(own.some(option => option.truncated) && { truncated: true })
    });
  }
  return [...options, ...extra];
}

/**
 * form: [{ key, label, aliases?, inlineOnly?, keepLabel?: string[], combine?: boolean }]
 * documents: [{ name, date?: string, pages: string[] }]
 * Каждый вариант ответа хранит все места, где он встретился.
 */
export function reviewDocuments(form, documents) {
  const labels = indexForm(form);
  if (!Array.isArray(documents) || documents.length < 1 || documents.length > 2) {
    throw new RangeError("Выберите один или два документа");
  }
  const byField = new Map(form.map(({ key }) => [key, new Map()]));

  const sources = documents.map(({ name, date = null, pages }, documentIndex) => {
    if (typeof name !== "string" || !name.trim() || !Array.isArray(pages) ||
        pages.length === 0 || pages.some(page => typeof page !== "string")) {
      throw new TypeError("Для каждого документа нужны название и текст страниц");
    }
    if (date !== null && typeof date !== "string") {
      throw new TypeError("Передайте дату текстом или оставьте её пустой");
    }
    return { documentIndex, name, date: date?.trim() || null };
  });

  // Сначала ищем только название, по исходному тексту.
  if (byField.has("name")) {
    const nameOnly = new Map(form.map(({ key }) => [key, new Map()]));
    documents.forEach(({ pages }, index) => {
      pages.forEach((text, pageIndex) => collectPage(splitLines(text), labels, nameOnly, { ...sources[index], page: pageIndex + 1 }));
      collectCoverTitle(pages, labels, nameOnly, sources[index]);
    });
    byField.set("name", nameOnly.get("name"));
  }
  const names = [...(byField.get("name")?.values() ?? [])].map(option => runningKey(option.value.split("\n")[0]))
    .filter(key => key && !labels.has(key));

  // Остальные поля читаем без названия и колонтитулов: само по себе название ничего не заполняет.
  const facts = new Map(byField);
  facts.set("name", new Map());
  documents.forEach(({ pages }, index) => {
    const captions = repeatedCaptions(pages, labels, names);
    pages.forEach((text, pageIndex) => {
      const { lines, numbers } = withoutCaptions(text, captions);
      collectPage(lines, labels, facts, { ...sources[index], page: pageIndex + 1, numbers, captions });
    });
  });

  return form.map(({ key, label, combine = false }) => {
    const found = [...byField.get(key).values()];
    const options = (combine ? withCombined(found, documents.length) : found)
      .map(({ titles, ...option }) => (titles && !option.parts ? { ...option, title: [...titles][0] } : option));
    let state = "missing";
    if (options.length === 1) state = "confirm";
    if (options.length > 1) state = "conflict";
    return { key, label, state, options };
  });
}

// В answers попадают только выбранные или введённые пользователем значения.
// Для каждой новой загрузки интерфейс начинает с пустого объекта answers.
export function buildDraft(review, answers = {}, { shareStatus = false } = {}) {
  const fields = review.map(({ key, label }) => {
    const answer = Object.hasOwn(answers, key) ? answers[key] : "";
    if (typeof answer !== "string") throw new TypeError("Ожидается текст для поля " + key);
    return { key, label, value: answer.trim() };
  });
  const text = fields.map(({ label, value }) => label + (value ? ": " + value : ":")).join("\n");
  const stage = fields.find(field => field.key === "stage")?.value;
  const officeUpdate = shareStatus === true && stage ? { stage } : null;
  return { fields, text, officeUpdate };
}
