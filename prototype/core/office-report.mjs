// Отчёт собирается один раз, а экран, XLSX, CSV и PDF показывают одно и то же.
import { stages, projectStatuses, sayMetric, metrics } from "./profile.mjs?v=20261226a";
import { domainLabels } from "./opportunities.mjs?v=20261226a";
import { stateAt, lastKnown, matches, dashboard, stageSplit, revenueSeries, transitionSeries, activitySeries, milestones, cohortFunnel, share, checkpoints, checkpointSummary, monthName, dayOf, periods } from "./office-model.mjs?v=20261226a";
import { buildXlsx, buildCsv } from "./xlsx.mjs?v=20261226a";

export const reportKinds = {
  all: "Все стартапы", program: "Программа", cohort: "Поток", graduates: "Выпускники", pilots: "Пилоты", funding: "Привлечённое финансирование"
};
const filterLabels = { program: "Программа", year: "Год потока", cohort: "Поток", industry: "Отрасль", stage: "Стадия", status: "Статус", university: "Университет", tracker: "Трекер", need: "Потребность", mark: "Показатель", q: "Поиск" };
export function describeFilters(filters, base) {
  const names = { cohort: id => base.cohorts.find(item => item.id === id)?.title, industry: key => domainLabels[key], stage: key => stages[key], status: key => projectStatuses[key], tracker: id => (id === "none" ? "не назначен" : base.experts.find(item => item.id === id)?.name) };
  return Object.entries(filterLabels).filter(([key]) => filters[key]).map(([key, label]) => label + ": " + (names[key]?.(filters[key]) ?? filters[key]));
}

export const projectColumns = [
  { key: "name", label: "Название", width: 24 }, { key: "description", label: "Описание", width: 46 }, { key: "industry", label: "Отрасль", width: 26 }, { key: "founder", label: "Основатель", width: 16 },
  { key: "program", label: "Программа", width: 16 }, { key: "cohort", label: "Поток", width: 30 }, { key: "stage", label: "Стадия", width: 12 }, { key: "status", label: "Статус", width: 14 },
  { key: "monthlyRevenue", label: "Выручка, ₽ в месяц", width: 16, isNumber: true }, { key: "payingCustomers", label: "Клиенты", width: 10, isNumber: true }, { key: "pilots", label: "Пилоты", width: 10, isNumber: true },
  { key: "investments", label: "Инвестиции, ₽", width: 15, isNumber: true }, { key: "grants", label: "Гранты, ₽", width: 14, isNumber: true }, { key: "request", label: "Запрос", width: 30 }, { key: "tracker", label: "Трекер", width: 18 }, { key: "updatedAt", label: "Обновлён", width: 13 }
];
/** Одна строка реестра. Числа остаются числами, «нет данных» это null. */
export function projectRow(project, base, date) {
  const state = stateAt(project, date);
  const cohort = base.cohorts.find(({ id }) => id === project.cohortId);
  const request = base.requests.find(item => item.projectId === project.id && !["solved", "closed"].includes(item.status));
  return { id: project.id, name: project.name, description: state?.description ?? "", industry: state?.industry.join(", ") ?? "", founder: project.founder ?? "", program: cohort?.program ?? "", cohort: cohort?.title ?? "", stage: stages[state?.stage] ?? "",
    status: project.isRevoked ? "Согласие отозвано" : projectStatuses[state?.status] ?? "Нет данных", ...Object.fromEntries(["monthlyRevenue", "payingCustomers", "pilots", "investments", "grants"].map(key => [key, lastKnown(project, key, date)?.value ?? null])),
    request: project.isRevoked ? "" : request?.text ?? state?.needs.join(", ") ?? "", tracker: base.experts.find(({ id }) => id === base.care[project.id]?.trackerId)?.name ?? "", updatedAt: state ? dayOf(state.updatedAt) : "" };
}

const chart = (type, heading, unit, labels, series) => ({ type, title: heading, heading, unit, labels, series, accent: -1, axisX: "", axisY: "", calc: null });

export function buildReport(kind, filters, period, base, { today, isDemo }) {
  const picked = kind === "program" ? { ...filters, cohort: "" } : filters;
  let projects = base.projects.filter(project => matches(project, picked, base, period.to));
  if (kind === "graduates") projects = projects.filter(({ part }) => part?.finished);
  if (kind === "pilots") projects = projects.filter(project => milestones.pilot.at(project, period.to));
  if (kind === "funding") projects = projects.filter(project => ["investments", "grants"].some(key => lastKnown(project, key, period.to)?.value > 0));
  const board = dashboard(projects, period, base);
  const fresh = projects.filter(project => { const state = stateAt(project, period.to); return state && dayOf(state.updatedAt) >= period.from; }).length;
  const chosen = { all: board.map(({ key }) => key), program: board.map(({ key }) => key), cohort: board.map(({ key }) => key), graduates: ["all", "active", "sale", "regular", "revenue", "investments", "grants", "stale"], pilots: ["all", "active", "pilots", "sale", "regular", "revenue"], funding: ["all", "investments", "grants", "revenue"] }[kind];
  const indicators = board.filter(({ key }) => chosen.includes(key)).map(({ label, value, unit, sum, known, base: from, about }) => ({ label, value, unit: unit ?? "", note: about + (sum ? " Данные дали " + known + " из " + from + "." : "") }));
  const money = revenueSeries(projects, period);
  const moves = transitionSeries(projects, period);
  const active = activitySeries(projects, period);
  const split = stageSplit(projects, period.to);
  const months = list => list.map(({ month }) => monthName(month));
  const charts = projects.length ? [
    chart("bar", "Проекты по текущей стадии", "проекты", split.map(({ label }) => label), [{ name: "Проекты", values: split.map(({ ids }) => ids.length) }]),
    // Месяц без данных в график не идёт: ноль выглядел бы как падение.
    ...(money.filter(({ value }) => value !== null).length > 1 ? [chart("bar", "Выручка по месяцам", "₽, сумма по проектам, которые дали данные", months(money.filter(({ value }) => value !== null)), [{ name: "Выручка, ₽", values: money.filter(({ value }) => value !== null).map(({ value }) => value) }])] : []),
    chart("bar", "Первые пилоты и первые продажи", "проекты, по месяцу события", months(moves), [{ name: "Первый пилот", values: moves.map(({ pilot }) => pilot.length) }, { name: "Первая продажа", values: moves.map(({ sale }) => sale.length) }])
  ] : [];
  const cohorts = base.cohorts.filter(cohort => (!filters.program || cohort.program === filters.program) && (!filters.year || String(cohort.year) === String(filters.year)) && (kind !== "cohort" || !filters.cohort || cohort.id === filters.cohort) && projects.some(({ cohortId }) => cohortId === cohort.id));
  const tables = [];
  if (["program", "cohort", "all"].includes(kind)) for (const cohort of cohorts) {
    const { steps, later } = cohortFunnel(cohort, projects, period.to);
    tables.push({ title: cohort.title, columns: ["Этап", "Количество", "От какого числа", "Доля", "Пояснение"], rows: [
      ...steps.map(({ label, count, base: from, baseLabel, note }) => [label, count, from ? from + " " + baseLabel : "", from ? share(count, from) : "", note ?? ""]),
      ...later.map(({ label, due, answered, active: alive, notYet }) => ["Работают через " + label, due.length ? alive.length : null, due.length ? answered.length + " ответивших" : "", due.length ? share(alive.length, answered.length) : "", due.length ? "ответили " + answered.length + " из " + due.length + ", о судьбе остальных данных нет" : notYet.length ? "срок ещё не наступил" : "нет выпускников"])] });
  }
  if (kind === "graduates") tables.push({ title: "Контрольные сроки", columns: ["Срок", "Срок наступил", "Ответили", "Из ответивших работают", "Доля работающих", "Срок ещё не наступил"], rows: checkpoints.map(days => { const item = checkpointSummary(projects, base.cohorts, days, period.to); return [days + " дней", item.due.length, item.answered.length, item.active.length, share(item.active.length, item.answered.length), item.notYet.length]; }) });
  tables.push({ title: "Активность обновлений", columns: ["Месяц", "Обновили данные", "Всего проектов", "Доля"], rows: active.map(({ month, ids, base: from }) => [monthName(month, "long"), ids.length, from, share(ids.length, from)]) });
  return {
    kind, title: "Отчёт: " + reportKinds[kind].toLowerCase(), period: dayOf(period.from) + " — " + period.to, madeAt: today, filters: describeFilters(picked, base), isDemo,
    source: "Обновления, которые подтвердили основатели, и записи сотрудников в этом браузере" + (isDemo ? ". Демобаза: все проекты и цифры вымышлены, это не результаты МФТИ" : ""),
    completeness: fresh + " из " + projects.length + " проектов обновляли данные за период", indicators, charts, tables,
    projects: projects.map(project => projectRow(project, base, period.to))
  };
}

const table = (columns, rows) => [{ cells: columns, kind: "head" }, ...rows.map(cells => ({ cells }))];
const ruDate = day => day.split("-").reverse().join(".");
const ruPeriod = period => "с " + period.split(" — ").map(ruDate).join(" по ");
export function reportXlsx(report) {
  const summary = [
    { cells: [report.title], kind: "title" }, { cells: ["Период", ruPeriod(report.period)] }, { cells: ["Сформирован", ruDate(report.madeAt)] }, { cells: ["Фильтры", report.filters.join("; ") || "без фильтров"] },
    { cells: ["Источник", report.source] }, { cells: ["Полнота данных", report.completeness] }, { cells: [] },
    ...table(["Показатель", "Значение", "Единица", "Как посчитано"], report.indicators.map(({ label, value, unit, note }) => [label, value ?? "нет данных", unit || "шт.", note])),
    ...report.tables.flatMap(({ title, columns, rows }) => [{ cells: [] }, { cells: [title], kind: "title" }, ...table(columns, rows)])
  ];
  const sheets = [{ name: "Сводка", widths: [34, 26, 18, 40, 46, 20], rows: summary }];
  if (report.charts.length) {
    const rows = [];
    const charts = report.charts.map(data => {
      const row = rows.length;
      rows.push({ cells: [data.heading, ...data.series.map(({ name }) => name)], kind: "head" }, ...data.labels.map((label, i) => ({ cells: [label, ...data.series.map(({ values }) => values[i])] })));
      while (rows.length < row + 18) rows.push({ cells: [] });
      return { data, row, dataRow: row + 1 };
    });
    sheets.push({ name: "Графики", widths: [34, 18, 18, 4], rows, charts });
  }
  sheets.push({ name: "Проекты", widths: projectColumns.map(({ width }) => width), rows: table(projectColumns.map(({ label }) => label), report.projects.map(row => projectColumns.map(({ key }) => row[key]))), freeze: 1 });
  return buildXlsx(sheets);
}
/** Для списка проектов: только выбранные строки и столбцы. */
export const projectsXlsx = (rows, columns) => buildXlsx([{ name: "Проекты", widths: columns.map(({ width }) => width), rows: table(columns.map(({ label }) => label), rows.map(row => columns.map(({ key }) => row[key]))), freeze: 1 }]);
export const projectsCsv = (rows, columns) => buildCsv([columns.map(({ label }) => label), ...rows.map(row => columns.map(({ key }) => row[key]))]);
export function reportCsv(report) {
  return buildCsv([[report.title], ["Период", ruPeriod(report.period)], ["Сформирован", ruDate(report.madeAt)], ["Фильтры", report.filters.join("; ") || "без фильтров"], ["Источник", report.source], ["Полнота данных", report.completeness], [],
    ["Показатель", "Значение", "Единица", "Как посчитано"], ...report.indicators.map(({ label, value, unit, note }) => [label, value ?? "нет данных", unit || "шт.", note]), [],
    ...report.tables.flatMap(({ title, columns, rows }) => [[title], columns, ...rows, []]), projectColumns.map(({ label }) => label), ...report.projects.map(row => projectColumns.map(({ key }) => row[key]))]);
}
export { sayMetric, metrics, periods };
