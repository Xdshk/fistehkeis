// Расчёты кабинета МФТИ. На входе проекты с лентами обновлений, на выходе числа вместе со списком проектов, из которых они сложились.
// Правила: нет данных это не ноль; достигнутая когда-то стадия и текущая считаются отдельно; у каждой доли есть знаменатель.
import { stages, metrics, projectStatuses, needLabels, sayMetric, shareGroups, emptyUpdate } from "./profile.mjs?v=20261226a";
import { domainLabels } from "./opportunities.mjs?v=20261226a";
import { dayOf } from "./dates.mjs?v=20261226a";

export const stageOrder = Object.keys(stages);
const DAY = 86400000;
export { dayOf };
export const addDays = (date, days) => new Date(Date.parse(dayOf(date) + "T12:00:00Z") + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((Date.parse(dayOf(to) + "T12:00:00Z") - Date.parse(dayOf(from) + "T12:00:00Z")) / DAY);
const monthKey = iso => dayOf(iso).slice(0, 7);
export const monthName = (key, style = "short") => new Date(key + "-15T12:00:00Z").toLocaleDateString("ru-RU", { month: style, ...(style === "long" ? { year: "numeric" } : {}), timeZone: "UTC" }).replace(/\.| г\./gu, "");

/* Согласие. Доступ действует с последнего момента, когда его открыли, и не открывает того, что было раньше. */

const sinceLast = (list, isOpen) => list.slice(list.findLastIndex(item => !isOpen(item)) + 1);
/** Копии обновлений, где видны только разрешённые сейчас группы и только с того дня, как их разрешили в последний раз. Сам журнал не меняется. */
function onlyAllowed(updates, isOpen = (update, group) => update.sections.includes(group)) {
  const blank = emptyUpdate();
  const from = Object.fromEntries(Object.keys(shareGroups).map(group => [group, new Set(sinceLast(updates, update => isOpen(update, group)))]));
  return updates.map(update => {
    const closed = Object.keys(shareGroups).filter(group => !from[group].has(update));
    return closed.length ? { ...update, ...Object.fromEntries(closed.flatMap(group => shareGroups[group].keys).map(key => [key, blank[key]])), sections: update.sections.filter(group => !closed.includes(group)) } : update;
  });
}
/** Проект глазами экспертов или партнёров: своё разрешение, без контактов, деньги только партнёрам и по отдельной отметке. null: показывать нельзя. */
export function viewFor(audience, project) {
  const updates = sinceLast(project.updates, ({ consent }) => consent[audience] === true);
  if (!updates.length) return null;
  return { ...project, founder: "", updates: onlyAllowed(updates, (update, group) => group !== "contacts" && update.sections.includes(group) && (group !== "money" || (audience === "partners" && update.consent.partnerMoney === true))) };
}

/** Вуз берём со слов основателя, если он его передал, иначе из карточки программы. */
const originOf = (project, last) => ({ university: last?.university || (last?.notStudent ? "" : project.university) || "", notStudent: last?.notStudent || (!last?.university && project.notStudent) || false, source: last?.source || project.source || "" });
/** Внешний проект: команда сама указала другой вуз или что она не студенты. Без ответа не угадываем. */
export const isExternal = ({ university, notStudent }) => notStudent || (Boolean(university) && !/мфти|физтех/iu.test(university));

/** Журнал и карточки программы складываются в проекты. Повтор той же записи не считается дважды. */
export function buildProjects(cards, updates) {
  const byId = new Map(cards.map(card => [card.id, { ...card, updates: [...(card.updates ?? [])] }]));
  for (const update of updates) {
    if (!byId.has(update.projectId)) byId.set(update.projectId, { id: update.projectId, origin: "founder", cohortId: null, updates: [], createdAt: dayOf(update.updatedAt) });
    const card = byId.get(update.projectId);
    if (card.origin === "founder" && dayOf(update.updatedAt) < card.createdAt) card.createdAt = dayOf(update.updatedAt);
    byId.get(update.projectId).updates.push(update);
  }
  return [...byId.values()].map(project => {
    const seen = new Set();
    // Отзыв и обновление с одинаковым временем: действует отзыв.
    const mark = ({ updatedAt, consent }) => updatedAt + (consent.office ? "" : " отзыв");
    const all = project.updates.filter(update => !seen.has(mark(update)) && seen.add(mark(update))).sort((a, b) => mark(a).localeCompare(mark(b)));
    const name = [...all].reverse().find(update => update.name)?.name || project.name || "Проект без названия";
    const last = all.at(-1);
    // После отзыва прежние сведения не показываем и не считаем. Новое согласие их не возвращает. Название остаётся: по нему видно, кто отозвал.
    const isRevoked = Boolean(last && !last.consent.office);
    const revocations = all.filter(({ consent }) => !consent.office).map(({ updatedAt }) => dayOf(updatedAt));
    const updates = onlyAllowed(sinceLast(all, ({ consent }) => consent.office));
    return { ...project, name, isRevoked, revokedAt: isRevoked ? dayOf(last.updatedAt) : null, revocations, updates, ...originOf(project, updates.at(-1)) };
  });
}

/** Последнее подтверждённое основателем состояние на дату. null: сведений ещё не было. */
export const stateAt = (project, date) => project.updates.findLast(({ updatedAt }) => dayOf(updatedAt) <= date) ?? null;
/** Последнее известное значение поля: автор мог передать его раньше, а в свежем обновлении пропустить. */
export function lastKnown(project, key, date) {
  const update = project.updates.findLast(item => dayOf(item.updatedAt) <= date && item[key] !== null && item[key] !== undefined);
  return update ? { value: update[key], at: dayOf(update.updatedAt) } : null;
}
export const isStale = (project, date, days) => { const state = stateAt(project, date); return dayOf(project.createdAt) <= date && state?.status !== "closed" && !project.isRevoked && (!state || daysBetween(state.updatedAt, date) > days); };

const firstWhen = (project, date, test) => { const found = project.updates.find(update => dayOf(update.updatedAt) <= date && test(update)); return found ? dayOf(found.updatedAt) : null; };
/** Когда впервые случилось. Это факт из истории, он не пропадает, если проект потом откатился. */
export const milestones = {
  mvp: { label: "Создан MVP", not: ({ stage }) => stage !== null, at: (project, date) => firstWhen(project, date, ({ stage }) => stage && stageOrder.indexOf(stage) >= stageOrder.indexOf("mvp")) },
  pilot: { label: "Первый пилот", not: ({ stage, pilots }) => pilots === 0 || (stage !== null && pilots === null), at: (project, date) => firstWhen(project, date, ({ stage, pilots }) => stage === "pilot" || pilots > 0) },
  sale: { label: "Первая продажа", not: ({ monthlyRevenue, payingCustomers }) => monthlyRevenue === 0 || payingCustomers === 0, at: (project, date) => firstWhen(project, date, ({ monthlyRevenue, payingCustomers }) => monthlyRevenue > 0 || payingCustomers > 0) },
  grant: { label: "Получен грант", not: ({ grants }) => grants === 0, at: (project, date) => firstWhen(project, date, ({ grants }) => grants > 0) },
  investment: { label: "Получены инвестиции", not: ({ investments }) => investments === 0, at: (project, date) => firstWhen(project, date, ({ investments }) => investments > 0) }
};

/**
 * Событие случилось в этот срок. Нужно более раннее обновление, где его ещё не было:
 * если первая же запись сообщает о продажах, мы не знаем, когда они начались.
 */
export function happened(project, key, from, to) {
  const at = milestones[key].at(project, to);
  return at && at >= from && project.updates.some(update => dayOf(update.updatedAt) <= at && milestones[key].not(update) && !(milestones[key].at({ updates: [update] }, at))) ? at : null;
}

/** Выручка по месяцам: берём последнее значение месяца. Месяцы без данных не заполняем. */
export function revenueByMonth(project, date) {
  const months = new Map();
  for (const { updatedAt, monthlyRevenue } of project.updates) if (dayOf(updatedAt) <= date && monthlyRevenue !== null) months.set(monthKey(updatedAt), monthlyRevenue);
  return months;
}
const nextMonth = key => { const [year, month] = key.split("-").map(Number); return month === 12 ? year + 1 + "-01" : year + "-" + String(month + 1).padStart(2, "0"); };
/** Регулярная выручка: три последних месяца с данными идут подряд, и в каждом больше нуля. */
export function hasRegularRevenue(project, date) {
  const last = [...revenueByMonth(project, date)].slice(-3);
  return last.length === 3 && last.every(([, value]) => value > 0) && nextMonth(last[0][0]) === last[1][0] && nextMonth(last[1][0]) === last[2][0];
}

/* Период и фильтры */

export const periods = { 12: "12 месяцев", 6: "6 месяцев", 3: "3 месяца" };
export function periodOf(value, today) {
  const year = /^y(\d{4})$/u.exec(value ?? "")?.[1];
  const to = year && year + "-12-31" < today ? year + "-12-31" : today;
  const count = year ? Number(to.slice(5, 7)) : Object.hasOwn(periods, value ?? "") ? Number(value) : 12;
  const months = [monthKey(to)];
  while (months.length < count) { const [y, m] = months[0].split("-").map(Number); months.unshift(m === 1 ? y - 1 + "-12" : y + "-" + String(m - 1).padStart(2, "0")); }
  return { from: months[0] + "-01", to, months, label: year ? year + " год" : periods[count] };
}

export const searchText = (project, state) => [project.name, project.founder, state?.description, ...(state?.industry ?? []), ...(state?.needs ?? []), ...Object.values(state?.details ?? {})].filter(Boolean).join(" ").toLowerCase();

/** Все условия действуют вместе. base: { cohorts, care, requests }, date: на какую дату смотрим. */
export function matches(project, filters, base, date) {
  const cohort = base.cohorts.find(({ id }) => id === project.cohortId);
  const state = stateAt(project, date);
  const care = base.care[project.id] ?? {};
  if (!filters.archived !== !care.archived) return false;
  if (filters.program && cohort?.program !== filters.program) return false;
  if (filters.year && String(cohort?.year ?? "") !== String(filters.year)) return false;
  if (filters.cohort && project.cohortId !== filters.cohort) return false;
  if (filters.industry && !(state?.industry ?? []).includes(domainLabels[filters.industry] ?? filters.industry)) return false;
  if (filters.stage && state?.stage !== filters.stage) return false;
  if (filters.status && state?.status !== filters.status) return false;
  if (filters.university && project.university !== filters.university) return false;
  if (filters.tracker && (filters.tracker === "none" ? care.trackerId : care.trackerId !== filters.tracker)) return false;
  if (filters.need && !(state?.needs ?? []).includes(needLabels[filters.need])) return false;
  if (filters.mark && !kpiOf(filters.mark)?.test(project, date, base)) return false;
  return !filters.q || filters.q.toLowerCase().split(/\s+/u).filter(Boolean).every(word => searchText(project, state).includes(word));
}

/* Показатели обзора */

const isOpen = request => !["solved", "closed"].includes(request.status);
const known = (project, date, key) => lastKnown(project, key, date);
// Без sum показатель это число проектов. С sum: сумма по проектам, где значение известно.
export const kpis = [
  { key: "all", label: "Проекты", about: "Все проекты, о которых есть запись на эту дату.", test: (project, date) => dayOf(project.createdAt) <= date || project.updates.some(({ updatedAt }) => dayOf(updatedAt) <= date) },
  { key: "active", label: "Развиваются", about: "Основатель подтвердил статус «Развивается» в последнем обновлении.", test: (project, date) => stateAt(project, date)?.status === "active" },
  { key: "idea", label: "На стадии идеи", about: "Текущая стадия по последнему обновлению.", test: (project, date) => stateAt(project, date)?.stage === "idea" },
  { key: "mvp", label: "На стадии MVP", about: "Текущая стадия по последнему обновлению. Прототипы сюда не входят.", test: (project, date) => stateAt(project, date)?.stage === "mvp" },
  { key: "pilots", label: "Действующие пилоты", about: "Сумма пилотов по последним обновлениям незакрытых проектов.", sum: "pilots", test: (project, date) => stateAt(project, date)?.status !== "closed" && known(project, date, "pilots")?.value > 0 },
  { key: "sale", label: "Была первая продажа", about: "Хотя бы раз были выручка или платящий клиент, даже если сейчас продаж нет.", test: (project, date) => Boolean(milestones.sale.at(project, date)) },
  { key: "regular", label: "Регулярная выручка", about: "Выручка больше нуля три месяца подряд, по последним трём месяцам с данными.", test: hasRegularRevenue },
  { key: "revenue", label: "Выручка в месяц", unit: "₽", about: "Сумма последних известных значений за месяц. Закрытые проекты не входят.", sum: "monthlyRevenue", test: (project, date) => stateAt(project, date)?.status !== "closed" && known(project, date, "monthlyRevenue")?.value > 0 },
  { key: "investments", label: "Инвестиции", unit: "₽", about: "Накопленная сумма по словам основателей. Гранты не входят.", sum: "investments", test: (project, date) => known(project, date, "investments")?.value > 0 },
  { key: "grants", label: "Гранты", unit: "₽", about: "Накопленная сумма по словам основателей. Инвестиции не входят.", sum: "grants", test: (project, date) => known(project, date, "grants")?.value > 0 },
  { key: "support", label: "Просят помощи", about: "Есть обращение, которое ещё не решено.", isCurrent: true, test: (project, date, base) => base.requests.some(request => request.projectId === project.id && isOpen(request)) },
  { key: "stale", label: "Не обновлялись 30 дней", about: "Последнее обновление старше 30 дней или его не было. Это не значит, что проект закрылся.", test: (project, date) => isStale(project, date, 30) }
];
const extraMarks = [
  { key: "stale60", label: "Не обновлялись 60 дней", test: (project, date) => isStale(project, date, 60) },
  { key: "pilotEver", label: "Был пилот", test: (project, date) => Boolean(milestones.pilot.at(project, date)) },
  { key: "mvpEver", label: "Дошли до MVP", test: (project, date) => Boolean(milestones.mvp.at(project, date)) },
  { key: "partnerOk", label: "Согласны на показ партнёрам", test: (project, date) => Boolean(stateAt(project, date)?.consent.partners) }
];
export const kpiOf = key => [...kpis, ...extraMarks].find(kpi => kpi.key === key);

export function measure(kpi, projects, date, base) {
  const ids = projects.filter(project => kpi.test(project, date, base)).map(({ id }) => id);
  if (!kpi.sum) return { value: ids.length, ids };
  const pool = projects.filter(project => stateAt(project, date)?.status !== "closed" || !["pilots", "monthlyRevenue"].includes(kpi.sum));
  const values = pool.map(project => known(project, date, kpi.sum)).filter(Boolean);
  // Никто не сообщил: это «нет данных», а не ноль.
  return { value: values.length ? values.reduce((sum, { value }) => sum + value, 0) : null, ids, known: values.length, base: pool.length };
}

/** Значение на конец периода и изменение с его начала. Очереди (обращения) истории не имеют, для них изменения нет. */
export function dashboard(projects, period, base) {
  const before = addDays(period.from, -1);
  return kpis.map(kpi => {
    const now = measure(kpi, projects, period.to, base);
    const was = kpi.isCurrent ? null : measure(kpi, projects, before, base);
    return { ...kpi, ...now, change: was && was.value !== null && now.value !== null ? now.value - was.value : null };
  });
}

/* Ряды для графиков */

const group = (projects, keyOf) => { const map = new Map(); for (const project of projects) for (const key of [keyOf(project)].flat()) map.set(key, [...(map.get(key) ?? []), project.id]); return map; };

export function stageSplit(projects, date) {
  const map = group(projects, project => stateAt(project, date)?.stage ?? "unknown");
  return [...stageOrder, "unknown"].filter(key => key !== "unknown" || map.has(key)).map(key => ({ key, label: stages[key] ?? "Стадия неизвестна", ids: map.get(key) ?? [] }));
}
export function industrySplit(projects, date) {
  const map = group(projects, project => (stateAt(project, date)?.industry.length ? stateAt(project, date).industry : ["Не указана"]));
  return [...map].map(([label, ids]) => ({ key: Object.keys(domainLabels).find(key => domainLabels[key] === label) ?? label, label, ids })).sort((a, b) => b.ids.length - a.ids.length || a.label.localeCompare(b.label));
}
/** Кто хотя бы раз дошёл до этапа. Доли от всех проектов: этапы не обязаны быть вложены, продажи бывают без пилота. */
export function reachedFunnel(projects, date, base) {
  return [["all", "Все проекты"], ["mvpEver", "Дошли до MVP"], ["pilotEver", "Был пилот"], ["sale", "Была продажа"], ["regular", "Регулярная выручка"]].map(([key, label]) => ({ key, label, ids: projects.filter(project => kpiOf(key).test(project, date, base)).map(({ id }) => id) }));
}
export const revenueSeries = (projects, period) => period.months.map(month => {
  const values = projects.map(project => [project.id, revenueByMonth(project, period.to).get(month)]).filter(([, value]) => value !== undefined);
  return { month, value: values.length ? values.reduce((sum, [, value]) => sum + value, 0) : null, known: values.length, ids: values.filter(([, value]) => value > 0).map(([id]) => id) };
});
export const transitionSeries = (projects, period) => period.months.map(month => ({ month, ...Object.fromEntries(["pilot", "sale"].map(key => [key, projects.filter(project => { const at = milestones[key].at(project, period.to); return at && monthKey(at) === month; }).map(({ id }) => id)])) }));
export const activitySeries = (projects, period) => period.months.map(month => {
  const existing = projects.filter(project => monthKey(project.createdAt) <= month);
  return { month, base: existing.length, ids: existing.filter(project => project.updates.some(({ updatedAt }) => monthKey(updatedAt) === month && dayOf(updatedAt) <= period.to)).map(({ id }) => id) };
});

/* Что требует внимания */

export const eventKinds = {
  request: { title: "Просят помощи", priority: 0, action: "Назначьте ответственного и ответьте команде", main: "answer" },
  expert: { title: "Ищут эксперта", priority: 0, action: "Подберите эксперта по компетенции", main: "answer" },
  task: { title: "Просроченные задачи", priority: 0, action: "Выполните задачу или перенесите срок", main: "task" },
  meeting: { title: "Контрольные встречи", priority: 0, action: "Подготовьтесь к встрече или перенесите её", main: "meeting" },
  match: { title: "Есть запрос компании", priority: 1, action: "Проверьте условия и включите проект в подборку", main: "partner" },
  stopped: { title: "Остановились", priority: 1, action: "Узнайте причину и нужна ли помощь", main: "message" },
  revoked: { title: "Отозвали согласие", priority: 1, action: "Не используйте прежние сведения, при необходимости спросите команду", main: "open" },
  sale: { title: "Первая продажа", priority: 1, action: "Предложите программу для роста", main: "program" },
  pilot: { title: "Первый пилот", priority: 1, action: "Узнайте условия пилота и предложите эксперта", main: "pickExpert" },
  stale: { title: "Нет обновлений 90 дней", priority: 1, action: "Попросите обновить сведения", main: "message" },
  update: { title: "Обновили сведения", priority: 2, action: "Посмотрите, что изменилось", main: "open" }
};
export const priorities = ["Срочно", "Важно", "К сведению"];

/**
 * Поводы собираются из ленты, обращений, задач и запросов компаний. id это основание события: новое основание даёт новый id.
 * Обработанные (base.queue с doneAt) пропускаем, isDone вернёт только их.
 */
export function attention(projects, base, today, isDone = false) {
  const items = [];
  const marks = new Map((base.queue ?? []).map(mark => [mark.id, mark]));
  const push = (project, kind, ground, at, text, extra = {}) => {
    const id = [kind, project.id, ground].join(":");
    const mark = marks.get(id);
    if (Boolean(mark?.doneAt) !== isDone) return;
    items.push({ id, projectId: project.id, name: project.name, kind, priority: kind === "meeting" && at > today ? 1 : eventKinds[kind].priority, at, text, action: eventKinds[kind].action, doneAt: mark?.doneAt ?? null, ownerId: mark?.assigneeId || extra.ownerId || base.care[project.id]?.trackerId || null, ...extra.refs });
  };
  const month = addDays(today, -30);
  for (const project of projects) {
    const state = stateAt(project, today);
    const care = base.care[project.id] ?? {};
    for (const request of base.requests.filter(item => item.projectId === project.id && item.status === "new")) push(project, request.category === "expert" ? "expert" : "request", request.id, dayOf(request.createdAt), request.category === "expert" ? "Просит подобрать эксперта" : "Просит помощи: " + request.categoryLabel.toLowerCase(), { ownerId: request.assigneeId, refs: { requestId: request.id } });
    for (const task of base.tasks.filter(item => item.projectId === project.id && !item.done && item.due && item.due < today)) push(project, "task", task.id + ":" + task.due, task.due, "Просрочена задача: " + task.title, { refs: { taskId: task.id } });
    if (care.nextContact && state?.status !== "closed" && daysBetween(today, care.nextContact) <= 3) push(project, "meeting", care.nextContact, care.nextContact, care.nextContact < today ? "Встреча была назначена, а итога нет" : care.nextContact === today ? "Встреча сегодня" : "Скоро встреча");
    if (project.isRevoked) { if (project.revokedAt >= month) push(project, "revoked", project.revokedAt, project.revokedAt, "Основатель отозвал согласие на передачу данных"); continue; }
    const live = project.updates.findLast(({ isLive }) => isLive);
    if (live && daysBetween(live.updatedAt, today) <= 7) push(project, "update", live.updatedAt, dayOf(live.updatedAt), "Основатель обновил данные" + changesText(project, live));
    const previous = project.updates.at(-2);
    if (state && previous && state.status !== previous.status && ["paused", "closed"].includes(state.status) && dayOf(state.updatedAt) >= month) push(project, "stopped", state.updatedAt, dayOf(state.updatedAt), state.status === "paused" ? "Команда приостановила работу" : "Команда сообщила о закрытии");
    for (const kind of ["sale", "pilot"]) { const at = happened(project, kind, month, today); if (at) push(project, kind, at, at, kind === "sale" ? "Появились первые продажи" : "Начался первый пилот"); }
    if (isStale(project, today, 90)) push(project, "stale", state?.updatedAt ?? "нет", state ? dayOf(state.updatedAt) : dayOf(project.createdAt), state ? "Нет обновлений " + dayWord(daysBetween(state.updatedAt, today)) : "Ещё не присылал данных");
  }
  // Запрос компании: показываем только тех, кто подошёл по отрасли, стадии и словам запроса и сам разрешил показ.
  for (const request of (base.partners ?? []).filter(({ status }) => ["new", "select"].includes(status))) for (const { project } of matchPartner(request, projects, today).rows.filter(({ met, found }) => found && met.length >= 4).slice(0, 3)) if (!request.picked.includes(project.id)) push(project, "match", request.id, dayOf(request.createdAt), "Подходит под запрос: " + request.company, { ownerId: request.ownerId, refs: { partnerId: request.id } });
  return items.sort((a, b) => a.priority - b.priority || Object.keys(eventKinds).indexOf(a.kind) - Object.keys(eventKinds).indexOf(b.kind) || (["stale", "request", "expert", "task", "meeting"].includes(a.kind) ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at)) || a.name.localeCompare(b.name, "ru"));
}
export function changesText(project, update) {
  const before = project.updates[project.updates.indexOf(update) - 1];
  if (!before) return "";
  const parts = [...(before.stage !== update.stage && update.stage ? ["стадия " + (stages[before.stage] ?? "не указана") + " → " + stages[update.stage]] : []),
    ...metrics.filter(({ key }) => update[key] !== null && before[key] !== update[key]).map(metric => metric.label.toLowerCase() + " " + sayMetric(metric, before[metric.key]).toLowerCase() + " → " + sayMetric(metric, update[metric.key]))];
  return parts.length ? ": " + parts.slice(0, 3).join(", ") : "";
}

/* Выпускники */

export const checkpoints = [30, 60, 90, 180, 365];
const WINDOW = 15;
/**
 * Что известно о проекте на контрольный день после программы. Ответом считаем обновление в пределах 15 дней от него.
 * future: день ещё не настал. waiting: настал, окно ещё открыто. silent: ответа не было, судьба неизвестна. late: ответил позже окна.
 */
export function checkpointOf(project, cohort, days, today) {
  if (!project.part?.finished || !cohort?.finishedAt) return { state: "none" };
  const due = addDays(cohort.finishedAt, days);
  const answer = project.updates.findLast(({ updatedAt }) => dayOf(updatedAt) <= today && Math.abs(daysBetween(due, updatedAt)) <= WINDOW);
  if (answer) return { state: "answered", status: answer.status, due, at: dayOf(answer.updatedAt) };
  if (due > today) return { state: "future", due };
  if (daysBetween(due, today) <= WINDOW) return { state: "waiting", due };
  const late = project.updates.find(({ updatedAt }) => dayOf(updatedAt) > addDays(due, WINDOW));
  return late ? { state: "late", due, at: dayOf(late.updatedAt) } : { state: "silent", due };
}

/** Сводка срока по выпускникам. Доля работающих считается только от ответивших. */
export function checkpointSummary(projects, cohorts, days, today) {
  const rows = projects.filter(({ part }) => part?.finished).map(project => ({ id: project.id, ...checkpointOf(project, cohorts.find(({ id }) => id === project.cohortId), days, today) }));
  const due = rows.filter(({ state }) => !["none", "future"].includes(state) );
  const answered = due.filter(({ state }) => state === "answered");
  const ids = list => list.map(({ id }) => id);
  return { days, notYet: ids(rows.filter(({ state }) => state === "future")), due: ids(due), answered: ids(answered), active: ids(answered.filter(({ status }) => status === "active")) };
}

const dayWord = days => days + " " + ({ one: "день", few: "дня" }[new Intl.PluralRules("ru").select(days)] ?? "дней");
export function reminderText(project, cohort, today) {
  const passed = cohort?.finishedAt ? daysBetween(cohort.finishedAt, today) : null;
  return "Привет! " + (passed > 0 ? "Прошло " + dayWord(passed) + " после завершения программы «" + cohort.program + "». " : "") +
    "Обнови несколько показателей проекта «" + project.name + "», чтобы получить актуальную подборку программ и возможностей для развития. Это займёт пару минут: раздел «Мой проект», кнопка «Обновить показатели».";
}

/* Программы и потоки */

/** Путь потока. base: от какого числа считается доля, он всегда на экране. */
export function cohortFunnel(cohort, projects, today) {
  const own = projects.filter(({ cohortId }) => cohortId === cohort.id);
  const where = test => own.filter(test).map(({ id }) => id);
  const started = where(({ part }) => part.started);
  const finished = where(({ part }) => part.finished);
  const ever = key => own.filter(({ part }) => part.started).filter(project => milestones[key].at(project, today));
  const reached = (key, label) => { const list = ever(key); const before = list.filter(project => milestones[key].at(project, today) < cohort.startedAt).length; return { key, label, count: list.length, ids: list.map(({ id }) => id), base: started.length, baseLabel: "начавших", note: before ? "у " + before + " было ещё до программы" : "" }; };
  const steps = [
    { key: "applied", label: "Подано заявок", count: cohort.applied ?? null, ids: null, base: null, note: cohort.applied === null || cohort.applied === undefined ? "нет данных" : "заявки, а не проекты" },
    { key: "selected", label: "Прошли отбор", count: own.length, ids: own.map(({ id }) => id), base: cohort.applied ?? null, baseLabel: "заявок" },
    { key: "started", label: "Начали обучение", count: started.length, ids: started, base: own.length, baseLabel: "отобранных" },
    { key: "finished", label: "Завершили программу", count: finished.length, ids: finished, base: started.length, baseLabel: "начавших" },
    { key: "demo", label: "Вышли на демо-день", count: where(({ part }) => part.demoDay).length, ids: where(({ part }) => part.demoDay), base: started.length, baseLabel: "начавших" },
    reached("mvp", "Дошли до MVP"), reached("pilot", "Запустили пилот"), reached("sale", "Получили первую продажу"), reached("investment", "Получили инвестиции")
  ];
  const later = [[90, "3 месяца"], [180, "6 месяцев"], [365, "12 месяцев"]].map(([days, label]) => ({ label, ...checkpointSummary(own, [cohort], days, today) }));
  return { steps, later };
}
export const share = (count, base) => (base ? Math.round(count / base * 100) + "%" : "—");

/* Лента карточки */

export function projectHistory(project, cohort, care, today) {
  const events = [];
  const add = (at, title, detail = "", by = "founder") => at && events.push({ at: dayOf(at), title, detail, by });
  if (cohort && project.part) {
    add(project.part.appliedAt, "Подана заявка", cohort.program, "program");
    add(cohort.selectedAt, "Пройден отбор", cohort.title, "program");
    if (project.part.started) add(cohort.startedAt, "Старт программы", cohort.title, "program");
    if (project.part.demoDay) add(cohort.demoDayAt, "Участие в демо-дне", cohort.title, "program");
    if (project.part.finished) add(cohort.finishedAt, "Программа завершена", cohort.title, "program");
  }
  for (const { label, at } of Object.values(milestones)) add(at(project, today), label);
  project.updates.forEach((update, index) => add(update.updatedAt, index ? "Обновление показателей" : project.revocations?.length ? "Согласие дано заново" : "Первые данные от основателя", changesText(project, update).replace(/^: /u, "") || (index ? "Без изменений" : "")));
  for (const at of project.revocations ?? []) add(at, "Согласие на передачу данных отозвано");
  for (const mark of care?.stageMarks ?? []) add(mark.at, "Сотрудник отметил стадию «" + (stages[mark.stage] ?? mark.stage) + "»", mark.reason, "staff");
  return events.map((event, index) => ({ ...event, index })).sort((a, b) => b.at.localeCompare(a.at) || b.index - a.index);
}

/* Подбор для партнёра */

// Общие глаголы и слова есть в любом описании и ничего не говорят о технологии.
const common = /^(провер|наход|найт|помога|показ|проблем|предупрежд|меньше|работ|испол|получ|делает|нужн)/u;
const words = text => [...new Set((String(text ?? "").toLowerCase().match(/[a-zа-яё]{4,}/gu) ?? []).filter(word => !stop.has(word) && !common.test(word)).map(word => word.slice(0, Math.max(4, word.length - 3))))];
const stop = new Set(["нужно", "нужен", "решение", "система", "проект", "работа", "данные", "данных", "сервис", "который", "которые", "также", "чтобы", "через", "можно", "компании", "компания", "технология", "своих", "наших"]);

/** Прозрачные правила без баллов: что выполнено, что нет, что спросить. Без согласия на показ партнёрам проект не попадает в список. */
export function matchPartner(request, projects, today) {
  const wanted = words(request.technology + " " + request.task);
  const rows = projects.flatMap(own => {
    const project = viewFor("partners", own) ?? own;
    const state = stateAt(project, today);
    if (!state || state.status !== "active") return [];
    // Отрасль сравниваем отдельно, иначе её название совпадало бы само с собой.
    const text = [project.name, state.description, ...Object.values(state.details)].join(" ").toLowerCase();
    const found = wanted.filter(word => text.includes(word));
    const isIndustry = !request.industry || state.industry.includes(domainLabels[request.industry]);
    if (!isIndustry && !found.length) return [];
    const met = [], ask = [];
    (isIndustry ? met : ask).push(isIndustry ? (request.industry ? "Отрасль: " + domainLabels[request.industry] : "Отрасль подходит любая") : "Другая отрасль: " + (state.industry.join(", ") || "не указана"));
    if (found.length) met.push("В описании есть слова из запроса: " + [...new Set(found.map(word => (text.match(new RegExp(word + "[a-zа-яё]*", "u")) ?? [word])[0]))].slice(0, 4).join(", "));
    else ask.push("Технология: в описании нет слов из запроса, уточните у команды");
    const isStage = !request.stages?.length || request.stages.includes(state.stage);
    if (state.stage) (isStage ? met : ask).push(isStage ? "Стадия: " + stages[state.stage] : "Стадия " + stages[state.stage] + ", а в запросе " + request.stages.map(key => stages[key]).join(", "));
    else ask.push("Стадия не указана");
    const pilot = milestones.pilot.at(project, today);
    (pilot ? met : ask).push(pilot ? "Опыт пилотов: первый с " + pilot.slice(5, 7) + "." + pilot.slice(0, 4) : lastKnown(project, "pilots", today) ? "Пилотов ещё не было" : "Про пилоты данных нет");
    const wants = state.needs.some(need => [needLabels.clients, needLabels.contacts].includes(need));
    (wants ? met : ask).push(wants ? "Команда ищет клиентов или партнёров" : "Готовность к пилоту: команда о ней не писала");
    if (request.pilot) ask.push("Требования к пилоту: " + request.pilot);
    if (isStale(project, today, 60)) ask.push("Данные старше 60 дней, сначала подтвердите их");
    return [{ project: own, state, met, ask, found: found.length, hasConsent: state.consent.partners }];
  }).sort((a, b) => b.met.length - a.met.length || b.found - a.found || a.project.name.localeCompare(b.project.name));
  return { rows: rows.filter(({ hasConsent }) => hasConsent), hidden: rows.filter(({ hasConsent }) => !hasConsent).length };
}

/** Что можно отдать наружу. Контактов здесь нет никогда, выручка только с отдельного разрешения. */
export function partnerCard(own, today) {
  const project = viewFor("partners", own);
  const state = project && stateAt(project, today);
  if (!state) return null;
  const pilot = milestones.pilot.at(project, today);
  return { name: project.name, description: state.description, industry: state.industry.join(", "), stage: stages[state.stage] ?? "Не указана", pilots: pilot ? "Был пилот" : lastKnown(project, "pilots", today) ? "Пилотов не было" : "Нет данных",
    solution: state.sections.includes("details") ? state.details.solution : "", revenue: lastKnown(project, "monthlyRevenue", today)?.value ?? null, checkedAt: dayOf(state.updatedAt) };
}

/** Что можно показать эксперту: то же, что Офису, но без денег и контактов. null: команда не разрешала. */
export function expertCard(own, today) {
  const state = stateAt(viewFor("experts", own) ?? { updates: [] }, today);
  return state && { name: own.name, description: state.description, industry: state.industry.join(", "), stage: stages[state.stage] ?? "Не указана", problem: state.details.problem, solution: state.details.solution, needs: state.needs.join(", "),
    facts: metrics.filter(({ key }) => shareGroups.growth.keys.includes(key) && state[key] !== null).map(metric => metric.label + ": " + sayMetric(metric, state[metric.key])), checkedAt: dayOf(state.updatedAt) };
}

/* Обращения и эксперты */

export const requestCategories = {
  clients: { label: "Первые клиенты", skills: ["Продажи", "Маркетинг"] }, investments: { label: "Инвестиции", skills: ["Инвестиции", "Финансовое моделирование"] },
  team: { label: "Люди в команду", skills: ["Разработка"] }, expert: { label: "Нужен эксперт", skills: [] }, grant: { label: "Помощь с грантом", skills: ["Финансовое моделирование"] },
  pilot: { label: "Корпоративный пилот", skills: ["Продажи", "Производство"] }, legal: { label: "Юридический вопрос", skills: ["Интеллектуальная собственность"] }, pitch: { label: "Подготовка к питчу", skills: ["Инвестиции", "Маркетинг"] }
};
export const requestStatuses = { new: "Новый", work: "В работе", clarify: "Нужно уточнение", solved: "Решён", closed: "Закрыт" };
export const skills = ["Продажи", "Финансовое моделирование", "Маркетинг", "Интеллектуальная собственность", "Разработка", "Искусственный интеллект", "Производство", "Инвестиции"];

export function matchExperts(request, project, experts, loadOf, today) {
  const wanted = requestCategories[request.category]?.skills ?? [];
  const industry = project ? stateAt(project, today)?.industry ?? [] : [];
  return experts.filter(({ isArchived }) => !isArchived).map(expert => {
    const bySkill = expert.skills.filter(skill => wanted.includes(skill));
    const byIndustry = expert.industries.filter(item => industry.includes(item));
    return { expert, load: loadOf(expert.id), reasons: [...(bySkill.length ? ["Компетенция: " + bySkill.join(", ")] : []), ...(byIndustry.length ? ["Отрасль: " + byIndustry.join(", ")] : []), ...(expert.isAvailable ? ["Сейчас доступен"] : [])], score: bySkill.length * 2 + byIndustry.length + (expert.isAvailable ? 1 : 0) };
  }).filter(({ reasons, expert }) => reasons.length > (expert.isAvailable ? 1 : 0)).sort((a, b) => b.score - a.score || a.load - b.load);
}

export { projectStatuses };
