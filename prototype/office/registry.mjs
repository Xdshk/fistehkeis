// Реестр: поиск, фильтры, столбцы, подборки, выгрузка и канбан.
import { stages, projectStatuses, sayMetric } from "../core/profile.mjs?v=20261226a";
import { domainLabels } from "../core/opportunities.mjs?v=20261226a";
import { stateAt, stageOrder } from "../core/office-model.mjs?v=20261226a";
import { newId } from "../core/office-store.mjs?v=20261226a";
import { projectRow, projectColumns, projectsXlsx, projectsCsv, describeFilters } from "../core/office-report.mjs?v=20261226a";
import { el, button, link, empty, openDialog, formOf, download, XLSX, projectsWord, dateText, portion } from "./kit.mjs?v=20261226a";

const COLUMNS_KEY = "osp:office:columns";
const defaults = ["industry", "stage", "status", "monthlyRevenue", "payingCustomers", "request", "tracker", "updatedAt"];
const readColumns = () => { try { const list = JSON.parse(localStorage.getItem(COLUMNS_KEY)); return Array.isArray(list) ? projectColumns.map(({ key }) => key).filter(key => list.includes(key)) : defaults; } catch { return defaults; } };
let shown = readColumns();
const chosen = new Set();

export function renderRegistry(app) {
  const { base, today, store } = app;
  const { params } = app.route();
  const filters = app.filters();
  const ids = params.ids ? new Set(params.ids.split(",")) : null;
  const found = app.pick(filters).filter(({ id }) => !ids || ids.has(id));
  for (const id of chosen) if (!found.some(project => project.id === id)) chosen.delete(id);
  const [sortKey, sortWay] = (params.sort || "updatedAt.desc").split(".");
  const rows = found.map(project => projectRow(project, base, today()));
  const isNumber = projectColumns.find(({ key }) => key === sortKey)?.isNumber;
  // Пустые значения всегда внизу: «нет данных» не меньше и не больше остальных.
  rows.sort((a, b) => { const [x, y] = [a[sortKey], b[sortKey]]; const none = value => value === null || value === ""; if (none(x) || none(y)) return none(x) - none(y); return (isNumber ? x - y : sortKey === "stage" ? stageOrder.findIndex(key => stages[key] === x) - stageOrder.findIndex(key => stages[key] === y) : String(x).localeCompare(String(y), "ru")) * (sortWay === "desc" ? -1 : 1) || a.name.localeCompare(b.name, "ru"); });

  const search = el("input", { type: "search", id: "registry-search", placeholder: "Название, описание, основатель", "aria-label": "Поиск по реестру", value: filters.q, autocomplete: "off" });
  search.addEventListener("input", () => { clearTimeout(search.timer); search.timer = setTimeout(() => { history.replaceState(null, "", app.href("registry", { ...app.route().params, q: search.value })); app.render(); }, 120); });
  const isBoard = params.view === "board";
  const mode = (key, text) => button(text, "", () => app.setParams({ view: key === "table" ? "" : key }), { id: "mode-" + key, "aria-pressed": String(isBoard === (key === "board")) });

  const [listed, more] = portion(app, "registry", rows, 50);
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, filters.archived ? "Архив" : "Реестр стартапов"), el("p", { className: "section-sub" }, "Показано: " + rows.length + " из " + base.projects.filter(({ id }) => !base.care[id]?.archived === !filters.archived).length)),
      el("div", { className: "head-actions" }, button("Добавить проект", "primary", () => addProject(app), { id: "add-project" }), button("Импорт обновлений", "secondary", () => importUpdates(app), { id: "import-updates" }))),
    app.filterBar(["cohort", "stage", "industry", "status", "program", "year", "university", "tracker"]),
    el("div", { className: "registry-tools" }, search, el("div", { className: "segments", role: "group", "aria-label": "Вид реестра" }, mode("table", "Таблица"), mode("board", "Канбан")), isBoard ? null : columnsMenu(app), collections(app, filters),
      button(filters.archived ? "Вернуться к реестру" : "Архив", "text-btn", () => app.setParams({ archived: filters.archived ? "" : "1" }), { id: "toggle-archive" })),
    ...(rows.length ? [selection(app, rows, filters), isBoard ? board(app, found) : tableOf(app, listed, sortKey, sortWay, rows), isBoard ? null : more] : [empty(base.projects.length ? "Ничего не нашлось. Измените поиск или сбросьте фильтры." : "Проектов пока нет. Добавьте первый или импортируйте обновление, которое прислал основатель.")])
  ];
}

const show = (column, value) => value === null || value === "" ? el("span", { className: "none" }, column.isNumber ? "Нет данных" : "—") : column.isNumber ? sayMetric({ unit: /₽/u.test(column.label) ? "₽" : "" }, value) : column.key === "updatedAt" ? dateText(value, true) : value;

function tableOf(app, rows, sortKey, sortWay, found) {
  const columns = projectColumns.filter(({ key }) => key === "name" || shown.includes(key));
  const all = el("input", { type: "checkbox", id: "pick-all", "aria-label": "Выбрать все найденные", checked: found.every(({ id }) => chosen.has(id)) });
  all.addEventListener("change", () => { for (const { id } of found) all.checked ? chosen.add(id) : chosen.delete(id); app.render(); });
  const head = ({ key, label, isNumber }) => { const isOn = key === sortKey; const next = isOn && sortWay === "asc" ? "desc" : isOn ? "asc" : isNumber || key === "updatedAt" ? "desc" : "asc"; return el("th", { scope: "col", className: isNumber ? "num" : "", "aria-sort": isOn ? (sortWay === "desc" ? "descending" : "ascending") : "none" }, button(label.replace(/, ₽.*$/u, "") + (isOn ? (sortWay === "desc" ? " ↓" : " ↑") : ""), "sort", () => app.setParams({ sort: key + "." + next }), { id: "sort-" + key })); };
  return el("div", { className: "table-wrap", tabIndex: 0, role: "region", "aria-label": "Реестр, прокручивается вбок" }, el("table", { className: "data registry" },
    el("thead", {}, el("tr", {}, el("th", { className: "pick" }, all), columns.map(head))),
    el("tbody", {}, rows.map(row => {
      const box = el("input", { type: "checkbox", id: "pick-" + row.id, "aria-label": "Выбрать: " + row.name, checked: chosen.has(row.id) });
      box.addEventListener("change", () => { box.checked ? chosen.add(row.id) : chosen.delete(row.id); app.render(); });
      return el("tr", { className: chosen.has(row.id) ? "is-chosen" : "" }, el("td", { className: "pick" }, box), columns.map(column => column.key === "name"
        ? el("th", { scope: "row" }, link(row.name, app.href("project/" + encodeURIComponent(row.id)))) : el("td", { className: (column.isNumber ? "num " : "") + "col-" + column.key, "data-label": column.label }, show(column, row[column.key]))));
    }))));
}

function columnsMenu(app) {
  const menu = el("details", { className: "columns-menu", open: document.querySelector(".columns-menu")?.open ?? false }, el("summary", { className: "btn-compact" }, "Столбцы"),
    el("div", { className: "menu-body" }, projectColumns.filter(({ key }) => key !== "name").map(({ key, label }) => { const input = el("input", { type: "checkbox", id: "column-" + key, checked: shown.includes(key) }); input.addEventListener("change", () => { shown = projectColumns.map(column => column.key).filter(item => (item === key ? input.checked : shown.includes(item))); try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(shown)); } catch { /* до закрытия вкладки */ } app.render(); }); return el("label", { className: "check" }, input, label); })));
  return menu;
}

function collections(app, filters) {
  const list = app.base.collections.filter(({ isArchived }) => !isArchived);
  if (!list.length) return null;
  const node = el("select", { id: "collections", "aria-label": "Сохранённые подборки" }, el("option", { value: "" }, "Подборки"), list.map(({ id, name }) => el("option", { value: id }, name)));
  node.value = list.find(({ projectIds }) => projectIds.join() === app.route().params.ids)?.id ?? "";
  node.addEventListener("change", () => { const found = list.find(({ id }) => id === node.value); app.go("registry", found ? { ids: found.projectIds.join() } : {}); });
  return node;
}

function selection(app, rows, filters) {
  const picked = rows.filter(({ id }) => chosen.has(id));
  const list = picked.length ? picked : rows;
  const columns = projectColumns.filter(({ key }) => key === "name" || shown.includes(key));
  const name = (app.isDemo ? "Демо, " : "") + "Реестр стартапов, " + app.today();
  return el("div", { className: "selection" + (picked.length ? " is-active" : "") }, el("p", { role: "status" }, picked.length ? "Выбрано: " + picked.length : "Выгрузка: все найденные, " + rows.length),
    button("Excel", "btn-compact", () => download(name + ".xlsx", projectsXlsx(list, columns), XLSX), { id: "export-xlsx" }), button("CSV", "btn-compact", () => download(name + ".csv", projectsCsv(list, columns), "text/csv;charset=utf-8"), { id: "export-csv" }),
    picked.length ? [button("Сохранить подборку", "btn-compact", () => saveCollection(app, picked, filters), { id: "save-collection" }), button("Назначить трекера", "btn-compact", () => assign(app, picked), { id: "assign-many" }),
      button(filters.archived ? "Вернуть из архива" : "В архив", "btn-compact", () => archive(app, picked, !filters.archived), { id: "archive-many" }), button("Снять выбор", "text-btn", () => { chosen.clear(); app.render(); })] : null);
}
function saveCollection(app, picked, filters) {
  const form = formOf([{ key: "name", label: "Название подборки", required: true }], { name: describeFilters(filters, app.base).join(", ").slice(0, 80) });
  openDialog("Сохранить подборку", [el("p", { className: "small" }, projectsWord(picked.length) + ". Состав не изменится, даже если изменятся данные."), form.nodes], { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; app.store.put("collections", { name: values.name, projectIds: picked.map(({ id }) => id), createdAt: app.today() }); app.say("Подборка «" + values.name + "» сохранена."); } });
}
function assign(app, picked) {
  const form = formOf([{ key: "trackerId", label: "Трекер", type: "select", options: [["", "Не назначен"], ...app.base.experts.filter(({ role, isArchived }) => role === "tracker" && !isArchived).map(({ id, name }) => [id, name])] }]);
  openDialog("Назначить трекера", [el("p", { className: "small" }, projectsWord(picked.length)), form.nodes], { save: "Назначить", onSave: () => { const { values } = form.read(); for (const { id } of picked) app.saveCare(id, { trackerId: values.trackerId || null }); app.say("Трекер изменён: " + projectsWord(picked.length) + "."); } });
}
export function archive(app, picked, isOn) {
  openDialog(isOn ? "Перенести в архив?" : "Вернуть из архива?", [el("p", {}, picked.map(({ name }) => name).join(", ")), el("p", { className: "small" }, isOn ? "Проекты исчезнут из реестра и показателей. Ничего не удаляется, вернуть можно в любой момент." : "Проекты снова войдут в реестр и показатели.")], { save: isOn ? "В архив" : "Вернуть", onSave: () => { for (const { id } of picked) app.saveCare(id, { archived: isOn }); chosen.clear(); app.say(isOn ? "Перенесено в архив." : "Возвращено из архива."); } });
}

function addProject(app) {
  const form = formOf([{ key: "name", label: "Название", required: true }, { key: "founder", label: "Основатель", optional: true }, { key: "university", label: "Университет" }, { key: "cohortId", label: "Поток", type: "select", options: [["", "Без потока"], ...app.base.cohorts.map(({ id, title }) => [id, title])] }], { university: "МФТИ" });
  openDialog("Добавить проект", [el("p", { className: "small" }, "Стадию и показатели сообщает сам основатель. До его обновления карточка будет без цифр."), form.nodes], { save: "Добавить", onSave: () => {
    const { values, problem } = form.read();
    if (problem) return problem;
    if (app.base.projects.some(({ name }) => name.toLowerCase() === values.name.toLowerCase())) return "Проект с таким названием уже есть.";
    const id = newId(app.store.base);
    app.store.put("projects", { id, origin: "staff", ...values, cohortId: values.cohortId || null, createdAt: app.today(), updates: [], part: values.cohortId ? { appliedAt: app.today(), started: true, finished: false, demoDay: false } : null });
    app.say("Проект «" + values.name + "» добавлен.");
  } });
}

function importUpdates(app) {
  const file = el("input", { type: "file", accept: ".json,application/json", id: "import-file" });
  const result = el("div", { className: "import-result", role: "status" });
  file.addEventListener("change", async () => {
    if (!file.files[0]) return;
    let data;
    try { data = JSON.parse(await file.files[0].text()); } catch { result.replaceChildren(el("p", {}, "Файл не читается: это не JSON.")); return; }
    const { added, repeated, problems } = app.store.importUpdates(data);
    result.replaceChildren(el("p", {}, "Добавлено: " + added + ". Уже были: " + repeated + ". С ошибками: " + problems.length + "."), problems.length ? el("ul", {}, problems.slice(0, 8).map(text => el("li", {}, text))) : "");
    file.value = "";
  });
  openDialog("Импорт обновлений", [el("p", { className: "small" }, "Файл JSON, который основатель скачал в разделе «Связь с МФТИ», или массив таких обновлений. Повторная загрузка ничего не удвоит."), el("div", { className: "form-row" }, el("label", { htmlFor: "import-file" }, "Файл"), file), result]);
}

function board(app, projects) {
  return el("div", { className: "board", tabIndex: 0, role: "region", "aria-label": "Канбан по стадиям, прокручивается вбок" }, [...stageOrder, ""].map(stage => {
    const own = projects.filter(project => (stateAt(project, app.today())?.stage ?? "") === stage);
    if (!stage && !own.length) return null;
    return el("section", { className: "board-column" }, el("h2", {}, stages[stage] ?? "Стадия неизвестна", el("span", {}, String(own.length))), el("ul", {}, own.map(project => {
      const state = stateAt(project, app.today());
      const mark = app.base.care[project.id]?.stageMarks?.at(-1);
      return el("li", {}, link(project.name, app.href("project/" + encodeURIComponent(project.id))), el("p", { className: "small" }, state ? [state.status === "active" ? "" : projectStatuses[state.status], state.industry[0]].filter(Boolean).join(", ") : "Нет данных"),
        mark && mark.stage !== stage ? el("p", { className: "small" }, "Сотрудник отметил: " + stages[mark.stage]) : null, button("Отметить стадию", "text-btn", () => markStage(app, project), { "aria-label": "Отметить стадию: " + project.name, id: "stage-" + project.id }));
    })));
  }));
}
/** Отметка сотрудника живёт рядом с данными основателя и не заменяет их. */
export function markStage(app, project) {
  const state = stateAt(project, app.today());
  const form = formOf([{ key: "stage", label: "Стадия по вашим сведениям", type: "select", options: Object.entries(stages) }, { key: "reason", label: "Откуда это известно", type: "area", required: true, rows: 2 }], { stage: state?.stage ?? "idea" });
  openDialog("Отметить стадию: " + project.name, [el("p", { className: "small" }, "Основатель указал: " + (stages[state?.stage] ?? "ничего") + ". Ваша отметка попадёт в историю отдельной строкой, показатели считаются по данным основателя."), form.nodes], { onSave: () => {
    const { values, problem } = form.read();
    if (problem) return problem;
    app.saveCare(project.id, { stageMarks: [...(app.base.care[project.id]?.stageMarks ?? []), { ...values, at: app.today() }] });
    app.say("Отметка добавлена в историю проекта.");
  } });
}
export { domainLabels };
