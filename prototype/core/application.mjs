// Модуль работает с текстом страниц локально. Номера страниц и строк начинаются с 1.
function clean(text) {
  return text.trim().replace(/\s+/gu, " ");
}

// Длинный ответ показываем до этого числа строк. Если текст идёт дальше, ставим truncated.
const MAX_LINES = 8;

// Снимает маркеры списков, нумерацию, markdown-выделение, пояснение в скобках и знаки в конце.
function labelKey(text) {
  return clean(text)
    .replace(/^(?:[\s•●▪◦‣–—\-*#]+|\d+[.)]\s+)+/u, "")
    .replace(/[*_`]+/gu, "")
    .replace(/[:：?]+$/u, "")
    .replace(/\s*\([^()]*\)$/u, "")
    .replace(/[:：?]+$/u, "")
    .trim()
    .toLowerCase();
}

function indexForm(form) {
  if (!Array.isArray(form) || form.length === 0) {
    throw new TypeError("Укажите хотя бы одно поле формы");
  }

  const labels = new Map();
  const keys = new Set();
  for (const { key, label, aliases = [] } of form) {
    if (typeof key !== "string" || !key.trim() || keys.has(key)) {
      throw new TypeError("Каждому полю нужен уникальный ключ");
    }
    keys.add(key);
    if (!Array.isArray(aliases)) throw new TypeError("Укажите варианты названия списком");
    for (const title of [label, ...aliases]) {
      const normalized = labelKey(title);
      if (!normalized || (labels.has(normalized) && labels.get(normalized) !== key)) {
        throw new TypeError("Проверьте название поля: " + title);
      }
      labels.set(normalized, key);
    }
  }
  return labels;
}

function matchInlineHeader(line, labels) {
  // Табуляция отделяет ячейки таблицы: слева вопрос, справа ответ.
  // Два заголовка рядом означают колонки, ответа в такой строке нет.
  const tab = line.trim().indexOf("\t");
  if (tab >= 0) {
    const [left, right] = [line.trim().slice(0, tab), line.trim().slice(tab + 1).trim()];
    const key = labels.get(labelKey(left));
    if (key) return labels.has(labelKey(right)) ? null : { key, title: labelKey(left), value: right };
  }
  const colon = line.search(/[:：]/u);
  if (colon >= 0) {
    const key = labels.get(labelKey(line.slice(0, colon)));
    if (key) return { key, title: labelKey(line.slice(0, colon)), value: line.slice(colon + 1).trim() };
  }
  const dash = /\s+[—–-]\s+/u.exec(line);
  if (dash) {
    const key = labels.get(labelKey(line.slice(0, dash.index)));
    if (key) return { key, title: labelKey(line.slice(0, dash.index)), value: line.slice(dash.index + dash[0].length).trim() };
  }
  return null;
}

function isKnownHeader(line, labels) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (matchInlineHeader(trimmed, labels)) return true;
  return labels.has(labelKey(trimmed));
}

// Строка со строчной буквы продолжает предыдущую, остальные оставляем отдельными строками.
const continues = line => /^\p{Ll}/u.test(line.trim());

function joinLines(parts) {
  return parts.reduce((text, part) => text + (continues(part) ? " " : "\n") + part);
}

function recordMatch(byField, key, title, value, source, lineNumber, endLine = lineNumber, truncated = false) {
  const trimmed = value.replace(/[^\S\n]+/gu, " ").trim();
  const normalized = clean(trimmed);
  if (!normalized) return;
  // Регистр и пунктуация могут менять смысл ссылки или названия.
  const options = byField.get(key);
  if (!options.has(normalized)) options.set(normalized, { value: trimmed, sources: [] });
  const place = { ...source, line: lineNumber };
  if (endLine > lineNumber) place.endLine = endLine;
  const option = options.get(normalized);
  option.sources.push(place);
  option.titles ??= new Set();
  option.titles.add(title);
  if (truncated) option.truncated = true;
}

function collectPage(text, labels, byField, source) {
  const lines = text.split(/\r\n|[\r\n]/u);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;

    // 1. Строка вида «Поле: значение» или «• Поле — значение».
    const inline = matchInlineHeader(line, labels);
    if (inline && inline.value) {
      const parts = [inline.value];
      let end = i;
      while (end + 1 < lines.length && parts.length < MAX_LINES && continues(lines[end + 1]) &&
             !isKnownHeader(lines[end + 1], labels)) {
        end += 1;
        parts.push(lines[end].trim());
      }
      recordMatch(byField, inline.key, inline.title, joinLines(parts), source, i + 1, end + 1);
      i = end;
      continue;
    }

    // 2. Заголовок поля на отдельной строке («Поле», «Поле:», «1. Поле?»), значение на следующей.
    const headerKey = inline ? inline.key : labels.get(labelKey(line));
    if (!headerKey) continue;

    let start = i + 1;
    // Допускаем максимум одну пустую строку между заголовком и значением (как в PDF-анкетах).
    if (start < lines.length && !lines[start].trim()) start += 1;
    if (start >= lines.length || !lines[start].trim() || isKnownHeader(lines[start], labels)) {
      continue;
    }

    const parts = [lines[start].trim()];
    let end = start;
    let truncated = false;
    const numbered = /^\s*\d+[.)]\s/u.test(line);
    // Ответ идёт до пустой строки, следующего вопроса или конца страницы.
    while (end + 1 < lines.length) {
      const next = lines[end + 1].trim();
      if (!next || isKnownHeader(next, labels) || /[:：?]$/u.test(next)) break;
      if (numbered && /^\d+[.)]\s/u.test(next)) break;
      if (parts.length === MAX_LINES) {
        truncated = true;
        break;
      }
      parts.push(next);
      end += 1;
    }

    recordMatch(byField, headerKey, labelKey(line), joinLines(parts), source, start + 1, end + 1, truncated);
    i = end;
  }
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
      ...(own.some(option => option.truncated) && { truncated: true })
    });
  }
  return [...options, ...extra];
}

/**
 * form: [{ key, label, aliases?: string[], combine?: boolean }]
 * documents: [{ name, date?: string, pages: string[] }]
 * Каждый вариант ответа хранит все места, где он встретился.
 */
export function reviewDocuments(form, documents) {
  const labels = indexForm(form);
  if (!Array.isArray(documents) || documents.length < 1 || documents.length > 2) {
    throw new RangeError("Выберите один или два документа");
  }
  const byField = new Map(form.map(({ key }) => [key, new Map()]));

  documents.forEach(({ name, date = null, pages }, documentIndex) => {
    if (typeof name !== "string" || !name.trim() || !Array.isArray(pages) ||
        pages.length === 0 || pages.some(page => typeof page !== "string")) {
      throw new TypeError("Для каждого документа нужны название и текст страниц");
    }
    if (date !== null && typeof date !== "string") {
      throw new TypeError("Передайте дату текстом или оставьте её пустой");
    }
    const source = { documentIndex, name, date: date?.trim() || null };
    pages.forEach((text, pageIndex) => {
      collectPage(text, labels, byField, { ...source, page: pageIndex + 1 });
    });
  });

  return form.map(({ key, label, combine = false }) => {
    const found = [...byField.get(key).values()];
    const options = (combine ? withCombined(found, documents.length) : found)
      .map(({ titles, ...option }) => option);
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
