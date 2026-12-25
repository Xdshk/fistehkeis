// «До и после»: одна программа и один поток, вход против выбранной точки. Только команды, которые дали обе.
import { stages, projectStatuses, sayMetric } from "../core/profile.mjs?v=20261226a";
import { compareProgress, points, pointOrder, progressMetrics } from "../core/office-progress.mjs?v=20261226a";
import { share } from "../core/office-model.mjs?v=20261226a";
import { el, button, link, empty, panel, table, dateText, short, plural } from "./kit.mjs?v=20261226a";

const teams = count => plural(count, "команда", "команды", "команд");
export function renderProgress(app) {
  const { base, today } = app;
  const { params } = app.route();
  const head = el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "До и после акселератора"), el("p", { className: "section-sub" }, "Что команды сообщили на входе и позже. Это сравнение, а не доказательство, что изменения вызвала программа.")));
  if (!base.cohorts.length) return [head, empty("Потоков пока нет. Добавьте поток и привяжите к нему проекты.", link("Программы и потоки", app.href("cohorts"), "btn-compact"))];
  const programs = [...new Set(base.cohorts.map(({ program }) => program))];
  // По умолчанию поток, который уже завершился: у него есть обе точки.
  const start = base.cohorts.find(({ finishedAt }) => finishedAt && finishedAt < today()) ?? base.cohorts[0];
  const program = programs.includes(params.program) ? params.program : base.cohorts.find(({ id }) => id === params.cohort)?.program ?? start.program;
  const own = base.cohorts.filter(cohort => cohort.program === program);
  const cohort = own.find(({ id }) => id === params.cohort) ?? own.find(({ id }) => id === start.id) ?? own[0];
  const key = points[params.point] && params.point !== "entry" ? params.point : "exit";
  const result = compareProgress(base.projects.filter(({ id }) => !base.care[id]?.archived), cohort, key, today());
  const pick = (id, label, options, value, onPick) => { const node = el("select", { id }, options.map(([name, text]) => el("option", { value: name }, text))); node.value = value; node.addEventListener("change", () => onPick(node.value)); return el("label", {}, el("span", {}, label), node); };
  const number = (title, ids) => button(String(ids.length), "text-btn", () => app.showProjects(title, ids), { disabled: !ids.length, "aria-label": title + ": " + ids.length });
  const bars = [el("div", { className: "filters" }, el("div", { className: "filter-row" }, pick("progress-program", "Программа", programs.map(name => [name, name]), program, value => app.setParams({ program: value, cohort: "" })), pick("progress-cohort", "Поток", own.map(({ id, title }) => [id, title]), cohort.id, value => app.setParams({ cohort: value, program: "" })))),
    el("div", { className: "segments", role: "group", "aria-label": "С чем сравнить вход" }, pointOrder.slice(1).map(name => button(points[name], "", () => app.setParams({ point: name === "exit" ? "" : name }), { id: "point-" + name, "aria-pressed": String(name === key) })))];
  if (!result.started) return [head, ...bars, empty("В этом потоке нет команд, которые начали обучение.")];
  if (!result.counted.length) return [head, ...bars, empty(result.notYet.length ? "Этот срок ещё не наступил" + (result.teams.find(({ points: own }) => own[key].due)?.points[key].due ? ": он " + dateText(result.teams.find(({ points: own }) => own[key].due).points[key].due) : "") + ". Сравнивать пока нечего." : "Никто из команд не дошёл до этой точки.")];

  const facts = [["Начали программу", el("b", {}, String(result.started)), result.left.length ? "не завершили: " + result.left.length : ""], ["Дали сведения к сроку", number("Дали сведения к сроку", result.given), result.given.length + " из " + result.counted.length + ", " + share(result.given.length, result.counted.length)],
    ["Можно сравнить", number("Дали обе точки", result.both), "есть и вход, и «" + points[key].toLowerCase() + "»"], ["Продолжают работать", number("Продолжают работать", result.working), share(result.working.length, result.given.length) + " от " + result.given.length + " ответивших"],
    ["Нет сведений", number("Нет сведений", result.silent), "судьба неизвестна, это не закрытие" + (result.waiting.length ? "; ещё ждём ответ: " + result.waiting.length : "")]];
  return [head, ...bars,
    el("dl", { className: "progress-facts" }, facts.map(([label, value, note]) => el("div", {}, el("dt", {}, label), el("dd", {}, value), note ? el("dd", { className: "small" }, note) : null))),
    result.both.length ? [el("div", { className: "panels" },
      panel("Дошли до этапа", "Из команд, у которых известны обе точки.", legend(points[key]), el("div", { className: "pairs" }, result.steps.map(step => pair(step.label, step.before.length, step.after.length, step.count, value => value + " из " + step.count, () => app.showProjects(step.label + ", " + points[key].toLowerCase(), step.after))))),
      panel("Стадии", "Где были на входе и где сейчас в этой точке.", legend(points[key]), el("div", { className: "pairs" }, result.stagesBefore.map((stage, index) => pair(stage.label, stage.ids.length, result.stagesAfter[index].ids.length, Math.max(1, ...result.stagesBefore.map(({ ids }) => ids.length), ...result.stagesAfter.map(({ ids }) => ids.length)), String, () => app.showProjects(stage.label, result.stagesAfter[index].ids)))))),
      panel("Показатели", "Сумма по одним и тем же командам. У каждой строки своя шкала. Инвестиции и гранты накоплены с начала проекта.", el("div", { className: "progress-values" }, result.values.map(metric => el("div", {}, el("h3", {}, metric.label), metric.count ? [bar(metric.before, Math.max(metric.before, metric.after), 0, "Вход", say(metric, metric.before)), bar(metric.after, Math.max(metric.before, metric.after), 1, points[key], say(metric, metric.after)), el("p", { className: "small" }, "Обе цифры дали " + metric.count + " из " + result.both.length + ". Выросло у " + metric.grew + ", снизилось у " + metric.fell + ".")] : el("p", { className: "small" }, "Обе цифры не дал никто."))))),
      ] : empty("Ни у одной команды нет обеих точек, сравнивать нечего. Ниже видно, кто что передал."),
    panel("По командам", "Прочерк: сведений в этот срок нет. Точка: срок ещё не наступил. Это не ноль.", teamTable(app, result))
  ];
}
const say = (metric, value) => (metric.unit ? short(value) + " " + metric.unit : value.toLocaleString("ru-RU"));
const legend = after => el("p", { className: "legend" }, ["Вход", after].map((name, tone) => el("span", {}, el("i", { className: "tone-" + tone }), name)));
function bar(value, max, tone, name, text) {
  const node = el("i", { className: "tone-" + tone });
  node.style.width = (max ? value / max * 100 : 0) + "%";
  return el("p", { className: "pair-line" }, el("span", {}, name), el("span", { className: "bar-track" }, node), el("b", {}, text));
}
function pair(label, before, after, max, text, onClick) {
  const line = (value, tone) => { const node = el("i", { className: "tone-" + tone }); node.style.width = (max ? value / max * 100 : 0) + "%"; return el("span", { className: "pair-bar" }, el("span", { className: "bar-track" }, node), el("span", { className: "bar-value" }, text(value))); };
  const node = button("", "pair", onClick, { "aria-label": label + ": на входе " + text(before) + ", позже " + text(after), disabled: !after });
  node.append(el("span", { className: "bar-label" }, label), el("span", {}, line(before, 0), line(after, 1)));
  return node;
}

let shownMetric = "stage";
function teamTable(app, { teams: list }) {
  const select = el("select", { id: "progress-metric" }, el("option", { value: "stage" }, "Стадия"), el("option", { value: "status" }, "Продолжает работу"), progressMetrics.map(({ key, label }) => el("option", { value: key }, label)));
  select.value = shownMetric;
  select.addEventListener("change", () => { shownMetric = select.value; app.render(); });
  const metric = progressMetrics.find(({ key }) => key === shownMetric);
  const cell = point => {
    if (point.state === "future") return el("span", { className: "none", title: "Срок " + (point.due ? dateText(point.due) : "") + " ещё не наступил" }, "·");
    if (point.state === "out") return el("span", { className: "none" }, "Не завершила");
    if (point.state !== "given") return el("span", { className: "none", title: point.state === "waiting" ? "Ждём ответ" : "Сведений нет" }, point.state === "waiting" ? "Ждём" : "—");
    const value = point.values[shownMetric];
    const text = value === null ? "—" : metric ? sayMetric(metric, value) : shownMetric === "stage" ? stages[value] : projectStatuses[value];
    return el("span", { title: "Сведения от " + dateText(point.at) }, text);
  };
  return [el("div", { className: "filter-row progress-pick" }, el("label", {}, el("span", {}, "Что показать"), select), el("p", { className: "small" }, teams(list.length))),
    table(["Команда", ...pointOrder.map(name => points[name])], list.map(({ project, points: own }) => [link(project.name, app.href("project/" + encodeURIComponent(project.id))), ...pointOrder.map(key => cell(own[key]))]), "progress-table")];
}
