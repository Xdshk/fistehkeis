// Кабинет МФТИ: разделы, фильтры в адресной строке и общие данные для экранов.
import { stages, projectStatuses, needLabels } from "../core/profile.mjs?v=20261226b";
import { domainLabels, opportunities } from "../core/opportunities.mjs?v=20261226b";
import { buildProjects, periods, periodOf, matches, kpiOf } from "../core/office-model.mjs?v=20261226b";
import { createStore, mergeCatalog, bases } from "../core/office-store.mjs?v=20261226b";
import { el, fill, button, today as realToday, dateText, openDialog, projectsWord } from "./kit.mjs?v=20261226b";
import { dayOf, DEMO_DAY } from "../core/dates.mjs?v=20261226b";
import { renderOverview } from "./overview.mjs?v=20261226b";
import { renderRegistry } from "./registry.mjs?v=20261226b";
import { renderProject } from "./project.mjs?v=20261226b";
import { renderMonitoring } from "./monitoring.mjs?v=20261226b";
import { renderCohorts } from "./cohorts.mjs?v=20261226b";
import { renderRequests } from "./requests.mjs?v=20261226b";
import { renderPartners } from "./partners.mjs?v=20261226b";
import { renderExperts } from "./experts.mjs?v=20261226b";
import { renderReports } from "./reports.mjs?v=20261226b";
import { renderCatalog } from "./catalog.mjs?v=20261226b";
import { renderQueue, openCount } from "./queue.mjs?v=20261226b";
import { renderProgress } from "./progress.mjs?v=20261226b";
import { renderExternal } from "./external.mjs?v=20261226b";
import { renderEffect } from "./effect.mjs?v=20261226b";
import { mountTour, currentTour, resetWholeDemo } from "../ui/tour.mjs?v=20261226b";
import { answerRequest } from "./requests.mjs?v=20261226b";

// Демобаза всегда показывает один и тот же день, рабочая: сегодня по Москве.
const today = () => (baseKey === "demo" ? DEMO_DAY : realToday());
const BASE_KEY = "osp:office:base";
const sections = {
  overview: ["Обзор", renderOverview], queue: ["Очередь", renderQueue], registry: ["Реестр", renderRegistry], monitoring: ["Выпускники", renderMonitoring], progress: ["До и после", renderProgress], cohorts: ["Программы и потоки", renderCohorts], external: ["Внешние проекты", renderExternal],
  requests: ["Запросы команд", renderRequests], partners: ["Партнёры", renderPartners], experts: ["Эксперты и трекеры", renderExperts], reports: ["Отчёты", renderReports], catalog: ["Каталог программ", renderCatalog],
  effect: ["Экономия времени", renderEffect]
};
// В меню не нужен: открывается из отчётов.
const inside = { effect: "reports", project: "registry" };
const view = document.getElementById("view");
const readBase = () => { try { return localStorage.getItem(BASE_KEY) === "work" ? "work" : "demo"; } catch { return "demo"; } };
const stores = {};
let baseKey = new URLSearchParams(location.search).get("base") === "work" ? "work" : new URLSearchParams(location.search).get("base") === "demo" ? "demo" : readBase();
let cached = null;
const storeOf = key => { if (!stores[key]) { stores[key] = createStore(key); stores[key].subscribe(() => { cached = null; if (key === baseKey) schedule(); }); } return stores[key]; };

/** Всё, что нужно экрану, из одной базы. Пересчитывается только после изменения данных. */
function data() {
  if (cached) return cached;
  const store = storeOf(baseKey);
  const care = Object.fromEntries(store.list("care").map(item => [item.id, item]));
  const catalog = mergeCatalog(opportunities, store.list("programs"));
  return cached = { projects: buildProjects(store.list("projects"), store.updates()), cohorts: store.list("cohorts"), care, requests: store.requests(), tasks: store.list("tasks"), queue: store.list("queue"), notes: store.list("notes"), touches: store.list("touches"),
    experts: store.list("experts"), partners: store.list("partners"), polygon: store.list("polygon"), collections: store.list("collections"), catalog,
    domainsOf: labels => Object.keys(domainLabels).filter(key => labels.includes(domainLabels[key])), goalsOf: needs => Object.keys(needLabels).filter(key => needs.includes(needLabels[key])),
    categoryOf: needs => ({ money: "investments", team: "team", tests: "expert", clients: "clients", contacts: "pilot" })[Object.keys(needLabels).find(key => needs.includes(needLabels[key]))] ?? "expert",
    loadOf: id => Object.values(care).filter(item => item.trackerId === id && !item.archived).length };
}

/* Адрес: #/раздел/ид/вкладка?фильтры. Назад и вперёд работают сами. */

export function route() {
  const [path, query = ""] = location.hash.replace(/^#\/?/u, "").split("?");
  const [section = "overview", id = "", tab = ""] = path.split("/").map(decodeURIComponent);
  return { section: sections[section] || section === "project" ? section : "overview", id, tab, params: Object.fromEntries(new URLSearchParams(query)) };
}
export const href = (path, params = {}) => { const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString(); return "#/" + path + (query ? "?" + query : ""); };

const filterFields = base => ({
  program: ["Программа", [...new Set(base.cohorts.map(({ program }) => program))].map(name => [name, name])],
  year: ["Год", [...new Set(base.cohorts.map(({ year }) => String(year)))].sort().reverse().map(year => [year, year])],
  cohort: ["Поток", base.cohorts.map(({ id, title }) => [id, title])],
  industry: ["Отрасль", Object.entries(domainLabels)], stage: ["Стадия", Object.entries(stages)], status: ["Статус", Object.entries(projectStatuses)],
  university: ["Университет", [...new Set(base.projects.map(({ university }) => university).filter(Boolean))].map(name => [name, name])],
  tracker: ["Трекер", [["none", "Не назначен"], ...base.experts.filter(({ role }) => role === "tracker").map(({ id, name }) => [id, name])]]
});
const filterKeys = ["program", "year", "cohort", "industry", "stage", "status", "university", "tracker", "need", "mark", "q", "archived"];

const context = {
  get base() { return data(); }, get store() { return storeOf(baseKey); }, get isDemo() { return baseKey === "demo"; }, today, href, route,
  /** Меняет часть адреса, остальное оставляет. */
  setParams(patch) { const { section, id, tab, params } = route(); location.hash = href([section, id, tab].filter(Boolean).map(encodeURIComponent).join("/"), { ...params, ...patch }); },
  go: (path, params) => { location.hash = href(path, params); },
  filters: () => Object.fromEntries(filterKeys.map(key => [key, route().params[key] ?? ""])),
  /** С периодом: состояние на его последний день. Без него: на сегодня. */
  period: () => periodOf(route().params.period || "12", today()),
  pick(filters, date = today()) { return data().projects.filter(project => matches(project, filters, data(), date)); },
  /** Полоса фильтров. keys: какие показать, hasPeriod: нужен ли период. */
  filterBar(keys, hasPeriod = false) {
    const { params } = route();
    const fields = filterFields(data());
    const box = (key, label, options, first) => {
      const node = el("select", { id: "filter-" + key, className: params[key] ? "is-set" : "" }, el("option", { value: "" }, first), options.map(([value, text]) => el("option", { value }, text)));
      node.value = params[key] ?? "";
      node.addEventListener("change", () => context.setParams({ [key]: node.value }));
      return el("label", {}, el("span", {}, label), node);
    };
    const years = [...new Set(data().projects.flatMap(({ updates }) => updates.map(({ updatedAt }) => dayOf(updatedAt).slice(0, 4))))].sort().reverse();
    const isSet = filterKeys.some(key => params[key] && key !== "q");
    const mark = kpiOf(params.mark);
    const main = keys.slice(0, 3), rest = keys.slice(3);
    const more = el("details", { className: "more-filters", open: rest.some(key => params[key]) || view.querySelector(".more-filters")?.open }, el("summary", {}, "Ещё фильтры"), el("div", { className: "filter-row" }, rest.map(key => box(key, fields[key][0], fields[key][1], "Все"))));
    return el("div", { className: "filters", role: "group", "aria-label": "Фильтры" },
      el("div", { className: "filter-row" }, hasPeriod ? box("period", "Период", [...Object.entries(periods).filter(([key]) => key !== "12"), ...years.map(year => ["y" + year, year + " год"])], periods[12]) : null, main.map(key => box(key, fields[key][0], fields[key][1], "Все")),
        isSet ? button("Сбросить", "text-btn", () => context.setParams(Object.fromEntries([...filterKeys.filter(key => key !== "q"), "ids"].map(key => [key, ""])))) : null),
      mark ? el("p", { className: "mark-chip" }, "Показатель: " + mark.label + " ", button("Убрать", "text-btn", () => context.setParams({ mark: "" }))) : null, rest.length ? more : null);
  },
  /** Состав любого числа на экране. */
  showProjects(title, ids, note = "") {
    const list = ids.map(id => data().projects.find(project => project.id === id)).filter(Boolean);
    const dialog = openDialog(title, [el("p", { className: "small" }, projectsWord(list.length) + (note ? ". " + note : "")), el("ul", { className: "project-list" }, list.map(project => { const node = el("a", { href: href("project/" + encodeURIComponent(project.id)) }, project.name); node.addEventListener("click", () => dialog.close()); return el("li", {}, node, el("span", { className: "small" }, stages[project.updates.at(-1)?.stage] ?? "Нет данных")); }))]);
  },
  render: () => render(), saveCare: (id, patch) => storeOf(baseKey).put("care", { id, trackerId: null, archived: false, nextContact: null, stageMarks: [], ...data().care[id], ...patch }),
  say(text) { message = text; schedule(); }
};

let message = "";
let isPlanned = false;
// Несколько записей подряд дают одну перерисовку.
function schedule() { if (isPlanned) return; isPlanned = true; queueMicrotask(() => { isPlanned = false; render(); }); }

let place = "";
function render() {
  const { section, id, tab } = route();
  const focused = document.activeElement?.id;
  const caret = document.activeElement?.selectionStart;
  renderSide(section);
  const isNew = place !== section + "/" + id;
  let nodes;
  try { nodes = section === "project" ? renderProject(context, id, tab) : sections[section][1](context, id, tab); }
  catch (error) { console.error(error); nodes = [el("h1", {}, "Не удалось открыть раздел"), el("p", { className: "section-sub" }, error.message)]; }
  fill(view, el("p", { className: "toast", role: "status" }, message), nodes);
  message = "";
  const title = view.querySelector("h1");
  document.title = (title?.textContent ?? "Кабинет") + " — кабинет МФТИ";
  if (isNew) {
    place = section + "/" + id;
    window.scrollTo(0, 0);
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  } else if (focused && document.getElementById(focused) && view.contains(document.getElementById(focused))) {
    const node = document.getElementById(focused);
    node.focus({ preventScroll: true });
    if (node.type === "search" && caret !== null) node.setSelectionRange(caret, caret);
  }
}

function renderSide(section) {
  const base = data();
  const queue = openCount(context);
  const waiting = base.requests.filter(({ status }) => status === "new").length;
  fill(document.getElementById("nav"), Object.entries(sections).filter(([key]) => !inside[key]).map(([key, [title]]) => { const count = { requests: waiting, queue }[key]; return el("a", { href: href(key), ...(key === (inside[section] ?? section) ? { "aria-current": "page" } : {}) }, title, count ? el("b", { "aria-label": "ждут: " + count }, String(count)) : null); }));
  fill(document.getElementById("base-switch"),
    el("p", { className: "small", id: "base-title" }, "База данных"),
    el("div", { className: "segments", role: "group", "aria-labelledby": "base-title" }, Object.entries(bases).map(([key, title]) => button(title, "", () => switchBase(key), { id: "base-" + key, "aria-pressed": String(key === baseKey) }))),
    el("p", { className: "small" }, baseKey === "demo" ? "День демо: " + dateText(DEMO_DAY) + ". Команды, люди, компании и цифры вымышлены, это не результаты МФТИ." : "Проекты, которыми поделились в этом браузере. На сервер ничего не уходит."),
    baseKey === "demo" ? [el("a", { href: "../demo/index.html", className: "text-btn", id: "open-tour" }, "Показ по шагам"), button("Вернуть демо к началу", "text-btn", askReset, { id: "reset-demo" })] : null);
  document.getElementById("role-founder").href = "../ui/index.html" + (baseKey === "demo" ? "?demo" : "");
}
function switchBase(key) {
  baseKey = key;
  cached = null;
  try { localStorage.setItem(BASE_KEY, key); } catch { /* выбор забудется вместе со вкладкой */ }
  place = "";
  if (location.hash === "#/overview") render(); else location.hash = "#/overview";
}
function askReset() {
  openDialog("Вернуть демо к началу?", [el("p", {}, "Ваши правки в демобазе и обновления демопроекта «Сфера» исчезнут. Рабочая база и настоящие проекты не изменятся.")], { save: "Вернуть", onSave: () => { storeOf("demo").resetDemo(); resetWholeDemo(); tour.draw(); context.say("Демо возвращено к исходному виду."); } });
}

/* Показ для жюри: те же экраны, форму ответа подтверждает человек */

const tourPlace = path => () => { if (baseKey !== "demo") switchBase("demo"); location.hash = "#/" + path; };
// В общем показе отвечаем «Сфере», в показе сотрудника команде из демобазы.
const askedByDemo = () => { const own = data().requests.filter(({ projectId }) => projectId === "demo-sfera"); return (currentTour()?.scenario === "full" ? own.find(({ status }) => status === "new") ?? own[0] : null) ?? data().requests.find(({ id }) => id === "demo-req-1"); };
const tour = mountTour("office", {
  places: { queue: tourPlace("queue"), changes: tourPlace("project/demo-sfera/history"), answer: tourPlace("requests"), progress: tourPlace("progress?cohort=demo-autumn-26"), digest: tourPlace("overview"), partner: tourPlace("partners/demo-co-1"), report: tourPlace("reports") },
  acts: { answer: () => {
    answerRequest(context, askedByDemo());
    const field = key => document.querySelector("dialog[open] [id$=-" + key + "]");
    field("status").value = "work";
    field("assigneeId").value = "demo-tr-2";
    field("expertId").value = "demo-ex-3";
    field("reply").value = "Познакомим с Денисом Ковальским: он вёл пилоты на заводах. Трекер Степан Орлов напишет вам и предложит время встречи.";
  } },
  isDone: { answer: () => Boolean(askedByDemo()?.reply) }
});

const menu = document.getElementById("menu");
menu.addEventListener("click", () => { const isOpen = document.body.classList.toggle("nav-open"); menu.setAttribute("aria-expanded", String(isOpen)); });
addEventListener("hashchange", () => { document.body.classList.remove("nav-open"); menu.setAttribute("aria-expanded", "false"); render(); });
render();
if (currentTour()?.step.side === "office") tour.enter();
