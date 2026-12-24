// Модуль работает с текстом страниц локально. Номера страниц и строк начинаются с 1.
function clean(text) {
  return text.trim().replace(/\s+/gu, " ");
}

function labelKey(text) {
  return clean(text).toLowerCase().replace(/[:：]$/u, "").trim();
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

function collectPage(text, labels, byField, source) {
  const lines = text.split(/\r\n|[\r\n]/u);
  for (const [index, line] of lines.entries()) {
    const separator = line.search(/[:：]/u);
    if (separator < 0) continue;
    const key = labels.get(labelKey(line.slice(0, separator)));
    if (!key) continue;
    const value = line.slice(separator + 1).trim();
    if (!value) continue;

    // Регистр и пунктуация могут менять смысл ссылки или названия.
    const options = byField.get(key);
    const normalized = clean(value);
    if (!options.has(normalized)) options.set(normalized, { value, sources: [] });
    options.get(normalized).sources.push({ ...source, line: index + 1 });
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
