// Сводка для руководителя: одна фраза, где каждое число открывает список, и те же данные в файлах.
import { digestPeriods, digestPeriod, buildDigest, digestReport, digestXlsx } from "../core/office-digest.mjs?v=20261226b";
import { el, button, link, openDialog, formOf, copy, download, XLSX, printPage, table, dateText } from "./kit.mjs?v=20261226b";

export function renderDigest(app, projects) {
  const { base, today } = app;
  const { params } = app.route();
  const period = digestPeriod({ digest: params.digest, from: params.dfrom, to: params.dto }, today());
  const digest = buildDigest(projects, base, period);
  const status = el("p", { className: "hint", role: "status", id: "digest-status" });
  const name = (app.isDemo ? "Демо, " : "") + "Что изменилось, " + period.from + " — " + period.to;
  const open = key => { const item = digest.items.find(one => one.key === key); showRows(app, item); };
  const choose = key => (key === "own" ? ownPeriod(app, period) : app.setParams({ digest: key === "7" ? "" : key, dfrom: "", dto: "" }));
  return el("section", { className: "digest", "aria-labelledby": "digest-title" },
    el("div", { className: "digest-head" }, el("h2", { id: "digest-title" }, period.key === "7" ? "Что изменилось за неделю" : "Что изменилось"),
      el("div", { className: "segments", role: "group", "aria-label": "Срок сводки" }, Object.entries(digestPeriods).map(([key, title]) => button(title, "", () => choose(key), { id: "digest-" + key, "aria-pressed": String(period.key === key) })))),
    el("p", { className: "digest-text" }, digest.parts.map(part => (typeof part === "string" ? part : button(part.count.toLocaleString("ru-RU") + " " + part.text, "digest-number", () => open(part.key), { "data-digest": part.key })))),
    el("p", { className: "small" }, "С " + dateText(period.from) + " по " + dateText(period.to) + ". Нажмите на число, чтобы увидеть проекты. Событие засчитано, если раньше команда сообщала, что его ещё не было."),
    el("div", { className: "head-actions" },
      button("Скопировать", "btn-compact", () => copy(digest.text, status), { id: "digest-copy" }), button("PDF", "btn-compact", () => printPage(name, printed(digest, app.isDemo)), { id: "digest-pdf" }),
      button("Excel", "btn-compact", () => download(name + ".xlsx", digestXlsx(digest, app.isDemo), XLSX), { id: "digest-xlsx" }), button("Текст для отчёта", "btn-compact", () => reportText(digest, app.isDemo), { id: "digest-report" }), link("Полный отчёт", app.href("reports"))), status);
}

function showRows(app, { label, rows }) {
  const dialog = openDialog(label + ": " + rows.length, [rows.length ? el("ul", { className: "rows" }, rows.map(({ id, name, at, detail }) => { const node = el("a", { href: app.href("project/" + encodeURIComponent(id)) }, name); node.addEventListener("click", () => dialog.close()); return el("li", {}, node, el("span", {}, detail), el("time", { dateTime: at }, dateText(at, true))); })) : el("p", {}, "Таких событий не было.")]);
}
function ownPeriod(app, period) {
  const form = formOf([{ key: "from", label: "С какого дня", type: "date", required: true, max: app.today() }, { key: "to", label: "По какой день", type: "date", required: true, max: app.today() }], period);
  openDialog("Свой срок", form.nodes, { save: "Показать", onSave: () => { const { values, problem } = form.read(); if (problem) return problem; if (values.from > values.to) return "Первый день должен быть не позже последнего."; if (values.to > app.today()) return "Последний день ещё не наступил."; app.setParams({ digest: "own", dfrom: values.from, dto: values.to }); } });
}
const printed = (digest, isDemo) => [el("header", {}, el("p", {}, "Офис сопровождения предпринимательства МФТИ"), el("h1", {}, "Что изменилось"), el("p", {}, "С " + dateText(digest.from) + " по " + dateText(digest.to))),
  el("section", {}, el("p", {}, digest.text)), el("section", {}, el("h3", {}, "События"), table(["Событие", "Количество", "Проекты"], digest.items.map(({ label, rows }) => [label, String(rows.length), rows.map(({ name, detail }) => name + (detail ? " (" + detail + ")" : "")).join(", ") || "Нет"]))),
  el("footer", {}, isDemo ? "Демоданные: проекты и цифры вымышлены." : "Источник: сведения, которые подтвердили основатели, и записи сотрудников.")];
function reportText(digest, isDemo) {
  const area = el("textarea", { id: "digest-area", className: "form-area", rows: 14, value: digestReport(digest, isDemo) });
  const status = el("p", { className: "hint", role: "status" });
  openDialog("Текст для внутреннего отчёта", [el("div", { className: "form-row" }, el("label", { htmlFor: "digest-area" }, "Можно поправить перед копированием"), area), button("Скопировать", "btn-compact", () => copy(area.value, status, area), { id: "copy-digest-report" }), status], { isWide: true });
}
