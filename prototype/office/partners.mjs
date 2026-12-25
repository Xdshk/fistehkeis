// Партнёры: запрос компании, подбор по открытым правилам, подборка в PDF. Ниже отдельно задачи «Продуктового полигона».
import { stages, sayMetric } from "../core/profile.mjs?v=20261226a";
import { domainLabels } from "../core/opportunities.mjs?v=20261226a";
import { matchPartner, partnerCard } from "../core/office-model.mjs?v=20261226a";
import { el, button, link, empty, panel, openDialog, formOf, dateText, copy, printPage, plural, projectsWord, portion } from "./kit.mjs?v=20261226a";

export const partnerStatuses = { new: "Новый запрос", select: "Подбор проектов", intro: "Знакомство", talks: "Переговоры", pilot: "Пилот", deal: "Сделка", done: "Завершено" };
const hypotheses = { testing: "Проверяется", confirmed: "Подтверждена", rejected: "Не подтверждена" };
const decisions = { wait: "Решение ещё не принято", pilot: "Запускаем пилот", stop: "Пилота не будет" };
const picks = new Map();

export function renderPartners(app, id) {
  const { base } = app;
  if (id === "polygon") return renderPolygon(app);
  if (id) return renderRequest(app, base.partners.find(item => item.id === id));
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Корпоративные партнёры"), el("p", { className: "section-sub" }, "Запрос компании, подходящие проекты и чем закончилось знакомство.")), el("div", { className: "head-actions" }, button("Новый запрос", "primary", () => editRequest(app), { id: "add-partner" }))),
    base.partners.length ? el("ul", { className: "people" }, [...base.partners].sort((a, b) => (a.status === "done") - (b.status === "done") || a.due.localeCompare(b.due)).map(item => el("li", {},
      el("div", {}, link(item.company, app.href("partners/" + item.id), "row-title"), el("p", { className: "small" }, domainLabels[item.industry] ?? "Любая отрасль")), el("p", {}, item.task), el("div", {}, el("p", {}, partnerStatuses[item.status]), el("p", { className: "small" }, (item.due < app.today() ? "Срок прошёл " : "До ") + dateText(item.due, true))), el("p", { className: "small" }, item.picked.length ? "В подборке: " + item.picked.length : "Подборки нет"))))
      : empty("Запросов пока нет. Создайте первый, и кабинет подберёт проекты из реестра."),
    el("p", { className: "polygon-link" }, link("Продуктовый полигон", app.href("partners/polygon")), " — задачи компаний, которые проверяют студенческие команды. Записей: " + base.polygon.length + ".")
  ];
}

function editRequest(app, item = null) {
  const people = app.base.experts.filter(({ isArchived }) => !isArchived);
  const form = formOf([{ key: "company", label: "Компания", required: true }, { key: "industry", label: "Отрасль", type: "select", options: [["", "Любая"], ...Object.entries(domainLabels)] }, { key: "task", label: "Бизнес-задача", type: "area", required: true },
    { key: "technology", label: "Какая технология нужна", type: "area", rows: 2, hint: "Обычными словами через запятую: по ним ищем совпадения в описаниях проектов." }, { key: "stages", label: "Допустимые стадии", type: "checks", options: Object.entries(stages) }, { key: "pilot", label: "Требования к пилоту", type: "area", rows: 2, optional: true },
    { key: "budget", label: "Бюджет, ₽", type: "number", optional: true, hint: "Если не известен, оставьте пустым." }, { key: "due", label: "Срок", type: "date", required: true }, { key: "ownerId", label: "Ответственный", type: "select", options: [["", "Не назначен"], ...people.map(({ id, name }) => [id, name])] }], item ?? {});
  openDialog(item ? "Изменить запрос" : "Запрос компании", form.nodes, { onSave: () => {
    const { values, problem } = form.read();
    if (problem) return problem;
    const saved = app.store.put("partners", { status: "new", picked: [], results: [], createdAt: app.today(), ...item, ...values });
    if (!item) app.go("partners/" + saved.id);
    app.say("Запрос сохранён.");
  } });
}

function renderRequest(app, item) {
  const { base } = app;
  if (!item) return [el("h1", {}, "Запрос не найден"), link("Все запросы", app.href("partners"))];
  const today = app.today();
  const active = base.projects.filter(({ id }) => !base.care[id]?.archived);
  const { rows, hidden } = matchPartner(item, active, today);
  if (!picks.has(item.id)) picks.set(item.id, new Set(item.picked));
  const picked = picks.get(item.id);
  // Согласие могли отозвать после подбора: такие проекты наружу не уходят.
  const ready = active.filter(({ id }) => picked.has(id)).map(project => ({ project, card: partnerCard(project, today) })).filter(({ card }) => card);
  for (const id of [...picked]) if (!ready.some(({ project }) => project.id === id)) picked.delete(id);
  const status = el("select", { id: "partner-status" }, Object.entries(partnerStatuses).map(([key, title]) => el("option", { value: key }, title)));
  status.value = item.status;
  status.addEventListener("change", () => app.store.put("partners", { ...item, status: status.value }));
  const row = ({ project, state, met, ask }) => {
    const box = el("input", { type: "checkbox", id: "match-" + project.id, checked: picked.has(project.id) });
    box.addEventListener("change", () => { box.checked ? picked.add(project.id) : picked.delete(project.id); app.store.put("partners", { ...item, picked: [...picked], status: item.status === "new" ? "select" : item.status }); });
    return el("li", { className: picked.has(project.id) ? "is-chosen" : "" }, el("label", { className: "match-name" }, box, el("b", {}, project.name)), el("p", { className: "small" }, state.description),
      el("div", { className: "match-rules" }, el("div", {}, el("h3", {}, "Подходит: " + met.length), el("ul", {}, met.map(text => el("li", {}, text)))), ask.length ? el("div", {}, el("h3", {}, "Уточнить: " + ask.length), el("ul", {}, ask.map(text => el("li", {}, text)))) : null), link("Открыть карточку", app.href("project/" + encodeURIComponent(project.id))));
  };
  const [shown, more] = portion(app, "match", rows, 10);
  return [link("← Все запросы", app.href("partners"), "back"),
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, item.company), el("p", { className: "section-sub" }, item.task)), el("div", { className: "head-actions" }, button("Изменить запрос", "secondary", () => editRequest(app, item), { id: "edit-partner" }))),
    el("dl", { className: "facts is-row" }, [["Отрасль", domainLabels[item.industry] ?? "Любая"], ["Технология", item.technology || "Не указана"], ["Стадии", item.stages.map(key => stages[key]).join(", ") || "Любые"], ["Пилот", item.pilot || "Без условий"], ["Бюджет", item.budget === null ? "Не известен" : sayMetric({ unit: "₽" }, item.budget)], ["Срок", dateText(item.due)], ["Ответственный", base.experts.find(({ id }) => id === item.ownerId)?.name ?? "Не назначен"]].map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value)))),
    el("div", { className: "partner-bar" }, el("label", { htmlFor: "partner-status" }, "Статус"), status, el("p", { role: "status" }, "В подборке: " + ready.length), button("Подборка в PDF", "primary", () => printPack(item, ready, today), { id: "print-pack", disabled: !ready.length }), button("Сопроводительное письмо", "secondary", () => letter(item, ready), { id: "partner-letter", disabled: !ready.length }), button("Записать результат", "text-btn", () => logResult(app, item), { id: "partner-result" })),
    item.results.length ? panel("Что уже было", "", el("ol", { className: "history" }, [...item.results].reverse().map(({ at, text }) => el("li", {}, el("time", {}, dateText(at)), el("p", {}, text))))) : null,
    el("h2", { className: "project-h2" }, "Подходящие проекты"),
    el("p", { className: "small" }, "Порядок зависит от числа выполненных условий. " + (hidden ? "Ещё " + plural(hidden, "проект подходит", "проекта подходят", "проектов подходят") + " по описанию, но основатели не разрешили показывать их партнёрам." : "Здесь только те, кто разрешил показ партнёрам.")),
    rows.length ? el("ul", { className: "matches" }, shown.map(row)) : empty("Подходящих проектов с согласием на показ нет. Ослабьте условия или спросите согласие у команд."), more];
}

/** Лист для компании собирается только из partnerCard: контактов там нет, выручка только с разрешения. */
function printPack(item, ready, today) {
  printPage("Подборка для " + item.company, el("header", {}, el("p", {}, "Офис сопровождения предпринимательства МФТИ"), el("h1", {}, "Подборка проектов"), el("p", {}, "Для: " + item.company + ". " + dateText(today))), el("section", {}, el("h2", {}, "Задача"), el("p", {}, item.task)),
    ready.map(({ card }) => el("section", { className: "pack" }, el("h2", {}, card.name), el("p", {}, card.description), card.solution ? el("p", { className: "lines" }, card.solution) : null, el("dl", {}, [["Отрасль", card.industry], ["Стадия", card.stage], ["Опыт пилотов", card.pilots], ...(card.revenue === null ? [] : [["Выручка в месяц", sayMetric({ unit: "₽" }, card.revenue)]]), ["Данные подтверждены", dateText(card.checkedAt)]].map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value || "Не указана")))))),
    el("footer", {}, "Сведения предоставили команды и разрешили показать их партнёрам. Контакты передаются после согласия команды на знакомство." + (item.id.startsWith("demo-") ? " Демоданные: компания, проекты и цифры вымышлены." : "")));
}
function letter(item, ready) {
  const text = "Здравствуйте!\n\nВы обращались в МФТИ с задачей: " + item.task.replace(/[.\s]+$/u, "") + ".\n\nМы подобрали " + projectsWord(ready.length) + ":\n" + ready.map(({ card }) => "— " + card.name + ": " + card.description.replace(/[.\s]+$/u, "") + ". Стадия: " + card.stage + ".").join("\n") + "\n\nКоманды согласны на показ этих сведений. Напишите, с кем вас познакомить, и мы организуем встречу.\n\nОфис сопровождения предпринимательства МФТИ";
  const area = el("textarea", { id: "partner-letter-text", className: "form-area", rows: 14, value: text });
  const status = el("p", { className: "hint", role: "status" });
  openDialog("Сопроводительное письмо", [el("p", { className: "small" }, "Кабинет ничего не отправляет. Проверьте текст и отправьте его сами."), el("div", { className: "form-row" }, el("label", { htmlFor: "partner-letter-text" }, "Текст письма"), area), button("Скопировать", "btn-compact", () => copy(area.value, status, area), { id: "copy-letter" }), status]);
}
function logResult(app, item) {
  const form = formOf([{ key: "status", label: "Новый статус", type: "select", options: Object.entries(partnerStatuses) }, { key: "text", label: "Чем закончилось", type: "area", required: true }], { status: item.status });
  openDialog("Результат: " + item.company, form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; app.store.put("partners", { ...item, status: values.status, results: [...item.results, { at: app.today(), text: values.text }] }); app.say("Результат записан."); } });
}

function renderPolygon(app) {
  const { base } = app;
  const name = id => base.experts.find(expert => expert.id === id)?.name;
  return [link("← Партнёры", app.href("partners"), "back"),
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Продуктовый полигон"), el("p", { className: "section-sub" }, "10-недельная проверка задачи компании студенческой командой: критерий, результат и решение о пилоте.")), el("div", { className: "head-actions" }, button("Новая задача", "primary", () => editTask(app), { id: "add-polygon" }))),
    base.polygon.length ? el("ul", { className: "matches" }, base.polygon.map(item => el("li", {}, el("b", {}, item.task), el("p", { className: "small" }, item.company), el("dl", { className: "facts is-row" }, [["Представитель компании", item.representative], ["Команда", item.team], ["Трекер", name(item.trackerId)], ["Критерий успеха", item.criterion], ["Гипотеза", hypotheses[item.hypothesis]], ["Результаты", item.results], ["Решение", decisions[item.decision] + ", срок " + dateText(item.decisionAt)], ["Что дальше", item.future]].map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", { className: value ? "" : "none" }, value || "Пока пусто")))),
      el("div", { className: "row-actions" }, button("Изменить", "btn-compact", () => editTask(app, item), { id: "polygon-" + item.id }), item.projectId ? link("Карточка проекта", app.href("project/" + encodeURIComponent(item.projectId))) : null)))) : empty("Задач пока нет.")];
}
function editTask(app, item = null) {
  const { base } = app;
  const form = formOf([{ key: "company", label: "Компания", required: true }, { key: "task", label: "Задача", type: "area", required: true, rows: 2 }, { key: "representative", label: "Представитель компании", hint: "Должность или роль." }, { key: "team", label: "Студенческая команда" }, { key: "projectId", label: "Проект в реестре", type: "select", options: [["", "Ещё нет"], ...base.projects.map(({ id, name }) => [id, name])] },
    { key: "trackerId", label: "Трекер", type: "select", options: [["", "Не назначен"], ...base.experts.filter(({ role }) => role === "tracker").map(({ id, name }) => [id, name])] }, { key: "criterion", label: "Согласованный критерий успеха", type: "area", required: true, rows: 2 }, { key: "decisionAt", label: "Дата решения", type: "date", required: true },
    { key: "hypothesis", label: "Гипотеза", type: "select", options: Object.entries(hypotheses) }, { key: "results", label: "Результаты тестирования", type: "area", rows: 2 }, { key: "decision", label: "Решение о пилоте", type: "select", options: Object.entries(decisions) }, { key: "future", label: "Дальнейшая судьба", type: "area", rows: 2 }], item ?? {});
  openDialog(item ? "Изменить задачу" : "Задача компании", form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; if (values.decision !== "wait" && !values.results) return "Сначала запишите результаты: решение принимают по критерию."; app.store.put("polygon", { ...item, ...values }); app.say("Задача сохранена."); } });
}
