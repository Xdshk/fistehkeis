// Внешние проекты: команды из других вузов и не студенты, которые сами поделились сведениями.
import { sources, stages } from "../core/profile.mjs?v=20261226a";
import { isExternal, stateAt, share, dayOf } from "../core/office-model.mjs?v=20261226a";
import { el, button, link, empty, panel, bars, dateText, plural } from "./kit.mjs?v=20261226a";

export function renderExternal(app) {
  const { base, today } = app;
  const all = base.projects.filter(({ id }) => !base.care[id]?.archived);
  const own = all.filter(project => isExternal(project));
  const unknown = all.filter(({ university, notStudent }) => !university && !notStudent);
  const head = el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Внешние проекты"), el("p", { className: "section-sub" }, "Команды не из МФТИ. Вуз и источник указывает сам основатель, это необязательно." + (app.isDemo ? " Вузы и ответы в демобазе вымышлены." : ""))));
  if (!own.length) return [head, empty("Таких проектов пока нет. Они появятся, когда основатель укажет вуз или отметит «не студент» и разрешит передать это Офису." + (unknown.length ? " Без ответа о вузе: " + unknown.length + "." : ""))];
  const ids = list => list.map(({ id }) => id);
  const contacts = project => base.requests.filter(({ projectId }) => projectId === project.id).length + new Set(project.updates.map(({ updatedAt }) => dayOf(updatedAt))).size;
  const applied = own.filter(({ part }) => part?.appliedAt), joined = own.filter(({ part }) => part?.started), again = own.filter(project => contacts(project) > 1);
  const facts = [["Поделились сведениями", own, plural(own.length, "внешний проект", "внешних проекта", "внешних проектов") + " из " + all.length], ["Подали заявку", applied, share(applied.length, own.length) + " от " + own.length], ["Перешли в программу", joined, share(joined.length, applied.length) + " от " + applied.length + " подавших"], ["Возвращаются", again, share(again.length, own.length) + ", больше одного обновления или запроса"]];
  const group = keyOf => { const map = new Map(); for (const project of own) map.set(keyOf(project), [...(map.get(keyOf(project)) ?? []), project.id]); return [...map].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ru")).map(([label, list]) => ({ label, value: list.length, onClick: () => app.showProjects(label, list) })); };
  return [head,
    el("dl", { className: "progress-facts" }, facts.map(([label, list, note]) => el("div", {}, el("dt", {}, label), el("dd", {}, button(String(list.length), "text-btn", () => app.showProjects(label, ids(list)), { disabled: !list.length, "aria-label": label + ": " + list.length })), el("dd", { className: "small" }, note)))),
    el("div", { className: "panels" }, panel("Откуда команды", "По ответу основателя.", bars(group(project => (project.notStudent ? "Не студенты" : project.university)))), panel("Как узнали об ОСП", "Вопрос необязательный, пустой ответ так и показан.", bars(group(project => sources[project.source] ?? "Не указали")))),
    el("h2", { className: "project-h2" }, "Проекты"),
    el("ul", { className: "people cohorts" }, [...own].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name, "ru")).map(project => { const state = stateAt(project, today()); return el("li", {}, el("div", {}, link(project.name, app.href("project/" + encodeURIComponent(project.id)), "row-title"), el("p", { className: "small" }, state?.description ?? "Описание не передано")), el("p", {}, project.notStudent ? "Не студенты" : project.university), el("div", {}, el("p", {}, stages[state?.stage] ?? "Стадия неизвестна"), el("p", { className: "small" }, project.part?.started ? "В программе" : project.part?.appliedAt ? "Заявка " + dateText(project.part.appliedAt, true) : "Без заявки"))); })),
    unknown.length ? el("p", { className: "small" }, "Ещё у " + plural(unknown.length, "проекта", "проектов", "проектов") + " вуз не указан, они сюда не входят.") : null];
}
