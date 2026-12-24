// Модуль работает с текстом страниц локально. Номера страниц и строк начинаются с 1.
function clean(text) {
  return text.trim().replace(/\s+/gu, " ");
}

// Снимает маркеры списков, нумерацию, markdown-выделение и завершающие знаки вопроса/двоеточия.
function labelKey(text) {
  return clean(text)
    .replace(/^(?:[\s•●▪◦‣–—\-*#]+|\d+[.)]\s+)+/u, "")
    .replace(/[*_`]+/gu, "")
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
  const colon = line.search(/[:：]/u);
  if (colon >= 0) {
    const key = labels.get(labelKey(line.slice(0, colon)));
    if (key) return { key, value: line.slice(colon + 1).trim() };
  }
  const dash = /\s+[—–-]\s+/u.exec(line);
  if (dash) {
    const key = labels.get(labelKey(line.slice(0, dash.index)));
    if (key) return { key, value: line.slice(dash.index + dash[0].length).trim() };
  }
  return null;
}

function isKnownHeader(line, labels) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (matchInlineHeader(trimmed, labels)) return true;
  return labels.has(labelKey(trimmed));
}

function recordMatch(byField, key, value, source, lineNumber, endLine = lineNumber) {
  const trimmed = value.trim();
  const normalized = clean(trimmed);
  if (!normalized) return;
  // Регистр и пунктуация могут менять смысл ссылки или названия.
  const options = byField.get(key);
  if (!options.has(normalized)) options.set(normalized, { value: trimmed, sources: [] });
  const place = { ...source, line: lineNumber };
  if (endLine > lineNumber) place.endLine = endLine;
  options.get(normalized).sources.push(place);
}

function collectPage(text, labels, byField, source) {
  const lines = text.split(/\r\n|[\r\n]/u);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;

    // 1. Строка вида «Поле: значение» или «• Поле — значение».
    const inline = matchInlineHeader(line, labels);
    if (inline && inline.value) {
      recordMatch(byField, inline.key, inline.value, source, i + 1);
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
    // Собираем до 3 смежных непустых строк одного абзаца, останавливаясь на следующем заголовке.
    while (end + 1 < lines.length && parts.length < 3) {
      const next = lines[end + 1].trim();
      if (!next || isKnownHeader(next, labels)) break;
      parts.push(next);
      end += 1;
    }

    recordMatch(byField, headerKey, parts.join(" "), source, start + 1, end + 1);
    i = end;
  }
}

/**
 * form: [{ key, label, aliases?: string[] }]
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

  return form.map(({ key, label }) => {
    const options = [...byField.get(key).values()];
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
