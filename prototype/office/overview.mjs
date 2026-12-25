// Обзор: что происходит с проектами и что требует внимания. Каждое число открывает список проектов.
import { sayMetric } from "../core/profile.mjs?v=20261225p";
import { dashboard, stageSplit, industrySplit, reachedFunnel, revenueSeries, transitionSeries, activitySeries, attention, monthName, share, cohortFunnel } from "../core/office-model.mjs?v=20261225p";
import { el, button, link, panel, bars, columns, table, empty, projectsWord, plural, dateText, short } from "./kit.mjs?v=20261225p";

const all = ["program", "cohort", "stage", "year", "industry", "university", "tracker"];

export function renderOverview(app) {
  const { base, today } = app;
  const period = app.period();
  const filters = app.filters();
  const projects = app.pick(filters, period.to);
  const head = [el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Обзор"), el("p", { className: "section-sub" }, projectsWord(projects.length) + " на " + dateText(period.to) + (app.isDemo ? ", демоданные" : "")))), app.filterBar(all, true)];
  if (!base.projects.length) return [head[0], empty("В рабочей базе пока нет проектов. Они появятся, когда основатель в этом браузере подтвердит передачу данных, или когда вы добавите проект либо импортируете обновления в реестре.", link("Открыть реестр", app.href("registry"), "btn-compact"))];
  if (!projects.length) return [...head, empty("С такими фильтрами проектов нет.")];

  const keep = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const list = dashboard(projects, period, base);
  const open = mark => app.go("registry", { ...keep, mark });
  // Реестр показывает сегодняшний день. За прошлый период состав числа открываем списком.
  const isNow = period.to === today();
  const say = ({ value, unit }) => value === null ? "Нет данных" : unit ? short(value) + " ₽" : value.toLocaleString("ru-RU");
  const kpi = item => {
    const node = button("", "kpi", () => (isNow && item.key !== "all" ? open(item.key) : isNow ? app.go("registry", keep) : app.showProjects(item.label, item.ids)), { id: "kpi-" + item.key, title: item.about });
    const change = item.change ? (item.change > 0 ? "+" : "−") + (item.unit ? short(Math.abs(item.change)) + " ₽" : Math.abs(item.change)) + " за период" : item.isCurrent ? "сейчас" : item.change === 0 ? "без изменений" : "";
    node.append(el("span", { className: "kpi-label" }, item.label), el("b", {}, say(item)), el("span", { className: "kpi-note" }, [change, item.sum ? "данные дали " + item.known + " из " + item.base : ""].filter(Boolean).join(", ")));
    return node;
  };

  const events = attention(projects, base, today());
  const money = revenueSeries(projects, period);
  const moves = transitionSeries(projects, period);
  const active = activitySeries(projects, period);
  const funnel = reachedFunnel(projects, period.to, base);
  const month = key => monthName(key, "long");
  const cohorts = base.cohorts.filter(({ id }) => projects.some(({ cohortId }) => cohortId === id));

  return [...head,
    el("div", { className: "overview-top" }, el("div", { className: "kpis" }, list.map(kpi)), renderAttention(app, events)),
    el("div", { className: "panels" },
      el("div", { className: "wide" }, panel("Выручка по месяцам", "Сумма по проектам, которые сообщили цифру за месяц. Пропуски не заполняем.",
        columns(money.map(point => ({ ...point, values: [point.value], onClick: () => app.showProjects("Выручка, " + month(point.month), point.ids) })), { say: ({ month: key, value, known }) => month(key) + ": " + (value === null ? "нет данных" : sayMetric({ unit: "₽" }, value) + ", данные от " + known + " " + (known % 10 === 1 && known % 100 !== 11 ? "проекта" : "проектов")) }))),
      panel("Сейчас по стадиям", "По последнему обновлению основателя.", bars(stageSplit(projects, period.to).map(({ label, ids }) => ({ label, value: ids.length, onClick: () => app.showProjects(label, ids) })))),
      panel("Дошли до этапа", "Хотя бы раз, доля от всех " + projects.length + ". Продажи бывают и без пилота.", bars(funnel.map(({ label, ids }) => ({ label, value: ids.length, text: ids.length + ", " + share(ids.length, projects.length), onClick: () => app.showProjects(label, ids) })), projects.length)),
      panel("Первые пилоты и продажи", "Месяц, когда событие случилось впервые.",
        columns(moves.map(point => ({ ...point, values: [point.pilot.length, point.sale.length], onClick: () => app.showProjects("События, " + month(point.month), [...new Set([...point.pilot, ...point.sale])]) })), { names: ["Первый пилот", "Первая продажа"], say: ({ month: key, pilot, sale }) => month(key) + ": первых пилотов " + pilot.length + ", первых продаж " + sale.length })),
      panel("Обновляют данные", "Сколько проектов прислали обновление за месяц.",
        columns(active.map(point => ({ ...point, values: [point.ids.length], onClick: () => app.showProjects("Обновили данные, " + month(point.month), point.ids) })), { say: ({ month: key, ids, base: from }) => month(key) + ": " + ids.length + " из " + from + ", " + share(ids.length, from) })),
      el("div", { className: "wide is-split" }, panel("Отрасли", "Проект может относиться к двум отраслям сразу.", bars(industrySplit(projects, period.to).map(({ label, ids }) => ({ label, value: ids.length, onClick: () => app.showProjects(label, ids) }))))),
      cohorts.length > 1 ? el("div", { className: "wide" }, panel("Сравнение потоков", "Потоки разного возраста: у старшего было больше времени. Это не оценка влияния программы.", compareCohorts(app, cohorts, projects, ["selected", "demo", "mvp", "pilot", "sale"]), link("Все этапы и сроки", app.href("cohorts")))) : null)
  ];
}

export function compareCohorts(app, cohorts, projects, keys, hasLater = false) {
  const data = cohorts.map(cohort => cohortFunnel(cohort, projects, app.today()));
  const cell = ({ count, ids, base, baseLabel, note, label }) => count === null ? "Нет данных" : el("div", { className: "share" },
    ids ? button(String(count), "text-btn", () => app.showProjects(label, ids), { disabled: !ids.length }) : el("b", {}, String(count)), base ? el("span", { className: "small" }, share(count, base) + " от " + base + " " + baseLabel) : null, note ? el("span", { className: "small" }, note) : null);
  const later = ({ label, notYet, due, answered, active }) => !due.length ? el("span", { className: "small" }, notYet.length ? "Срок ещё не наступил" : "Нет выпускников") : el("div", { className: "share" },
    button(String(active.length), "text-btn", () => app.showProjects("Работают через " + label, active), { disabled: !active.length }), el("span", { className: "small" }, share(active.length, answered.length) + " от " + answered.length + " ответивших"), el("span", { className: "small" }, "ответили " + answered.length + " из " + due.length));
  return table(["Этап", ...cohorts.map(({ title }) => title)], [
    ...data[0].steps.filter(({ key }) => !keys || keys.includes(key)).map(step => [step.label, ...data.map(({ steps }) => cell(steps.find(({ key }) => key === step.key)))]),
    ...(hasLater ? data[0].later.map((item, index) => ["Работают через " + item.label, ...data.map(({ later: list }) => later(list[index]))]) : [])
  ], "compare-cohorts");
}

const kinds = { request: "Новые запросы", update: "Обновили данные", task: "Просроченные задачи", stopped: "Остановились", revoked: "Отозвали согласие", sale: "Первая продажа", pilot: "Первый пилот", stale: "Нет обновлений 60 дней" };
let openKind = "";
function renderAttention(app, events) {
  const groups = Object.entries(kinds).map(([key, title]) => [key, title, events.filter(({ kind }) => kind === key)]).filter(([, , list]) => list.length);
  if (!groups.some(([key]) => key === openKind)) openKind = groups[0]?.[0] ?? "";
  return el("section", { className: "attention", "aria-labelledby": "attention-title" }, el("h2", { id: "attention-title" }, "Требует внимания"),
    groups.length ? groups.map(([key, title, list]) => el("div", { className: "attention-group" },
      button("", "attention-head", () => { openKind = openKind === key ? "-" : key; app.render(); }, { id: "attention-" + key, "aria-expanded": String(openKind === key) }),
      openKind === key ? el("ul", {}, list.slice(0, 6).map(item => el("li", {}, link(item.name, app.href("project/" + encodeURIComponent(item.projectId))), el("p", { className: "small" }, item.text)))) : null,
      openKind === key && list.length > 6 ? button("Показать все: " + list.length, "text-btn", () => app.showProjects(title, [...new Set(list.map(({ projectId }) => projectId))])) : null))
      .map((node, index) => { node.firstChild.append(el("span", {}, groups[index][1]), el("b", {}, String(groups[index][2].length))); return node; })
      : el("p", { className: "small" }, "Сейчас ничего срочного: нет новых запросов, просроченных задач и молчащих команд."));
}
export { plural };
