// Отчёты: предпросмотр и те же данные в XLSX, CSV и PDF.
import { reportKinds, buildReport, reportXlsx, reportCsv } from "../core/office-report.mjs?v=20261226a";
import { el, button, link, empty, table, download, XLSX, dateText, printPage } from "./kit.mjs?v=20261226a";

const say = value => value === null ? "Нет данных" : typeof value === "number" ? value.toLocaleString("ru-RU") : value;

export function renderReports(app) {
  const kind = reportKinds[app.route().params.kind] ? app.route().params.kind : "all";
  const period = app.period();
  const report = buildReport(kind, app.filters(), period, app.base, { today: app.today(), isDemo: app.isDemo });
  const name = (app.isDemo ? "Демо, " : "") + report.title.replace("Отчёт: ", "Отчёт, ") + ", " + app.today();
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Отчёты"), el("p", { className: "section-sub" }, "Выберите вид и период. В файлы попадёт то же, что на экране.")), link("Сколько времени сэкономит кабинет", app.href("effect"))),
    el("div", { className: "signal-row", role: "group", "aria-label": "Вид отчёта" }, Object.entries(reportKinds).map(([key, title]) => button(title, "chip-btn", () => app.setParams({ kind: key === "all" ? "" : key }), { id: "kind-" + key, "aria-pressed": String(key === kind) }))),
    app.filterBar(["program", "cohort", "stage", "year", "industry", "university", "tracker"], true),
    report.projects.length ? [el("div", { className: "head-actions report-actions" }, button("Скачать Excel", "primary", () => download(name + ".xlsx", reportXlsx(report), XLSX), { id: "report-xlsx" }), button("Сохранить PDF", "secondary", () => printPage(name, page(report, true)), { id: "report-pdf" }), button("Скачать CSV", "secondary", () => download(name + ".csv", reportCsv(report), "text/csv;charset=utf-8"), { id: "report-csv" }), el("p", { className: "small" }, "PDF: в окне печати выберите «Сохранить как PDF».")), el("article", { className: "report" }, page(report, false))]
      : empty("Под эти условия не попал ни один проект, отчёт был бы пустым.")
  ].flat();
}

function page(report, isPrint) {
  const chart = ({ heading, unit, labels, series }) => { const max = Math.max(1, ...series.flatMap(({ values }) => values)); return el("figure", { className: "report-chart" }, el("figcaption", {}, heading, el("span", {}, unit)), series.length > 1 ? el("p", { className: "legend" }, series.map(({ name }, tone) => el("span", {}, el("i", { className: "tone-" + tone }), name))) : null, el("div", { className: "report-bars" }, labels.map((label, i) => el("div", {}, el("span", {}, label), el("span", { className: "report-pair" }, series.map(({ values }, tone) => { const bar = el("i", { className: "tone-" + tone }); bar.style.width = "calc((100% - 84px) * " + (values[i] / max).toFixed(4) + ")"; return el("span", {}, bar, el("em", {}, values[i].toLocaleString("ru-RU"))); })))))); };
  const columns = [["name", "Проект"], ["stage", "Стадия"], ["status", "Статус"], ["monthlyRevenue", "Выручка, ₽"], ["payingCustomers", "Клиенты"], ["pilots", "Пилоты"], ["investments", "Инвестиции, ₽"], ["grants", "Гранты, ₽"], ["updatedAt", "Обновлён"]];
  const list = isPrint ? report.projects : report.projects.slice(0, 12);
  return [el("header", {}, el("h2", {}, report.title), el("dl", { className: "report-meta" }, [["Период", report.period.split(" — ").map(date => dateText(date)).join(" — ")], ["Сформирован", dateText(report.madeAt)], ["Фильтры", report.filters.join("; ") || "Без фильтров"], ["Источник", report.source], ["Полнота", report.completeness]].map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value))))),
    el("section", {}, el("h3", {}, "Показатели"), table(["Показатель", "Значение", "Как посчитано"], report.indicators.map(({ label, value, unit, note }) => [label, say(value) + (value !== null && unit ? " " + unit : ""), note]))),
    el("section", { className: "report-charts" }, report.charts.map(chart)),
    report.tables.map(({ title, columns: heads, rows }) => el("section", {}, el("h3", {}, title), table(heads, rows.map(row => row.map(value => (value === "" ? "" : String(say(value)))))))),
    el("section", {}, el("h3", {}, "Проекты"), table(columns.map(([, label]) => label), list.map(row => columns.map(([key]) => (key === "updatedAt" && row[key] ? dateText(row[key], true) : say(row[key] === "" ? null : row[key]))))), list.length < report.projects.length ? el("p", { className: "small" }, "Показаны первые " + list.length + " из " + report.projects.length + ". В файлах будут все.") : null)];
}
