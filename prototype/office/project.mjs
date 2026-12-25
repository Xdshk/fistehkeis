// Карточка проекта. Слова основателя и записи сотрудников показаны раздельно: заметки видит только Офис.
import { stages, projectStatuses, metrics, sayMetric, detailLabels, catalogStage } from "../core/profile.mjs?v=20261226b";
import { recommendOpportunities, statusOf } from "../core/opportunities.mjs?v=20261226b";
import { stateAt, projectHistory, matchExperts, daysBetween, dayOf, requestStatuses } from "../core/office-model.mjs?v=20261226b";
import { drawLine } from "../ui/line-chart.mjs?v=20261226b";
import { el, button, link, empty, table, openDialog, formOf, dateText } from "./kit.mjs?v=20261226b";
import { archive, markStage } from "./registry.mjs?v=20261226b";
import { remind, planContact, addTask, logTouch, taskRow } from "./monitoring.mjs?v=20261226b";
import { answerRequest } from "./requests.mjs?v=20261226b";

const tabs = { "": "Обзор", metrics: "Показатели", history: "История", documents: "Документы", care: "Сопровождение" };
let metricKey = "monthlyRevenue";

export function renderProject(app, id, tab) {
  const { base, today } = app;
  const project = base.projects.find(item => item.id === id);
  if (!project) return [el("h1", {}, "Проект не найден"), el("p", { className: "section-sub" }, "Возможно, он в другой базе: демо и рабочая хранятся раздельно."), link("Открыть реестр", app.href("registry"))];
  const care = base.care[id] ?? {};
  const cohort = base.cohorts.find(item => item.id === project.cohortId);
  const state = stateAt(project, today());
  const tracker = base.experts.find(item => item.id === care.trackerId);
  const mark = care.stageMarks?.at(-1);
  const key = tabs[tab] ? tab : "";
  const about = [state ? stages[state.stage] ?? "Стадия не указана" : "Стадия неизвестна", project.isRevoked ? "Согласие отозвано" : projectStatuses[state?.status] ?? "Нет данных", state ? "Подтверждено " + dateText(state.updatedAt) + (daysBetween(state.updatedAt, today()) > 60 ? ", давно" : "") : "Основатель ещё не присылал данных"];
  return [
    link("← Реестр", app.href("registry"), "back"),
    el("header", { className: "card-head" }, el("div", {}, el("h1", {}, project.name), state?.description ? el("p", { className: "section-sub" }, state.description) : null, el("p", { className: "card-state" }, about.map(text => el("span", {}, text))),
      mark ? el("p", { className: "small" }, "Отметка сотрудника от " + dateText(mark.at) + ": " + stages[mark.stage] + ". " + mark.reason) : null),
      el("div", { className: "head-actions" }, button("Написать команде", "primary", () => remind(app, project), { id: "write-team" }), button("Отметить стадию", "secondary", () => markStage(app, project), { id: "mark-stage" }), button(care.archived ? "Вернуть из архива" : "В архив", "text-btn", () => archive(app, [project], !care.archived), { id: "archive-one" }))),
    tabBar(app, id, key),
    project.isRevoked ? el("p", { className: "project-warning" }, "Основатель отозвал согласие " + dateText(project.revokedAt) + ". Прежние сведения скрыты и не входят в показатели.") : null,
    el("div", { className: "card-body" }, { "": overview, metrics: numbers, history, documents, care: support }[key]({ app, project, state, cohort, care, tracker, today: today() }))
  ];
}
const tabBar = (app, id, key) => el("nav", { className: "segments", "aria-label": "Разделы карточки" }, Object.entries(tabs).map(([name, title]) => el("a", { href: app.href("project/" + encodeURIComponent(id) + (name ? "/" + name : "")), ...(key === name ? { "aria-current": "page" } : {}) }, title)));

const facts = rows => el("dl", { className: "facts" }, rows.map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", { className: value ? "" : "none" }, value || "Нет данных"))));

function overview({ project, state, cohort, tracker }) {
  const isShared = key => state?.sections.includes(key);
  const detail = key => state?.details[key] || (isShared("details") ? "Не заполнено" : "Основатель не передавал");
  return el("div", { className: "card-grid" },
    facts([...["problem", "solution", "audience", "business"].map(key => [detailLabels[key], detail(key)]), ["Команда", state?.details.team || (state?.teamSize ? sayMetric({ unit: "" }, state.teamSize) + " чел." : "")], ["Нужно сейчас", state?.needs.join(", ")]]),
    el("aside", { className: "card-side" }, facts([["Основатель", project.founder], ["Отрасль", state?.industry.join(", ")], ["Университет", project.notStudent ? "Не студенты" : project.university], ["Поток", cohort?.title ?? "Без потока"], ["Трекер", tracker?.name ?? "Не назначен"], ["Контакты", state?.contacts || "Нет разрешения на передачу"],
      ["Согласия", state ? ["Офис", state.consent.experts ? "эксперты" : "", state.consent.partners ? "партнёры" + (state.consent.partnerMoney ? " с выручкой" : " без выручки") : ""].filter(Boolean).join(", ") : ""]])));
}

function numbers({ app, project, today }) {
  const updates = project.updates;
  if (!updates.length) return empty("Показателей ещё нет. Попросите команду обновить данные: текст готов по кнопке «Написать команде».");
  const now = updates.at(-1), first = updates[0];
  const plot = el("div", { className: "growth-plot" });
  const status = el("p", { className: "small", id: "growth-point", role: "status" });
  const metric = metrics.find(({ key }) => key === metricKey);
  const points = updates.map(update => ({ date: dayOf(update.updatedAt), value: update[metricKey] }));
  const isKnown = points.some(({ value }) => value !== null);
  status.textContent = isKnown ? "Разрыв линии: в этом обновлении цифры не было." : "По этому показателю основатель данных не давал.";
  const summary = status.textContent;
  const draw = () => { if (plot.isConnected && isKnown) drawLine(plot, { points, label: metric.label, say: value => sayMetric(metric, value), onPoint: point => { status.textContent = point ? dateText(point.date) + ": " + sayMetric(metric, point.value) : summary; } }); };
  queueMicrotask(draw);
  let width = 0;
  new ResizeObserver(([{ contentRect }]) => { if (Math.round(contentRect.width) !== width) { width = Math.round(contentRect.width); plot.replaceChildren(); draw(); } }).observe(plot);
  const change = ({ key, unit }) => first[key] === null || now[key] === null || first === now ? "" : first[key] === now[key] ? "без изменений" : (now[key] > first[key] ? "+" : "−") + sayMetric({ unit }, Math.abs(now[key] - first[key]));
  return [el("div", { className: "growth" }, el("div", { className: "growth-list", role: "group", "aria-label": "Показатель на графике" }, metrics.map(item => { const node = button("", "growth-item", () => { metricKey = item.key; app.render(); }, { id: "metric-" + item.key, "aria-pressed": String(item.key === metricKey) }); node.append(el("span", {}, item.label), el("b", {}, sayMetric(item, now[item.key]))); return node; })),
    el("figure", { className: "growth-chart" }, el("figcaption", {}, metric.label + (metric.unit ? ", " + metric.unit : "")), plot, status)),
    el("h2", { className: "project-h2" }, "С первого обновления"), table(["Показатель", dateText(first.updatedAt, true), dateText(now.updatedAt, true), "Изменение"], metrics.map(item => [item.label, sayMetric(item, first[item.key]), sayMetric(item, now[item.key]), change(item)])),
    el("p", { className: "small" }, "Выручка указана за месяц, инвестиции и гранты накоплены с начала проекта.")];
}

function history({ project, cohort, care, today }) {
  const events = projectHistory(project, cohort, care, today);
  if (!events.length) return empty("Событий пока нет.");
  const by = { founder: "со слов основателя", staff: "сотрудник", program: "программа" };
  return el("ol", { className: "history" }, events.map(({ at, title, detail, by: who }) => el("li", {}, el("time", { dateTime: at }, dateText(at)), el("div", {}, el("p", {}, el("b", {}, title), el("span", { className: "small" }, " " + by[who])), detail ? el("p", { className: "small" }, detail) : null))));
}

function documents({ state }) {
  if (!state?.sections.includes("documents")) return empty("Основатель не передавал лист проекта и заявки. Исходные файлы в кабинет не попадают никогда: презентацию команда присылает сама.");
  return [el("h2", { className: "project-h2" }, "Лист проекта"), state.sheet ? el("div", { className: "sheet-text" }, state.sheet) : empty("Лист ещё не собран."),
    el("h2", { className: "project-h2" }, "Заявки"), state.applications.length ? el("ul", { className: "plain" }, state.applications.map(text => el("li", {}, text))) : el("p", { className: "small" }, "Заявок в списке основателя нет.")];
}

function support({ app, project, state, care, tracker, today }) {
  const { base, store } = app;
  const own = list => list.filter(item => item.projectId === project.id);
  const people = el("select", { id: "care-tracker" }, el("option", { value: "" }, "Не назначен"), base.experts.filter(({ role, isArchived }) => role === "tracker" && !isArchived).map(({ id, name }) => el("option", { value: id }, name)));
  people.value = tracker?.id ?? "";
  people.addEventListener("change", () => { app.saveCare(project.id, { trackerId: people.value || null }); });
  const tasks = own(base.tasks).sort((a, b) => a.done - b.done || String(a.due).localeCompare(String(b.due)));
  const notes = own(base.notes).sort((a, b) => b.at.localeCompare(a.at));
  const touches = own(base.touches).sort((a, b) => b.at.localeCompare(a.at));
  const requests = own(base.requests);
  const programs = state ? recommendOpportunities({ about: state.description, name: project.name, ask: state.needs.join(", ") }, { items: base.catalog.filter(item => !item.isArchived && statusOf(item) !== "closed"), known: { stage: catalogStage[state.stage], domains: base.domainsOf(state.industry), goals: base.goalsOf(state.needs) } }).items.slice(0, 4) : [];
  const experts = matchExperts({ category: requests[0]?.category ?? base.categoryOf(state?.needs ?? []) }, project, base.experts, base.loadOf, today).slice(0, 3);
  const addNote = () => { const form = formOf([{ key: "text", label: "Заметка", type: "area", required: true, rows: 4 }]); openDialog("Внутренняя заметка", [el("p", { className: "small" }, "Её увидят только сотрудники. Основателю, экспертам и партнёрам она не показывается."), form.nodes], { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; store.put("notes", { projectId: project.id, at: today, author: "Сотрудник ОСП", text: values.text }); } }); };
  return el("div", { className: "care" },
    el("section", {}, el("h2", {}, "Кто ведёт"), el("div", { className: "form-row" }, el("label", { htmlFor: "care-tracker" }, "Ответственный трекер"), people), el("p", { className: "small" }, "Имя трекера видно основателю."),
      el("h2", {}, "Следующая встреча"), el("p", {}, care.nextContact ? dateText(care.nextContact) : "Не назначена"), button(care.nextContact ? "Перенести" : "Назначить", "btn-compact", () => planContact(app, project), { id: "plan-contact" })),
    el("section", {}, el("h2", {}, "Задачи"), tasks.length ? el("ul", { className: "plain" }, tasks.map(task => taskRow(app, task))) : el("p", { className: "small" }, "Задач нет."), button("Добавить задачу", "btn-compact", () => addTask(app, project), { id: "add-task" })),
    el("section", {}, el("h2", {}, "Запросы команды"), requests.length ? el("ul", { className: "plain" }, requests.map(request => el("li", {}, el("p", {}, request.text), el("p", { className: "small" }, request.categoryLabel + ", " + requestStatuses[request.status].toLowerCase()), button("Ответить", "text-btn", () => answerRequest(app, request), { id: "answer-" + request.id })))) : el("p", { className: "small" }, "Обращений не было.")),
    el("section", {}, el("h2", {}, "Внутренние заметки"), el("p", { className: "small" }, "Только для сотрудников."), notes.length ? el("ul", { className: "plain" }, notes.map(note => el("li", {}, el("p", {}, note.text), el("p", { className: "small" }, dateText(note.at) + ", " + note.author)))) : null, button("Добавить заметку", "btn-compact", addNote, { id: "add-note" })),
    el("section", {}, el("h2", {}, "Взаимодействия"), touches.length ? el("ul", { className: "plain" }, touches.map(touch => el("li", {}, el("p", {}, touch.text), el("p", { className: "small" }, dateText(touch.at))))) : el("p", { className: "small" }, "Записей нет."), button("Записать ответ или встречу", "btn-compact", () => logTouch(app, project), { id: "log-touch" })),
    el("section", {}, el("h2", {}, "Подходящие программы"), programs.length ? el("ul", { className: "plain" }, programs.map(item => el("li", {}, el("a", { href: item.url, target: "_blank", rel: "noopener", className: "inline-link" }, item.title), el("p", { className: "small" }, item.reason)))) : el("p", { className: "small" }, "Подбор появится, когда основатель пришлёт стадию и отрасль."),
      el("h2", {}, "Подходящие эксперты"), experts.length ? el("ul", { className: "plain" }, experts.map(({ expert, reasons }) => el("li", {}, link(expert.name, app.href("experts", { q: expert.name })), el("p", { className: "small" }, reasons.join(". "))))) : el("p", { className: "small" }, "В базе нет эксперта с нужной компетенцией."), state && !state.consent.experts ? el("p", { className: "small" }, "Команда не разрешала показывать данные экспертам. Сначала спросите её.") : null));
}
