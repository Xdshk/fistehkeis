// Обращения команд: ответственный, статус, ответ, программа или эксперт. Основатель видит только ответ и статус.
import { statusOf } from "../core/opportunities.mjs?v=20261226a";
import { requestStatuses, requestCategories, matchExperts } from "../core/office-model.mjs?v=20261226a";
import { el, button, link, empty, openDialog, formOf, dateText } from "./kit.mjs?v=20261226a";

export function renderRequests(app) {
  const { base } = app;
  const { status = "", category = "" } = app.route().params;
  const shown = base.requests.filter(item => (!status || (status === "open" ? !["solved", "closed"].includes(item.status) : item.status === status)) && (!category || item.category === category));
  const count = key => base.requests.filter(item => !key || (key === "open" ? !["solved", "closed"].includes(item.status) : item.status === key)).length;
  const select = el("select", { id: "request-category", className: category ? "is-set" : "" }, el("option", { value: "" }, "Все"), Object.entries(requestCategories).map(([key, { label }]) => el("option", { value: key }, label)));
  select.value = category;
  select.addEventListener("change", () => app.setParams({ category: select.value }));
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Запросы команд"), el("p", { className: "section-sub" }, "Основатель пишет из своего кабинета и видит там статус и ваш ответ."))),
    el("div", { className: "signal-row", role: "group", "aria-label": "Статус" }, [["", "Все"], ["open", "Открытые"], ...Object.entries(requestStatuses)].map(([key, title]) => button(title + " " + count(key), "chip-btn", () => app.setParams({ status: key }), { id: "status-" + (key || "all"), "aria-pressed": String(key === status) }))),
    el("div", { className: "filters" }, el("div", { className: "filter-row" }, el("label", {}, el("span", {}, "Тема"), select))),
    shown.length ? el("ul", { className: "people requests" }, shown.map(request => {
      const owner = base.experts.find(({ id }) => id === request.assigneeId);
      const isKnown = base.projects.some(({ id }) => id === request.projectId);
      return el("li", {}, el("div", {}, isKnown ? link(request.projectName, app.href("project/" + encodeURIComponent(request.projectId) + "/care"), "row-title") : el("b", {}, request.projectName), el("p", { className: "small" }, request.categoryLabel + ", " + dateText(request.createdAt, true))),
        el("div", {}, el("p", {}, request.text), request.reply ? el("p", { className: "small" }, "Ответ: " + request.reply) : null),
        el("div", {}, el("p", {}, requestStatuses[request.status]), el("p", { className: "small" }, owner ? "Ведёт " + owner.name : "Ответственного нет")),
        el("div", { className: "row-actions" }, button(request.status === "new" ? "Взять в работу" : "Изменить", "btn-compact", () => answerRequest(app, request), { id: "answer-" + request.id })));
    })) : empty(base.requests.length ? "Обращений с такими условиями нет." : "Обращений пока нет. Они появятся, когда основатель напишет из своего кабинета.")
  ];
}

export function answerRequest(app, request) {
  const { base } = app;
  const project = base.projects.find(({ id }) => id === request.projectId);
  const found = matchExperts(request, project, base.experts, base.loadOf, app.today());
  const people = base.experts.filter(({ isArchived }) => !isArchived);
  const ordered = [...found.map(({ expert }) => expert), ...people.filter(expert => !found.some(item => item.expert.id === expert.id))];
  const programs = base.catalog.filter(item => !item.isArchived && statusOf(item) !== "closed");
  const form = formOf([
    { key: "status", label: "Статус", type: "select", options: Object.entries(requestStatuses) }, { key: "assigneeId", label: "Ответственный", type: "select", options: [["", "Не назначен"], ...people.map(({ id, name }) => [id, name])] },
    { key: "expertId", label: "Предложить эксперта", type: "select", options: [["", "Не предлагать"], ...ordered.map(expert => [expert.id, expert.name + ": " + expert.skills.join(", ").toLowerCase()])], hint: found.length ? "Сверху те, чья компетенция или отрасль подходит: " + found.slice(0, 2).map(({ expert, reasons }) => expert.name + " (" + reasons[0].toLowerCase() + ")").join(", ") + "." : "Точного совпадения по компетенции нет." },
    { key: "programId", label: "Предложить программу", type: "select", options: [["", "Не предлагать"], ...programs.map(({ id, title }) => [id, title])] },
    { key: "reply", label: "Ответ команде", type: "area", rows: 4, hint: "Этот текст увидит основатель. Внутреннее пишите в заметки." }
  ], { ...request, status: request.status === "new" ? "work" : request.status });
  openDialog(request.projectName + ": " + request.categoryLabel.toLowerCase(), [el("blockquote", {}, request.text), form.nodes], { onSave: () => {
    const { values } = form.read();
    if (["clarify", "solved"].includes(values.status) && !values.reply) return values.status === "clarify" ? "Напишите, что нужно уточнить." : "Напишите команде, чем закончилось.";
    app.store.put("answers", { id: request.id, ...values, solvedAt: values.status === "solved" ? (request.status === "solved" && request.solvedAt) || app.today() : null });
    // Консультация остаётся в истории эксперта, повторное сохранение её не удваивает.
    const expert = base.experts.find(({ id }) => id === values.expertId);
    if (expert && !expert.consultations.some(({ requestId }) => requestId === request.id)) app.store.put("experts", { ...expert, consultations: [...expert.consultations, { requestId: request.id, projectId: request.projectId, at: app.today(), text: "Предложен по запросу: " + request.categoryLabel.toLowerCase() }] });
    app.say("Сохранено. Основатель увидит статус и ответ в своём кабинете.");
  } });
}
