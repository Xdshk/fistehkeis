// Очередь: что сотруднику нужно сделать сегодня. Повод исчезает, когда его отметили, и вернётся только с новым основанием.
import { recommendOpportunities, statusOf } from "../core/opportunities.mjs?v=20261226b";
import { catalogStage } from "../core/profile.mjs?v=20261226b";
import { attention, eventKinds, priorities, matchExperts, expertCard, stateAt } from "../core/office-model.mjs?v=20261226b";
import { el, button, link, empty, openDialog, formOf, copy, dateText, plural, portion } from "./kit.mjs?v=20261226b";
import { remind, planContact, addTask } from "./monitoring.mjs?v=20261226b";
import { answerRequest } from "./requests.mjs?v=20261226b";

const active = app => app.base.projects.filter(({ id }) => !app.base.care[id]?.archived);
const person = (app, id) => app.base.experts.find(expert => expert.id === id)?.name;
const card = (app, item) => app.href("project/" + encodeURIComponent(item.projectId));
export const openCount = app => attention(active(app), app.base, app.today()).length;

/** Короткий список на обзоре. */
export function renderToday(app, projects) {
  const items = attention(projects, app.base, app.today());
  const urgent = items.filter(({ priority }) => !priority).length;
  return el("section", { className: "attention", "aria-labelledby": "attention-title" }, el("h2", { id: "attention-title" }, "Что сделать сегодня"),
    items.length ? [el("p", { className: "small" }, (urgent ? "Срочных: " + urgent + ". " : "Срочного нет. ") + "Всего в очереди: " + items.length + "."), el("ol", { className: "today" }, items.slice(0, 5).map(item => el("li", {}, link(item.name, card(app, item)), el("p", {}, item.text), el("p", { className: "small" }, item.action)))), link("Открыть очередь", app.href("queue"), "btn-compact")]
      : el("p", { className: "small" }, "Срочного нет: все поводы разобраны."));
}

export function renderQueue(app) {
  const { base, today } = app;
  const { params } = app.route();
  const isDone = params.done === "1";
  const all = attention(active(app), base, today(), isDone);
  const kind = eventKinds[params.event] ? params.event : "";
  const owner = params.owner ?? "";
  const shown = all.filter(item => (!kind || item.kind === kind) && (!owner || (owner === "none" ? !item.ownerId : item.ownerId === owner)));
  const people = [...new Set(all.map(({ ownerId }) => ownerId).filter(Boolean))].map(id => [id, person(app, id)]).filter(([, name]) => name);
  const select = el("select", { id: "queue-owner", className: owner ? "is-set" : "" }, el("option", { value: "" }, "Все"), el("option", { value: "none" }, "Не назначен"), people.map(([id, name]) => el("option", { value: id }, name)));
  select.value = owner;
  select.addEventListener("change", () => app.setParams({ owner: select.value }));
  const [listed, more] = portion(app, "queue", shown);
  const groups = isDone ? [["Разобрано", listed]] : priorities.map((title, index) => [title, listed.filter(({ priority }) => priority === index)]);
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, isDone ? "Разобранные поводы" : "Что нужно сделать сегодня"), el("p", { className: "section-sub" }, isDone ? "Их можно вернуть в очередь." : plural(all.length, "повод", "повода", "поводов") + " на " + dateText(today()) + ". Отмеченный повод вернётся, только если случится что-то новое.")),
      el("div", { className: "head-actions" }, button(isDone ? "Вернуться к очереди" : "Разобранные", "secondary", () => app.setParams({ done: isDone ? "" : "1", event: "", owner: "" }), { id: "queue-done" }))),
    el("div", { className: "signal-row", role: "group", "aria-label": "Повод" }, [["", "Все " + all.length], ...Object.entries(eventKinds).map(([key, { title }]) => [key, title, all.filter(item => item.kind === key).length]).filter(([, , count]) => count).map(([key, title, count]) => [key, title + " " + count])].map(([key, title]) => button(title, "chip-btn", () => app.setParams({ event: key }), { id: "event-" + (key || "all"), "aria-pressed": String(key === kind) }))),
    el("div", { className: "filters" }, el("div", { className: "filter-row" }, el("label", {}, el("span", {}, "Ответственный"), select))),
    shown.length ? groups.filter(([, list]) => list.length).map(([title, list]) => el("section", { className: "queue-group" }, el("h2", { className: "project-h2" }, title), el("ul", { className: "people queue" }, list.map(item => row(app, item, isDone)))))
      : empty(all.length ? "С такими условиями поводов нет." : isDone ? "Пока ничего не разобрано." : base.projects.length ? "Очередь пуста: все поводы разобраны." : "Поводы появятся, когда в базе будут проекты."), more];
}

function row(app, item, isDone) {
  const project = app.base.projects.find(({ id }) => id === item.projectId);
  const request = item.requestId && app.base.requests.find(({ id }) => id === item.requestId);
  const actions = {
    open: ["Открыть проект", () => app.go("project/" + encodeURIComponent(item.projectId))], answer: ["Ответить", () => answerRequest(app, request)],
    program: ["Предложить программу", () => offerProgram(app, project)], pickExpert: ["Подобрать эксперта", () => (request ? answerRequest(app, request) : pickExpert(app, project))],
    message: ["Подготовить сообщение", () => remind(app, project)], meeting: ["Назначить встречу", () => planContact(app, project)],
    task: ["Открыть задачи", () => app.go("project/" + encodeURIComponent(item.projectId) + "/care")], newTask: ["Добавить задачу", () => addTask(app, project)],
    partner: ["Открыть запрос компании", () => app.go("partners/" + item.partnerId)], assign: [item.ownerId ? "Сменить ответственного" : "Назначить ответственного", () => assign(app, item)]
  };
  const { main } = eventKinds[item.kind];
  const rest = ["open", "assign", "program", "pickExpert", "message", "meeting", "newTask"].filter(key => key !== main);
  const more = el("details", { className: "columns-menu" }, el("summary", { className: "text-btn" }, "Ещё"), el("div", { className: "menu-body" }, rest.map(key => button(actions[key][0], "text-btn", () => { more.open = false; actions[key][1](); }, { "data-act": key }))));
  more.addEventListener("keydown", event => { if (event.key === "Escape") { more.open = false; more.firstChild.focus(); } });
  const mark = doneAt => { app.store.put("queue", { ...app.base.queue.find(({ id }) => id === item.id), id: item.id, doneAt }); app.say(doneAt ? "Готово: «" + item.name + "» убран из очереди." : "Повод вернулся в очередь."); };
  return el("li", { "data-event": item.kind }, el("div", {}, link(item.name, card(app, item), "row-title"), el("p", { className: "small" }, dateText(item.at, true))),
    el("div", {}, el("p", {}, item.text), el("p", { className: "small" }, isDone ? "Разобрано " + dateText(item.doneAt) : item.action)),
    el("div", {}, el("p", { className: item.ownerId ? "" : "none" }, person(app, item.ownerId) ?? "Не назначен"), el("p", { className: "small" }, priorities[item.priority])),
    el("div", { className: "row-actions" }, isDone ? button("Вернуть в очередь", "btn-compact", () => mark(null)) : [button(actions[main][0], "btn-compact", actions[main][1], { "data-main": main }), button("Выполнено", "text-btn", () => mark(app.today()), { "data-done": item.id, "aria-label": "Выполнено: " + item.name + ", " + item.text }), more]));
}

function assign(app, item) {
  const form = formOf([{ key: "assigneeId", label: "Кто займётся", type: "select", options: app.base.experts.filter(({ isArchived }) => !isArchived).map(({ id, name, role }) => [id, name + (role === "tracker" ? ", трекер" : ", эксперт")]) }], { assigneeId: item.ownerId });
  if (!app.base.experts.length) { app.say("Сначала добавьте людей в разделе «Эксперты и трекеры»."); return; }
  openDialog("Ответственный: " + item.name, [el("p", { className: "small" }, item.text + ". Трекер самого проекта не изменится."), form.nodes], { save: "Назначить", onSave: () => { app.store.put("queue", { ...app.base.queue.find(({ id }) => id === item.id), id: item.id, doneAt: null, assigneeId: form.read().values.assigneeId }); app.say("Ответственный назначен."); } });
}
/** Окно с готовым текстом. Кабинет сам ничего не отправляет. */
function textDialog(title, before, text) {
  const area = el("textarea", { id: "ready-text", className: "form-area", rows: 8, value: text });
  const status = el("p", { className: "hint", role: "status" });
  openDialog(title, [before, el("div", { className: "form-row" }, el("label", { htmlFor: "ready-text" }, "Текст"), area), button("Скопировать", "btn-compact", () => copy(area.value, status, area), { id: "copy-ready" }), el("p", { className: "small" }, "Кабинет ничего не отправляет: скопируйте текст и отправьте его сами."), status]);
}
export function offerProgram(app, project) {
  const state = stateAt(project, app.today());
  const items = state ? recommendOpportunities({ about: state.description, name: project.name, ask: state.needs.join(", ") }, { items: app.base.catalog.filter(item => !item.isArchived && statusOf(item) !== "closed"), known: { stage: catalogStage[state.stage], domains: app.base.domainsOf(state.industry), goals: app.base.goalsOf(state.needs) } }).items.slice(0, 3) : [];
  if (!items.length) { openDialog("Программы: " + project.name, el("p", {}, "Команда не передала стадию и отрасль, поэтому подбирать не по чему. Сначала попросите обновить сведения.")); return; }
  textDialog("Программы: " + project.name, el("ul", { className: "plain" }, items.map(item => el("li", {}, el("a", { href: item.url, target: "_blank", rel: "noopener", className: "inline-link" }, item.title), el("p", { className: "small" }, item.reason)))),
    "Здравствуйте!\n\nПосмотрели свежие сведения о проекте «" + project.name + "». Вам могут подойти:\n" + items.map(({ title, url }) => "— " + title + ": " + url).join("\n") + "\n\nУсловия и сроки проверьте на странице программы. Если нужна помощь с заявкой, напишите нам.\n\nОфис сопровождения предпринимательства МФТИ");
}
export function pickExpert(app, project) {
  const state = stateAt(project, app.today());
  const found = matchExperts({ category: app.base.categoryOf(state?.needs ?? []) }, project, app.base.experts, app.base.loadOf, app.today()).slice(0, 3);
  const about = expertCard(project, app.today());
  if (!found.length) { openDialog("Эксперты: " + project.name, el("p", {}, "В базе нет эксперта с нужной компетенцией.")); return; }
  const list = el("ul", { className: "plain" }, found.map(({ expert, reasons }) => el("li", {}, el("b", {}, expert.name), el("p", { className: "small" }, reasons.join(". ")))));
  if (!about) { openDialog("Эксперты: " + project.name, [list, el("p", { className: "project-warning" }, "Команда не разрешала показывать сведения экспертам. Сначала спросите у неё.")]); return; }
  textDialog("Эксперты: " + project.name, list, "Здравствуйте!\n\nПросим посмотреть проект «" + about.name + "».\n" + [["Что делает", about.description], ["Стадия", about.stage], ["Проблема", about.problem], ["Решение", about.solution], ["Нужно сейчас", about.needs], ["Показатели", about.facts.join(", ")]].filter(([, value]) => value).map(([label, value]) => label + ": " + value).join("\n") + "\n\nКоманда разрешила показать эти сведения экспертам. Денег и контактов здесь нет: их команда передаст сама.");
}
