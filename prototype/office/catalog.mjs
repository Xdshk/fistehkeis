// Каталог программ: правки ложатся поверх исходного списка, сам список не меняется.
import { opportunities, stageLabels, domainLabels, categoryLabels, goalLabels, statusLabels, statusOf } from "../core/opportunities.mjs?v=20261225p";
import { checkProgram } from "../core/office-store.mjs?v=20261225p";
import { el, button, empty, openDialog, formOf, dateText } from "./kit.mjs?v=20261225p";

const without = (labels, key) => Object.entries(labels).filter(([name]) => name !== key);
const stateOf = (item, today) => item.isArchived ? "В архиве" : item.isClosed ? "Приём закрыт сотрудником" : item.openFrom > today ? "Откроется " + dateText(item.openFrom, true) : item.deadline && item.deadline < today ? "Срок прошёл " + dateText(item.deadline, true) : item.deadline ? "Приём до " + dateText(item.deadline, true) : item.dates ?? item.schedule ?? "Срок не указан";

// Срок прошёл сам: открыть приём кнопкой нельзя, нужна новая дата.
const isShut = item => Boolean(item.isClosed) || (!item.deadline && item.status === "closed");

export function renderCatalog(app) {
  const { base } = app;
  const { q = "", archived = "" } = app.route().params;
  const search = el("input", { type: "search", id: "catalog-search", placeholder: "Название или организатор", "aria-label": "Поиск программы", value: q });
  search.addEventListener("input", () => { clearTimeout(search.timer); search.timer = setTimeout(() => { history.replaceState(null, "", app.href("catalog", { ...app.route().params, q: search.value })); app.render(); }, 120); });
  const shown = base.catalog.filter(item => Boolean(item.isArchived) === Boolean(archived) && (!q || (item.title + " " + item.organizer).toLowerCase().includes(q.toLowerCase().trim())));
  const edited = new Set(app.store.list("programs").map(({ id }) => id));
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Каталог программ"), el("p", { className: "section-sub" }, (app.isDemo ? "Правки демобазы видны основателю только в демопроекте." : "Правки сразу видны основателю в этом браузере.") + " Исходный список не меняется.")), el("div", { className: "head-actions" }, button("Добавить программу", "primary", () => editProgram(app), { id: "add-program" }), button("Импорт JSON", "secondary", () => importPrograms(app), { id: "import-programs" }))),
    el("div", { className: "registry-tools" }, search, button(archived ? "Вернуться к каталогу" : "Архив", "text-btn", () => app.setParams({ archived: archived ? "" : "1" }), { id: "catalog-archive" })),
    shown.length ? el("ul", { className: "people catalog" }, shown.map(item => el("li", {}, el("div", {}, el("b", { className: "row-title" }, item.title), el("p", { className: "small" }, [item.organizer, item.organizer.includes(categoryLabels[item.category]) ? "" : categoryLabels[item.category], edited.has(item.id) ? "есть правки" : ""].filter(Boolean).join(", "))), el("p", { className: "small" }, item.summary), el("div", {}, el("p", {}, stateOf(item, app.today())), statusOf(item) ? el("p", { className: "small" }, statusLabels[statusOf(item)]) : null, el("a", { href: item.url, target: "_blank", rel: "noopener", className: "inline-link small" }, "Официальный источник")),
      el("div", { className: "row-actions" }, button("Изменить", "btn-compact", () => editProgram(app, item), { id: "program-" + item.id }), item.isArchived ? null : button(isShut(item) ? "Открыть приём" : "Закрыть приём", "text-btn", () => { const shut = isShut(item); app.store.put("programs", { ...item, isClosed: !shut, status: shut && item.status === "closed" ? "open" : item.status }); app.say(shut ? "Приём открыт." : "Приём закрыт: основатель увидит отметку."); }, { id: "toggle-" + item.id }), button(item.isArchived ? "Вернуть" : "В архив", "text-btn", () => { app.store.put("programs", { ...item, isArchived: !item.isArchived }); app.say(item.isArchived ? "Программа возвращена." : "Программа в архиве, вернуть можно там же."); }, { id: "archive-" + item.id }))))) : empty(archived ? "В архиве пусто." : "Ничего не нашлось.")
  ];
}

const fieldsOf = () => [{ key: "title", label: "Название", required: true }, { key: "organizer", label: "Организатор", required: true }, { key: "summary", label: "Описание", type: "area", required: true }, { key: "url", label: "Официальный источник", type: "url", required: true, hint: "Полная ссылка на страницу организатора." }, { key: "category", label: "Категория", type: "select", options: without(categoryLabels, "all") }, { key: "status", label: "Набор", type: "select", options: without(statusLabels, "all"), hint: "Если указан конец приёма, статус считается по датам." },
  { key: "stages", label: "Стадии", type: "checks", options: Object.entries(stageLabels) }, { key: "domains", label: "Отрасли", type: "checks", options: [["all", "Любая"], ...Object.entries(domainLabels)] }, { key: "goals", label: "С чем помогает", type: "checks", options: without(goalLabels, "all") },
  { key: "openFrom", label: "Начало приёма", type: "date", optional: true }, { key: "deadline", label: "Конец приёма", type: "date", optional: true, hint: "Если срока на странице нет, оставьте пустым." }, { key: "requirements", label: "Требования", type: "area", rows: 2 }, { key: "questions", label: "Вопросы анкеты", type: "area", rows: 3, hint: "Каждый с новой строки." }];
const linesOf = text => String(text ?? "").split("\n").map(line => line.trim()).filter(Boolean);
/** Приводит запись к виду каталога: пустой срок не хранится вовсе. */
function programOf(values, item) {
  const { openFrom, deadline, ...rest } = { ...item, ...values };
  // expiresAt у событий задан в исходном каталоге. Меняем его только вместе со сроком подачи.
  const spare = item?.deadline ? undefined : item?.expiresAt;
  return { ...rest, questions: Array.isArray(rest.questions) ? rest.questions : linesOf(rest.questions), ...(openFrom ? { openFrom } : {}), ...(deadline ? { deadline, expiresAt: deadline + "T23:59:59+03:00" } : { expiresAt: spare }) };
}
function editProgram(app, item = null) {
  const form = formOf(fieldsOf(), item ? { ...item, questions: linesOf([item.questions ?? []].flat().join("\n")).join("\n"), deadline: item.deadline ?? "", status: item.isClosed ? "closed" : item.status ?? "unannounced" } : { status: "unannounced" });
  openDialog(item ? "Изменить программу" : "Новая программа", form.nodes, { onSave: () => {
    const { values, problem } = form.read();
    if (problem) return problem;
    if (!values.stages.length) return "Отметьте хотя бы одну стадию.";
    const next = programOf({ ...values, isClosed: values.status === "closed", domains: values.domains.length ? values.domains : ["all"] }, item);
    const problems = checkProgram(next, app.base.catalog);
    if (problems.length) return problems.join(" ");
    app.store.put("programs", next);
    app.say("Программа сохранена.");
  } });
}

function importPrograms(app) {
  const file = el("input", { type: "file", accept: ".json,application/json", id: "programs-file" });
  const result = el("div", { className: "import-result", role: "status" });
  file.addEventListener("change", async () => {
    if (!file.files[0]) return;
    let list;
    try { list = [JSON.parse(await file.files[0].text())].flat(); } catch { result.replaceChildren(el("p", {}, "Файл не читается: это не JSON.")); return; }
    const problems = [];
    let added = 0;
    for (const [index, raw] of list.entries()) {
      const place = "Запись " + (index + 1) + (raw?.title ? " «" + raw.title + "»" : "") + ": ";
      if (!raw || typeof raw !== "object") { problems.push(place + "не программа."); continue; }
      const pick = (value, labels, spare) => { const good = [value ?? []].flat().filter(key => Object.hasOwn(labels, key) || key === "all"); return good.length ? good : spare; };
      const text = value => (typeof value === "string" ? value.trim() : "");
      const item = programOf({ title: text(raw.title), organizer: text(raw.organizer) || "Не указан", summary: text(raw.summary), url: text(raw.url), category: raw.category, status: Object.hasOwn(statusLabels, raw.status ?? "") && raw.status !== "all" ? raw.status : app.base.catalog.find(({ id }) => id === raw.id)?.status ?? "unannounced", stages: pick(raw.stages, stageLabels, Object.keys(stageLabels)), domains: pick(raw.domains, domainLabels, ["all"]), goals: pick(raw.goals, goalLabels, []), openFrom: text(raw.openFrom), deadline: text(raw.deadline), requirements: text(raw.requirements), questions: [raw.questions ?? []].flat().map(String) }, typeof raw.id === "string" && /^[\w-]{1,80}$/u.test(raw.id) ? { id: raw.id } : {});
      const known = app.base.catalog.find(({ id }) => id === item.id);
      const found = [...(Object.hasOwn(categoryLabels, raw.category ?? "") && raw.category !== "all" ? [] : ["Категория неизвестна, подходят: " + without(categoryLabels, "all").map(([key]) => key).join(", ") + "."]), ...checkProgram(item, app.base.catalog)];
      if (found.length) { problems.push(place + found.join(" ")); continue; }
      app.store.put("programs", { ...known, ...item });
      added += 1;
    }
    result.replaceChildren(el("p", {}, "Сохранено: " + added + ". С ошибками: " + problems.length + "."), problems.length ? el("ul", {}, problems.slice(0, 10).map(line => el("li", {}, line))) : "");
    file.value = "";
  });
  openDialog("Импорт программ", [el("p", { className: "small" }, "JSON: одна программа или массив с полями title, organizer, summary, url, category, status, stages, domains, goals, openFrom, deadline, requirements, questions. Запись с id из каталога обновит её, дубли и неверные даты не пройдут."), el("div", { className: "form-row" }, el("label", { htmlFor: "programs-file" }, "Файл"), file), result]);
}
export { opportunities };
