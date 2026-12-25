// Профиль стартапа: то, чего нет среди фактов для заявок. Статус, показатели по датам и согласованные обновления для ОСП.
// Факты (название, описание, команда, запрос) живут в одном месте, здесь их не дублируем. Только расчёты, без экрана и хранилища.

export const stages = { idea: "Идея", prototype: "Прототип", mvp: "MVP", pilot: "Пилот", sales: "Продажи", growth: "Рост" };
export const projectStatuses = { active: "Развивается", paused: "Приостановлен", closed: "Закрыт" };
export const needLabels = { money: "Деньги и гранты", team: "Люди в команду", tests: "Тесты и обратная связь", clients: "Первые клиенты", contacts: "Контакты и менторы" };

/** Показатели одного обновления. Порядок здесь задаёт порядок на экране. */
export const metrics = [
  { key: "monthlyRevenue", label: "Выручка за месяц", unit: "₽" },
  { key: "payingCustomers", label: "Платящие клиенты" },
  { key: "activeUsers", label: "Активные пользователи" },
  { key: "pilots", label: "Пилоты" },
  { key: "teamSize", label: "Человек в команде" },
  { key: "grants", label: "Гранты, всего получено", unit: "₽" },
  { key: "investments", label: "Инвестиции, всего получено", unit: "₽" }
];

export const UPDATES_KEY = "osp:updates:v1";
const isDate = text => /^\d{4}-\d{2}-\d{2}$/u.test(text ?? "") && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);

/** Пустое поле это «нет данных», ноль это ноль. { value } или { problem }. Деньги можно с копейками, людей и пилоты только целыми. */
export function readMetric({ unit }, text) {
  const clean = String(text ?? "").replace(/[\s\u00a0₽]/gu, "").replace(",", ".");
  if (!clean) return { value: null };
  if (!/^\d+(?:\.\d{1,2})?$/u.test(clean)) return { problem: "Нужно число от нуля, без слов и минуса." };
  const value = Number(clean);
  if (!unit && !Number.isInteger(value)) return { problem: "Нужно целое число." };
  if (value > 1e12) return { problem: "Слишком большое число, проверьте нули." };
  return { value };
}

export const sayMetric = ({ unit }, value) => (value === null || value === undefined ? "Нет данных" : value.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + (unit ? " " + unit : ""));

export const emptyProfile = projectId => ({
  projectId, name: "", logo: "", industry: [], needs: [], programs: [], accelerators: [], contacts: "",
  // Записи не переписываем: каждая правка показателей это новая запись.
  history: [],
  // Вуз нужен не всем: проект может вести и не студент.
  university: "", notStudent: false, source: "",
  // Предложение обновить сведения в МФТИ: выключено автором; какие изменения он отложил.
  offerOff: false, offerLater: "",
  // Остальные события: правки профиля, передача и отзыв согласия.
  log: [],
  consent: { office: false, experts: false, partners: false, partnerMoney: false }, groups: [], lastSent: null, updatedAt: ""
});

const metricValue = value => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const strings = (value, limit = 30) => (Array.isArray(value) ? value.filter(item => typeof item === "string" && item.trim()).slice(0, limit) : []);
const readRecord = record => record && isDate(record.date) ? {
  date: record.date, at: typeof record.at === "string" ? record.at : "",
  stage: Object.hasOwn(stages, record.stage ?? "") ? record.stage : null,
  status: Object.hasOwn(projectStatuses, record.status ?? "") ? record.status : "active",
  ...Object.fromEntries(metrics.map(({ key }) => [key, metricValue(record[key])]))
} : null;

/** Читает сохранённое, испорченные части отбрасывает. null: профиля нет. */
export function readProfile(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== "object" || typeof data.projectId !== "string" || !data.projectId) return null;
  const text1 = value => (typeof value === "string" ? value : "");
  return {
    ...emptyProfile(data.projectId), name: text1(data.name), contacts: text1(data.contacts), updatedAt: text1(data.updatedAt),
    university: text1(data.university).slice(0, 120), notStudent: data.notStudent === true, source: Object.hasOwn(sources, data.source ?? "") ? data.source : "", offerOff: data.offerOff === true, offerLater: text1(data.offerLater),
    logo: /^data:image\/(?:png|jpeg);base64,/u.test(data.logo ?? "") ? data.logo : "",
    industry: strings(data.industry), needs: strings(data.needs).filter(key => Object.hasOwn(needLabels, key)),
    programs: strings(data.programs), accelerators: strings(data.accelerators),
    history: (Array.isArray(data.history) ? data.history : []).map(readRecord).filter(Boolean),
    log: (Array.isArray(data.log) ? data.log : []).filter(item => typeof item?.text === "string" && !Number.isNaN(Date.parse(item.at))).map(({ at, text }) => ({ at, text })),
    consent: readConsent(data.consent),
    groups: strings(data.groups).filter(key => Object.hasOwn(shareGroups, key)),
    lastSent: data.lastSent && data.lastSent.schemaVersion === 1 ? { ...blankUpdate(data.projectId, ""), sections: strings(data.groups).filter(key => Object.hasOwn(shareGroups, key)), ...data.lastSent } : null
  };
}

/** Записи по порядку дат; за один день последняя введённая считается верной. */
export const timeline = profile => profile.history.map((record, index) => [record, index]).sort(([a, i], [b, j]) => a.date.localeCompare(b.date) || i - j).map(([record]) => record);
export const latest = profile => timeline(profile).at(-1) ?? null;

/** Точки для графика: по одной на дату, без данных это пропуск, а не ноль. */
export function series(profile, key) {
  const byDate = new Map(timeline(profile).map(record => [record.date, record[key]]));
  return [...byDate].map(([date, value]) => ({ date, value }));
}

const fields = [
  { key: "stage", label: "Стадия", say: value => (value ? stages[value] : "Не указана") },
  { key: "status", label: "Статус", say: value => (value ? projectStatuses[value] : "Не указан") },
  ...metrics.map(metric => ({ key: metric.key, label: metric.label, say: value => sayMetric(metric, value) }))
];

/** Чем одна запись отличается от другой: [{ key, label, before, after }]. */
export function compareRecords(before, after) {
  return fields.filter(({ key }) => (before?.[key] ?? null) !== (after[key] ?? null))
    .map(({ key, label, say }) => ({ key, label, before: before ? say(before[key]) : "—", after: say(after[key]) }));
}

/* Обновление для ОСП */

/** Откуда команда узнала об ОСП. Отвечать необязательно. */
export const sources = { friends: "Посоветовали знакомые", channel: "Сайт или канал ОСП", event: "Мероприятие", university: "Рассказали в вузе", other: "Другое" };

/** Что именно уйдёт. Группа без галочки остаётся в обновлении пустой: null или []. */
export const shareGroups = {
  about: { title: "О проекте", about: "Название, описание, отрасль, стадия и статус", keys: ["name", "description", "industry", "stage", "status"] },
  growth: { title: "Команда и продукт", about: "Размер команды, пользователи, клиенты, пилоты", keys: ["teamSize", "activeUsers", "payingCustomers", "pilots"] },
  money: { title: "Деньги", about: "Выручка за месяц, инвестиции, гранты", keys: ["monthlyRevenue", "investments", "grants"] },
  needs: { title: "Потребности и программы", about: "Что нужно сейчас, где уже участвовали", keys: ["needs", "programs"] },
  details: { title: "Суть проекта", about: "Проблема, решение, для кого, бизнес-модель, команда", keys: ["details"] },
  origin: { title: "Вуз и откуда узнали", about: "Вуз или отметка «не студент», как нашли ОСП. Нужно, если вы не из МФТИ", keys: ["university", "notStudent", "source"] },
  documents: { title: "Лист проекта и заявки", about: "Текст листа и статусы заявок. Сами файлы и тексты анкет остаются у вас", keys: ["sheet", "applications"] },
  contacts: { title: "Контакты", about: "Чтобы Офис мог написать вам. Партнёрам и экспертам не показываем", keys: ["contacts"] }
};
/** Кому ещё, кроме Офиса. Каждое разрешение отдельное, без согласия для Офиса они не действуют. */
export const audiences = {
  experts: { title: "Экспертам и трекерам", about: "Те же сведения, кроме денег и контактов" },
  partners: { title: "Компаниям-партнёрам", about: "Офис сможет включить проект в подборку: название, описание, стадия, пилоты" },
  partnerMoney: { title: "Партнёрам можно показать выручку", about: "Без этой отметки денег в подборке не будет" }
};
export const detailLabels = { problem: "Проблема", solution: "Решение", audience: "Для кого", business: "Бизнес-модель", team: "Команда" };
const noDetails = () => Object.fromEntries(Object.keys(detailLabels).map(key => [key, ""]));
export const noConsent = () => ({ office: false, experts: false, partners: false, partnerMoney: false });
export const readConsent = consent => Object.fromEntries(Object.keys(noConsent()).map(key => [key, consent?.office === true && consent[key] === true]));

const blankUpdate = (projectId, now) => ({
  schemaVersion: 1, projectId, name: "", description: "", industry: [], stage: null, status: null,
  teamSize: null, monthlyRevenue: null, activeUsers: null, payingCustomers: null, pilots: null, investments: null, grants: null,
  needs: [], programs: [], details: noDetails(), contacts: "", sheet: "", applications: [], university: "", notStudent: false, source: "", sections: [], updatedAt: now, consent: noConsent()
});

/** Пустые значения всех полей обновления: ими закрываем то, на что нет разрешения. */
export const emptyUpdate = () => blankUpdate("", "");

/** Общий формат с кабинетом МФТИ. sections: какие группы разрешены, чтобы «не передано» не путалось с «нет данных». Файлов здесь нет никогда. Стадия и отрасль уходят, только если автор их указал. */
export function buildUpdate(profile, { name = "", description = "", details = {}, contacts = "", sheet = "", applications = [] }, { groups, experts = false, partners = false, partnerMoney = false }, now = new Date().toISOString()) {
  const record = latest(profile);
  const all = {
    name, description, industry: profile.industry, stage: record?.stage ?? null, status: record?.status ?? "active",
    ...Object.fromEntries(metrics.map(({ key }) => [key, record?.[key] ?? null])),
    needs: profile.needs.map(key => needLabels[key]), programs: [...new Set([...profile.programs, ...profile.accelerators])],
    details: Object.fromEntries(Object.keys(detailLabels).map(key => [key, details[key] ?? ""])), contacts, sheet, applications,
    university: profile.notStudent ? "" : profile.university, notStudent: profile.notStudent, source: profile.source
  };
  const allowed = Object.fromEntries(groups.flatMap(group => shareGroups[group].keys).map(key => [key, all[key]]));
  return { ...blankUpdate(profile.projectId, now), ...allowed, sections: [...groups], consent: { office: true, experts, partners, partnerMoney: partners && partnerMoney } };
}

/** Отзыв: новая запись без сведений. Прежние записи остаются в истории, кабинет должен смотреть на последнюю. */
export const buildRevocation = (projectId, now = new Date().toISOString()) => blankUpdate(projectId, now);

const listed = value => (value.length ? value.join(", ") : "Не указано");
const updateFields = [
  { key: "name", label: "Название", say: value => value || "Не указано" },
  { key: "description", label: "Описание", say: value => value || "Не указано" },
  { key: "industry", label: "Отрасль", say: listed },
  ...fields,
  { key: "needs", label: "Нужно сейчас", say: listed },
  { key: "programs", label: "Программы", say: listed },
  { key: "details", label: "Суть проекта", say: value => Object.entries(value ?? {}).filter(([, text]) => text).map(([key, text]) => detailLabels[key] + ": " + text).join("\n") || "Не указано" },
  { key: "sheet", label: "Лист проекта", say: value => (value ? (value.length > 160 ? value.slice(0, 160).trimEnd() + "…" : value) : "Нет") },
  { key: "applications", label: "Заявки", say: listed },
  { key: "university", label: "Вуз", say: value => value || "Не указан" },
  { key: "notStudent", label: "Не студент", say: value => (value ? "Да" : "Не отмечено") },
  { key: "source", label: "Откуда узнали", say: value => sources[value] ?? "Не указано" },
  { key: "contacts", label: "Контакты", say: value => value || "Не указаны" }
];

/** Строки сравнения «было / стало» по разрешённым полям и по тем, которые автор перестал передавать. */
export function compareUpdates(before, after, groups) {
  const allowed = new Set(groups.flatMap(group => shareGroups[group].keys));
  return updateFields.flatMap(({ key, label, say }) => {
    const old = before ? say(before[key]) : null;
    const next = allowed.has(key) ? say(after[key]) : "Не передаётся";
    if (!allowed.has(key) && (!before || before[key] === undefined || JSON.stringify(before[key]) === JSON.stringify(blankUpdate("", "")[key]))) return [];
    return [{ key, label, before: old ?? "—", after: next, isChanged: before && allowed.has(key) ? JSON.stringify(before[key]) !== JSON.stringify(after[key]) : old !== next }];
  });
}

/**
 * Стоит ли предложить обновить сведения в МФТИ: только если изменилось существенное.
 * Стадия и статус всегда; число, если появилось, обнулилось или сдвинулось хотя бы на десятую часть.
 */
export function notableChanges(profile) {
  const record = latest(profile);
  if (!record) return [];
  const before = profile.lastSent;
  // Чего автор не передаёт, о том и не напоминаем.
  const allowed = before ? new Set((before.sections ?? []).flatMap(group => shareGroups[group].keys)) : null;
  return compareRecords(before ? { ...before, status: before.status ?? "active" } : null, record).filter(({ key }) => {
    if (allowed && !allowed.has(key)) return false;
    const [old, now] = [before?.[key] ?? null, record[key]];
    if (["stage", "status"].includes(key)) return now !== null && (key !== "status" || before || now !== "active");
    return now !== null && (old === null || (old === 0) !== (now === 0) || Math.abs(now - old) >= Math.abs(old) * .1);
  });
}
/** Отпечаток изменений: отложенное предложение не повторяем, пока цифры те же. */
export const changesMark = changes => changes.map(({ key, after }) => key + ":" + after).join("|");

/** Проверяет чужое обновление перед импортом: { update } или { problem }. Лишние поля отбрасываем. */
export function readUpdate(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return { problem: "Это не обновление проекта." };
  if (data.schemaVersion !== 1) return { problem: "Неизвестная версия формата: " + data.schemaVersion + "." };
  if (typeof data.projectId !== "string" || !data.projectId || data.projectId.length > 100) return { problem: "Нет идентификатора проекта." };
  if (typeof data.updatedAt !== "string" || Number.isNaN(Date.parse(data.updatedAt))) return { problem: "Дата обновления не читается." };
  for (const { key, label } of metrics) if (data[key] !== null && data[key] !== undefined && metricValue(data[key]) === null) return { problem: "«" + label + "»: нужно число от нуля или null." };
  if (data.stage && !Object.hasOwn(stages, data.stage)) return { problem: "Неизвестная стадия: " + data.stage + "." };
  const text = (value, limit) => (typeof value === "string" ? value.slice(0, limit) : "");
  const consent = readConsent(data.consent);
  const base = blankUpdate(data.projectId, new Date(data.updatedAt).toISOString());
  if (!consent.office) return { update: base };
  return { update: { ...base, name: text(data.name, 200), description: text(data.description, 2000), industry: strings(data.industry), stage: data.stage || null,
    status: Object.hasOwn(projectStatuses, data.status ?? "") ? data.status : null, ...Object.fromEntries(metrics.map(({ key }) => [key, metricValue(data[key])])),
    needs: strings(data.needs), programs: strings(data.programs), details: Object.fromEntries(Object.keys(detailLabels).map(key => [key, text(data.details?.[key], 3000)])),
    contacts: text(data.contacts, 500), sheet: text(data.sheet, 8000), applications: strings(data.applications),
    university: text(data.university, 120), notStudent: data.notStudent === true, source: Object.hasOwn(sources, data.source ?? "") ? data.source : "",
    // Обновления без sections: считаем переданным то, что заполнено.
    sections: Array.isArray(data.sections) ? strings(data.sections).filter(key => Object.hasOwn(shareGroups, key)) : Object.keys(shareGroups).filter(key => shareGroups[key].keys.some(name => { const value = data[name]; return Array.isArray(value) ? value.length : value && typeof value === "object" ? Object.values(value).some(Boolean) : value !== null && value !== undefined && value !== ""; })),
    consent } };
}

/** Дописывает обновление в общий журнал. Чужие и прежние записи не меняются. null: журнал не читается, и трогать его нельзя. */
export function appendUpdate(text, update) {
  if (text === null || text === "") return JSON.stringify([update]);
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? JSON.stringify([...list, update]) : null;
  } catch { return null; }
}

/* Связь с фактами */

const monthOf = date => new Date(date + "T12:00:00Z").toLocaleDateString("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" }).replace(" г.", "").replace(/^./u, char => char.toUpperCase());

/** Показатели словами для слайдов и заявок: { results, finance, stage }. Только то, что автор ввёл. */
export function metricFacts(profile) {
  const record = latest(profile);
  if (!record) return { results: "", finance: "", stage: "" };
  const line = (key, title) => (record[key] === null ? [] : [sayMetric(metrics.find(metric => metric.key === key), record[key]) + " — " + title]);
  const byMonth = new Map(series(profile, "monthlyRevenue").filter(({ value }) => value !== null).map(({ date, value }) => [monthOf(date), value]));
  return {
    stage: record.stage ? stages[record.stage] : "",
    results: [...line("payingCustomers", "платящих клиентов"), ...line("activeUsers", "активных пользователей"), ...line("pilots", "пилотов"), ...line("monthlyRevenue", "выручка за месяц")].join("\n"),
    finance: byMonth.size > 1 ? ["Выручка по месяцам", ...[...byMonth].slice(-12).map(([month, value]) => month + " — " + value.toLocaleString("ru-RU") + " ₽")].join("\n") : ""
  };
}

/** Пустые ответы дополняем показателями. То, что автор написал сам, не трогаем. */
export function withMetrics(facts, profile) {
  if (!profile) return facts;
  const own = metricFacts(profile);
  return { ...facts, ...Object.fromEntries(Object.entries(own).filter(([key, text]) => text && !(facts[key] ?? "").trim())) };
}

// Подбор программ знает четыре ступени, профиль шесть.
export const catalogStage = { idea: "idea", prototype: "mvp", mvp: "mvp", pilot: "pilot", sales: "sales", growth: "sales" };
export const catalogStageOf = profile => catalogStage[latest(profile)?.stage] ?? null;

/**
 * Что есть и чего не хватает, чтобы подаваться: { done, total, missing, unconfirmed }.
 * found: поля, которые нашлись в документах, но автор их ещё не подтвердил на «Сверке». Это не пропуск и не готовый ответ.
 */
export function readiness(facts, profile, found = []) {
  const record = latest(profile);
  const needed = [["name", "Название"], ["about", "Краткое описание"], ["problem", "Проблема"], ["solution", "Решение"], ["audience", "Для кого"], ["team", "Команда"], ["ask", "Запрос"]];
  const own = { ...facts, name: (facts.name ?? "").trim() || profile.name };
  const open = needed.filter(([key]) => !(own[key] ?? "").trim()).map(([key, label]) => ({ key, label }));
  const unconfirmed = open.filter(({ key }) => found.includes(key));
  const missing = open.filter(({ key }) => !found.includes(key));
  if (!record?.stage && !(facts.stage ?? "").trim()) missing.push({ key: "record", label: "Стадия" });
  if (!record || metrics.every(({ key }) => record[key] === null)) missing.push({ key: "record", label: "Показатели" });
  if (!profile.industry.length) missing.push({ key: "industry", label: "Отрасль" });
  const total = needed.length + 3;
  return { done: total - missing.length - unconfirmed.length, total, missing, unconfirmed };
}
