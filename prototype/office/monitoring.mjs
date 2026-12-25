// Мониторинг выпускников: контрольные сроки, напоминания и следующий контакт. Молчание не считаем закрытием.
import { stages, projectStatuses } from "../core/profile.mjs?v=20261225p";
import { checkpoints, checkpointOf, checkpointSummary, stateAt, reminderText, milestones, daysBetween, dayOf, addDays, share } from "../core/office-model.mjs?v=20261225p";
import { el, button, link, empty, panel, table, openDialog, formOf, dateText, copy, projectsWord, portion } from "./kit.mjs?v=20261225p";

const signals = {
  "": ["Все выпускники", () => true], fresh: ["Обновились за 30 дней", ({ quiet }) => quiet !== null && quiet <= 30], silent: ["Молчат больше 60 дней", ({ quiet, status }) => status !== "closed" && (quiet === null || quiet > 60)],
  sale: ["Есть первая продажа", ({ sale }) => sale], working: ["Продолжают работу", ({ status }) => status === "active"], money: ["Нашли инвестиции", ({ investment }) => investment], paused: ["Приостановили", ({ status }) => status === "paused"], closed: ["Сообщили о закрытии", ({ status }) => status === "closed"]
};

export function renderMonitoring(app) {
  const { base } = app;
  const today = app.today();
  const projects = app.pick(app.filters()).filter(({ part }) => part?.finished);
  const rows = projects.map(project => {
    const state = stateAt(project, today);
    return { project, state, cohort: base.cohorts.find(({ id }) => id === project.cohortId), quiet: state ? daysBetween(state.updatedAt, today) : null, status: state?.status ?? null, sale: Boolean(milestones.sale.at(project, today)), investment: Boolean(milestones.investment.at(project, today)), care: base.care[project.id] ?? {} };
  }).sort((a, b) => (b.quiet ?? 1e9) - (a.quiet ?? 1e9));
  const chosen = signals[app.route().params.signal] ? app.route().params.signal : "";
  const shown = rows.filter(signals[chosen][1]);
  const [listed, more] = portion(app, "graduates", shown);
  const head = [el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Выпускники"), el("p", { className: "section-sub" }, "Кто продолжает после программы и кому пора написать. Если команда молчит, это не значит, что проект закрылся."))), app.filterBar(["cohort", "program", "stage", "industry", "tracker"])];
  if (!projects.length) return [...head, empty("Среди выбранных проектов нет завершивших программу.")];

  const summaries = checkpoints.map(days => checkpointSummary(projects, base.cohorts, days, today));
  const number = (title, ids) => button(String(ids.length), "text-btn", () => app.showProjects(title, ids), { disabled: !ids.length, "aria-label": title + ": " + ids.length });
  return [...head,
    panel("Контрольные сроки", "Ответ засчитан, если обновление пришло в пределах 15 дней от срока. Доля работающих считается только от ответивших.",
      table(["Срок", "Наступил", "Ответили", "Из них работают", "Молчат", "Ещё не наступил"], summaries.map(item => [item.days + " дней", number("Срок наступил, " + item.days + " дней", item.due),
        el("div", { className: "share" }, number("Ответили, " + item.days + " дней", item.answered), item.due.length ? el("span", { className: "small" }, share(item.answered.length, item.due.length) + " от " + item.due.length) : null),
        el("div", { className: "share" }, number("Работают, " + item.days + " дней", item.active), item.answered.length ? el("span", { className: "small" }, share(item.active.length, item.answered.length) + " от " + item.answered.length) : null),
        number("Не ответили в срок, " + item.days + " дней", item.due.filter(id => !item.answered.includes(id))), number("Срок не наступил, " + item.days + " дней", item.notYet)]))),
    el("div", { className: "signal-row", role: "group", "aria-label": "Показать выпускников" }, Object.entries(signals).map(([key, [title, test]]) => button(title + " " + rows.filter(test).length, "chip-btn", () => app.setParams({ signal: key }), { id: "signal-" + (key || "all"), "aria-pressed": String(key === chosen) }))),
    el("p", { className: "small marks-key" }, "Кружки: сроки 30, 60, 90, 180 и 365 дней. Белый: ответили в срок. С обводкой: ответили позже или ещё ждём. Перечёркнут: молчат. Бледный: срок не наступил."),
    shown.length ? el("ul", { className: "people" }, listed.map(({ project, state, cohort, quiet, status, care }) => {
      const passed = checkpoints.map(days => ({ days, ...checkpointOf(project, cohort, days, today) }));
      const says = { answered: "ответили", late: "ответили позже", silent: "молчат", waiting: "ждём ответ", future: "не наступил" };
      return el("li", {}, el("div", {}, link(project.name, app.href("project/" + encodeURIComponent(project.id)), "row-title"), el("p", { className: "small" }, [cohort?.title, state ? [stages[state.stage], projectStatuses[status]].filter(Boolean).join(", ") : "Нет данных"].filter(Boolean).join(" · "))),
        el("ol", { className: "marks", "aria-label": "Контрольные сроки" }, passed.map(({ days, state: mark }) => el("li", { className: "is-" + mark, title: days + " дней: " + says[mark] }, el("span", {}, String(days)), el("span", { className: "sr" }, " дней: " + says[mark])))),
        el("div", {}, el("p", {}, state ? "Подтверждено " + dateText(state.updatedAt, true) : "Ещё не подтверждали"), el("p", { className: "small" }, care.nextContact ? "Связаться " + dateText(care.nextContact, true) : quiet > 60 && status !== "closed" ? "Контакт не назначен" : "")),
        el("div", { className: "row-actions" }, button("Напомнить", "btn-compact", () => remind(app, project), { id: "remind-" + project.id }), button("Дата контакта", "text-btn", () => planContact(app, project), { id: "contact-" + project.id }), button("Задача", "text-btn", () => addTask(app, project), { id: "task-" + project.id }), button("Записать ответ", "text-btn", () => logTouch(app, project), { id: "touch-" + project.id })));
    })) : empty("В этой группе никого нет."), more,
  ];
}

export function remind(app, project) {
  const cohort = base(app).cohorts.find(({ id }) => id === project.cohortId);
  const isGraduate = project.part?.finished && cohort?.finishedAt < app.today();
  const area = el("textarea", { id: "reminder", className: "form-area", rows: 7, value: reminderText(project, isGraduate ? cohort : null, app.today()) });
  const status = el("p", { className: "hint", role: "status" });
  const contacts = stateAt(project, app.today())?.contacts;
  openDialog("Напоминание: " + project.name, [el("p", { className: "small" }, (contacts ? "Контакты, которые передал основатель: " + contacts + ". " : "Основатель не передавал контакты. ") + "Кабинет сам ничего не отправляет: скопируйте текст и отправьте его сами."), el("div", { className: "form-row" }, el("label", { htmlFor: "reminder" }, "Текст"), area), el("div", { className: "dialog-tools" }, button("Скопировать", "btn-compact", () => copy(area.value, status, area), { id: "copy-reminder" })), status],
    { save: "Отметить, что отправлено", onSave: () => { app.store.put("touches", { projectId: project.id, at: app.today(), kind: "reminder", text: "Отправили напоминание обновить данные" }); app.saveCare(project.id, { nextContact: addDays(app.today(), 7) }); app.say("Записано. Следующий контакт через неделю."); } });
}
const base = app => app.base;
export function planContact(app, project) {
  const form = formOf([{ key: "date", label: "Дата следующего контакта", type: "date", required: true }], { date: base(app).care[project.id]?.nextContact ?? addDays(app.today(), 7) });
  openDialog("Следующий контакт: " + project.name, form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; if (values.date < app.today()) return "Эта дата уже прошла."; app.saveCare(project.id, { nextContact: values.date }); app.say("Дата контакта сохранена: " + dateText(values.date) + "."); } });
}
export function addTask(app, project) {
  const form = formOf([{ key: "title", label: "Что сделать", required: true }, { key: "due", label: "Срок", type: "date", required: true }], { due: addDays(app.today(), 7) });
  openDialog("Задача: " + project.name, form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; app.store.put("tasks", { projectId: project.id, ...values, done: false }); app.say("Задача добавлена."); } });
}
export function logTouch(app, project) {
  const form = formOf([{ key: "at", label: "Дата", type: "date", required: true }, { key: "text", label: "Что ответили или о чём договорились", type: "area", required: true }], { at: app.today() });
  openDialog("Записать ответ: " + project.name, [el("p", { className: "small" }, "Запись видят только сотрудники. Показатели она не меняет: их подтверждает основатель."), form.nodes], { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; if (values.at > app.today()) return "Дата ещё не наступила."; app.store.put("touches", { projectId: project.id, kind: "answer", ...values }); app.say("Ответ записан."); } });
}
export function taskRow(app, task) {
  const box = el("input", { type: "checkbox", id: "done-" + task.id, checked: task.done });
  box.addEventListener("change", () => app.store.put("tasks", { ...task, done: box.checked }));
  return el("li", {}, el("label", { className: "check" }, box, el("span", { className: task.done ? "is-done" : "" }, task.title, el("span", { className: "small" }, task.done ? "Сделано" : (task.due < app.today() ? "Просрочено, было до " : "До ") + dateText(task.due)))));
}
export { projectsWord, dayOf };
