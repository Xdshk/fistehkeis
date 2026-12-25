// База экспертов и трекеров.
import { skills } from "../core/office-model.mjs?v=20261225p";
import { domainLabels } from "../core/opportunities.mjs?v=20261225p";
import { el, button, link, empty, openDialog, formOf, dateText, projectsWord } from "./kit.mjs?v=20261225p";

export function renderExperts(app) {
  const { base } = app;
  const { q = "", skill = "", free = "" } = app.route().params;
  const search = el("input", { type: "search", id: "expert-search", placeholder: "Имя, отрасль, компетенция", "aria-label": "Поиск эксперта", value: q });
  search.addEventListener("input", () => { clearTimeout(search.timer); search.timer = setTimeout(() => { history.replaceState(null, "", app.href("experts", { ...app.route().params, q: search.value })); app.render(); }, 120); });
  const select = el("select", { id: "expert-skill", "aria-label": "Компетенция", className: skill ? "is-set" : "" }, el("option", { value: "" }, "Любая компетенция"), skills.map(name => el("option", { value: name }, name)));
  select.value = skill;
  select.addEventListener("change", () => app.setParams({ skill: select.value }));
  const box = el("input", { type: "checkbox", id: "expert-free", checked: Boolean(free) });
  box.addEventListener("change", () => app.setParams({ free: box.checked ? "1" : "" }));
  const shown = base.experts.filter(item => !item.isArchived && (!skill || item.skills.includes(skill)) && (!free || item.isAvailable) && (!q || [item.name, item.about, ...item.skills, ...item.industries].join(" ").toLowerCase().includes(q.toLowerCase().trim())));
  return [
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Эксперты и трекеры"), el("p", { className: "section-sub" }, app.isDemo ? "Все люди в демобазе вымышлены." : "Добавляйте людей только с их согласия.")), el("div", { className: "head-actions" }, button("Добавить", "primary", () => editExpert(app), { id: "add-expert" }))),
    el("div", { className: "registry-tools" }, search, select, el("label", { className: "check" }, box, "Только доступные")),
    shown.length ? el("ul", { className: "people experts" }, shown.map(expert => { const load = base.loadOf(expert.id); return el("li", {}, el("div", {}, el("b", { className: "row-title" }, expert.name), el("p", { className: "small" }, (expert.role === "tracker" ? "Трекер" : "Эксперт") + (expert.isAvailable ? ", доступен" : ", сейчас занят"))),
      el("div", {}, el("p", {}, expert.about), el("p", { className: "small" }, expert.skills.join(", ") + ". " + expert.industries.join(", ")), expert.experience ? el("p", { className: "small" }, expert.experience) : null),
      el("div", {}, load ? link("Ведёт: " + projectsWord(load), app.href("registry", { tracker: expert.id })) : el("p", {}, "Проектов не ведёт"), expert.consultations.length ? button("Консультации: " + expert.consultations.length, "text-btn", () => openDialog(expert.name + ": консультации", el("ol", { className: "history" }, [...expert.consultations].reverse().map(({ projectId, at, text }) => el("li", {}, el("time", {}, dateText(at)), el("div", {}, el("b", {}, base.projects.find(({ id }) => id === projectId)?.name ?? "Проект"), el("p", { className: "small" }, text)))))), { id: "talks-" + expert.id }) : el("p", { className: "small" }, "Консультаций не было")),
      el("div", { className: "row-actions" }, button("Изменить", "btn-compact", () => editExpert(app, expert), { id: "expert-" + expert.id }), button("Записать консультацию", "text-btn", () => logTalk(app, expert), { id: "talk-" + expert.id }))); })) : empty(base.experts.length ? "Никого не нашлось. Измените условия." : "База пуста. Добавьте первого эксперта или трекера.")
  ];
}

function editExpert(app, expert = null) {
  const names = Object.values(domainLabels);
  const form = formOf([{ key: "name", label: "Имя", required: true }, { key: "role", label: "Роль", type: "select", options: [["tracker", "Трекер"], ["expert", "Эксперт"]] }, { key: "about", label: "Специализация", required: true }, { key: "skills", label: "Компетенции", type: "checks", options: skills.map(name => [name, name]) }, { key: "industries", label: "Отрасли", type: "checks", options: names.map(name => [name, name]) }, { key: "experience", label: "Опыт со стартапами", type: "area", rows: 2 }, { key: "isAvailable", label: "Доступность", type: "select", options: [["yes", "Доступен"], ["no", "Сейчас занят"]] }], expert ? { ...expert, isAvailable: expert.isAvailable ? "yes" : "no" } : {});
  openDialog(expert ? expert.name : "Новый эксперт или трекер", form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; if (!values.skills.length) return "Отметьте хотя бы одну компетенцию: по ней идёт подбор."; app.store.put("experts", { consultations: [], ...expert, ...values, isAvailable: values.isAvailable === "yes" }); app.say("Сохранено."); } });
}
function logTalk(app, expert) {
  const form = formOf([{ key: "projectId", label: "Проект", type: "select", options: app.base.projects.map(({ id, name }) => [id, name]) }, { key: "at", label: "Дата", type: "date", required: true }, { key: "text", label: "О чём говорили", type: "area", required: true }], { at: app.today() });
  if (!app.base.projects.length) { app.say("Сначала добавьте проект в реестр."); return; }
  openDialog("Консультация: " + expert.name, form.nodes, { onSave: () => { const { values, problem } = form.read(); if (problem) return problem; app.store.put("experts", { ...expert, consultations: [...expert.consultations, values] }); app.say("Консультация записана."); } });
}
