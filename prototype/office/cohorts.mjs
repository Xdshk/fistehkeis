// Программы и потоки: путь команд, доли со знаменателем и сравнение потоков.
import { cohortFunnel, share, checkpointSummary } from "../core/office-model.mjs?v=20261226b";
import { el, button, link, empty, panel, openDialog, formOf, dateText, projectsWord } from "./kit.mjs?v=20261226b";
import { compareCohorts } from "./overview.mjs?v=20261226b";

export function renderCohorts(app, id) {
  const { base } = app;
  if (id) return renderCohort(app, base.cohorts.find(cohort => cohort.id === id));
  const projects = base.projects.filter(project => !base.care[project.id]?.archived);
  const head = el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Программы и потоки"), el("p", { className: "section-sub" }, "Как команды проходят путь от заявки до работы через год.")), el("div", { className: "head-actions" }, button("Добавить поток", "secondary", () => editCohort(app), { id: "add-cohort" })));
  if (!base.cohorts.length) return [head, empty("Потоков пока нет. Добавьте поток, а затем привяжите к нему проекты.")];
  return [head,
    el("ul", { className: "people cohorts" }, base.cohorts.map(cohort => { const own = projects.filter(({ cohortId }) => cohortId === cohort.id); return el("li", {}, el("div", {}, link(cohort.title, app.href("cohorts/" + cohort.id), "row-title"), el("p", { className: "small" }, dateText(cohort.startedAt) + " — " + (cohort.finishedAt ? dateText(cohort.finishedAt) : "идёт"))), el("p", {}, projectsWord(own.length)), el("p", { className: "small" }, cohort.applied === null ? "Число заявок не указано" : "Заявок: " + cohort.applied)); })),
    panel("Сравнение потоков", "Старшему потоку было больше времени на продажи и инвестиции, поэтому сравнивайте одинаковые сроки. Данные не показывают, что результат вызвала программа.", compareCohorts(app, base.cohorts, projects, null, true)),
    el("p", { className: "small" }, "Заявки это количество заявок, остальные строки это проекты. Этапы MVP, пилота, продаж и инвестиций считаются достигнутыми, если это случилось хотя бы раз.")];
}

function renderCohort(app, cohort) {
  if (!cohort) return [el("h1", {}, "Поток не найден"), link("Все потоки", app.href("cohorts"))];
  const { base } = app;
  const projects = base.projects.filter(project => !base.care[project.id]?.archived);
  const { steps, later } = cohortFunnel(cohort, projects, app.today());
  const line = ({ label, count, ids, base: from, baseLabel, note }) => {
    const fill = el("i", {});
    fill.style.width = (from ? count / from * 100 : 100) + "%";
    return el("li", {}, el("span", { className: "step-label" }, label), count === null ? el("span", {}, "Нет данных") : ids ? button(String(count), "step-count", () => app.showProjects(label, ids), { disabled: !ids.length }) : el("b", { className: "step-count" }, String(count)),
      el("span", { className: "bar-track" }, count === null ? null : fill), el("span", { className: "small" }, [from ? share(count, from) + " от " + from + " " + baseLabel : "", note].filter(Boolean).join(", ")));
  };
  return [link("← Все потоки", app.href("cohorts"), "back"),
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, cohort.title), el("p", { className: "section-sub" }, "Старт " + dateText(cohort.startedAt) + (cohort.demoDayAt ? ", демо-день " + dateText(cohort.demoDayAt) : "") + (cohort.finishedAt ? ", завершение " + dateText(cohort.finishedAt) : ""))),
      el("div", { className: "head-actions" }, button("Изменить поток", "secondary", () => editCohort(app, cohort), { id: "edit-cohort" }), link("До и после", app.href("progress", { cohort: cohort.id }), "btn-compact"), link("Реестр потока", app.href("registry", { cohort: cohort.id }), "btn-compact"), link("Отчёт", app.href("reports", { kind: "cohort", cohort: cohort.id }), "btn-compact"))),
    panel("Путь потока", "Длина полосы это доля от числа, указанного рядом.", el("ol", { className: "path-steps" }, steps.map(line))),
    panel("Продолжают работать", "Только те, кто ответил в срок. Про остальных данных нет.", el("ul", { className: "path-steps" }, later.map(item => el("li", {}, el("span", { className: "step-label" }, "Через " + item.label), item.due.length ? button(String(item.active.length), "step-count", () => app.showProjects("Работают через " + item.label, item.active), { disabled: !item.active.length }) : el("span", { className: "step-count" }, "—"), el("span", { className: "bar-track" }, item.answered.length ? bar(item.active.length / item.answered.length) : null),
      el("span", { className: "small" }, item.due.length ? share(item.active.length, item.answered.length) + " от " + item.answered.length + " ответивших, ответили " + item.answered.length + " из " + item.due.length : item.notYet.length ? "Срок ещё не наступил" : "Нет выпускников")))))];
}
const bar = part => { const node = el("i", {}); node.style.width = part * 100 + "%"; return node; };

function editCohort(app, cohort = null) {
  const form = formOf([{ key: "program", label: "Программа", required: true }, { key: "title", label: "Название потока", required: true }, { key: "applied", label: "Подано заявок", type: "number", optional: true, hint: "Если число неизвестно, оставьте пустым: это не ноль." },
    { key: "selectedAt", label: "Дата отбора", type: "date", required: true }, { key: "startedAt", label: "Старт", type: "date", required: true }, { key: "demoDayAt", label: "Демо-день", type: "date", optional: true }, { key: "finishedAt", label: "Завершение", type: "date", optional: true }], cohort ?? {});
  openDialog(cohort ? "Изменить поток" : "Новый поток", form.nodes, { onSave: () => {
    const { values, problem } = form.read();
    if (problem) return problem;
    const dates = [values.selectedAt, values.startedAt, values.demoDayAt, values.finishedAt].filter(Boolean);
    if (dates.some((date, index) => index && date < dates[index - 1])) return "Даты должны идти по порядку: отбор, старт, демо-день, завершение.";
    if (app.base.cohorts.some(item => item.id !== cohort?.id && item.title.toLowerCase() === values.title.toLowerCase())) return "Поток с таким названием уже есть.";
    app.store.put("cohorts", { ...cohort, ...values, demoDayAt: values.demoDayAt || null, finishedAt: values.finishedAt || null, year: Number(values.startedAt.slice(0, 4)) });
    app.say("Поток сохранён.");
  } });
}
export { checkpointSummary };
