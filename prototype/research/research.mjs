// Страница проверки: согласие участника, секундомер для обычного способа, итог и сравнение. Всё хранится в этом браузере.
import { ways, stageNames, reuseAnswers, shareReasons, counters, startSession, endSession, gotResult, askedHelp, compareWays, researchCsv, secondsOf } from "../core/research.mjs?v=20261226a";
import { loadResearch, saveResearch, clock } from "../ui/research-bar.mjs?v=20261226a";
import { el, fill, button, formOf, openDialog, download, table, empty } from "../office/kit.mjs?v=20261226a";

const view = document.getElementById("view");
let timer = 0;
let message = "";
const say = seconds => (seconds === null ? "Нет данных" : clock(seconds * 1000));
const store = data => { if (!saveResearch(data)) message = "Браузер не дал сохранить запись."; render(); };

function render() {
  clearInterval(timer);
  const { active, sessions } = loadResearch();
  fill(view, el("h1", { tabIndex: -1 }, "Проверка на участниках"), el("p", { className: "section-sub" }, "Одна и та же задача двумя способами: привычным и через сервис. Здесь только настоящие попытки."), el("p", { className: "hint", role: "status" }, message),
    active ? (active.counts || active.way === "usual" && active.isStopped ? finish(active) : running(active)) : begin(sessions), results(sessions));
  message = "";
}

function begin(sessions) {
  const next = Math.max(0, ...sessions.map(({ participant }) => participant)) + 1;
  const form = formOf([{ key: "participant", label: "Номер участника", type: "number", required: true, hint: "Без имени. Один человек проходит оба способа под одним номером." }, { key: "way", label: "Способ", type: "select", options: Object.entries(ways) }, { key: "task", label: "Задача", required: true, hint: "Одинаковая для обоих способов. Без названий и имён." }], { participant: String(next), way: "usual", task: "Собрать презентацию и выбрать программу" });
  const consent = el("input", { type: "checkbox", id: "research-consent" });
  const problem = el("p", { className: "field-error", role: "alert" });
  return el("section", { className: "research-start" }, el("h2", { className: "project-h2" }, "Новая попытка"),
    el("div", { className: "card-grid" }, el("div", {}, form.nodes, el("label", { className: "check" }, consent, el("span", {}, "Участник прочитал, что записывается, и согласен")), problem,
      button("Начать", "primary", () => {
        const { values, problem: wrong } = form.read();
        if (wrong) { problem.textContent = wrong; return; }
        const session = startSession({ ...values, hasConsent: consent.checked });
        if (!session) { problem.textContent = consent.checked ? "Номер участника: целое число от 1." : "Без согласия участника запись не начинается."; if (!consent.checked) consent.focus(); return; }
        store({ ...loadResearch(), active: session });
        if (session.way === "ours") location.href = "../ui/index.html";
      }, { id: "research-begin" })),
    el("div", {}, el("h3", {}, "Записываем"), el("p", { className: "small" }, "Время, пройденные этапы, число исправлений, расхождений и пропущенных полей, где понадобилась помощь, ответы на три вопроса в конце."), el("h3", {}, "Не записываем"), el("p", { className: "small" }, "Содержимое документов, ответы в полях, имена, контакты и суммы."), el("p", { className: "small" }, "Запись остаётся в этом браузере. Участник может попросить удалить её в любой момент."))));
}

function running(active) {
  const time = el("p", { className: "research-clock", role: "timer" }, clock(Date.now() - active.startedAt));
  timer = setInterval(() => { time.textContent = clock(Date.now() - active.startedAt); }, 1000);
  const change = session => store({ ...loadResearch(), active: session });
  const isUsual = active.way === "usual";
  return el("section", {}, el("h2", { className: "project-h2" }, "Участник " + active.participant + ": " + ways[active.way].toLowerCase()), el("p", {}, active.task), time,
    el("div", { className: "head-actions" }, isUsual ? [button(active.resultAt ? "Результат отмечен" : "Готов результат", "secondary", () => change(gotResult(active)), { id: "research-result", disabled: Boolean(active.resultAt) }), button("Нужна помощь: " + active.help.length, "secondary", () => change(askedHelp(active, "")), { id: "research-help" })] : el("a", { href: "../ui/index.html", className: "secondary" }, "Вернуться в сервис"),
      button("Закончить", "primary", () => change({ ...active, isStopped: true, counts: isUsual ? undefined : {}, stoppedAt: Date.now() }), { id: "research-stop" }), button("Отменить попытку", "text-btn", () => openDialog("Отменить попытку?", el("p", {}, "Запись этой попытки не сохранится."), { save: "Отменить попытку", onSave: () => store({ ...loadResearch(), active: null }) }))));
}

function finish(active) {
  const counts = active.counts ?? {};
  const isUsual = active.way === "usual";
  const form = formOf([{ key: "end", label: "Чем закончилось", type: "select", options: [["finished", "Задача выполнена"], ["stopped", "Остановился раньше"]] },
    ...Object.entries(counters).map(([key, label]) => ({ key, label, type: "number", hint: isUsual ? "Посчитайте вместе с участником. Пусто: не считали." : "Посчитал сервис, можно поправить." })),
    { key: "reuse", label: "Готов пользоваться снова", type: "select", options: [["", "Не ответил"], ...Object.entries(reuseAnswers)] }, { key: "share", label: "Согласен передавать данные в ОСП", type: "select", options: [["", "Не ответил"], ["yes", "Да"], ["no", "Нет"]] }, { key: "reason", label: "Почему", type: "select", options: [["", "Не ответил"], ...Object.entries(shareReasons)] }],
    { end: active.resultAt ? "finished" : "stopped", ...Object.fromEntries(Object.keys(counters).map(key => [key, counts[key] === undefined || counts[key] === null ? "" : String(counts[key])])) });
  const problem = el("p", { className: "field-error", role: "alert" });
  return el("section", { className: "research-start" }, el("h2", { className: "project-h2" }, "Итог: участник " + active.participant), el("p", { className: "small" }, ways[active.way] + ". Время до результата: " + say(secondsOf(active, "resultAt")) + "."), form.nodes, problem,
    button("Сохранить попытку", "primary", () => {
      const { values, problem: wrong } = form.read();
      if (wrong) { problem.textContent = wrong; return; }
      const { counts: _, isStopped, stoppedAt, ...session } = active;
      const data = loadResearch();
      message = "Попытка сохранена.";
      store({ active: null, sessions: [...data.sessions, endSession(session, { ...values, isDemo: counts.isDemo }, stoppedAt ?? counts.at ?? Date.now())] });
    }, { id: "research-save" }));
}

function results(sessions) {
  if (!sessions.length) return el("section", {}, el("h2", { className: "project-h2" }, "Результаты"), empty("Попыток пока нет. Сравнение появится, когда хотя бы один участник пройдёт задачу. Примеры и выдуманные цифры мы сюда не подставляем."));
  const compare = compareWays(sessions);
  const rows = [["Попыток", ({ count }) => String(count)], ["Выполнили задачу", ({ finished, count }) => finished + " из " + count], ["Время до результата, медиана", ({ result }) => say(result)], ["Время всего, медиана", ({ total }) => say(total)], ...Object.entries(counters).map(([key, label]) => [label + ", медиана", item => (item[key] === null ? "Нет данных" : item[key].toLocaleString("ru-RU"))]), ["Просили помощи, раз", ({ help }) => String(help ?? 0)], ["Готовы пользоваться снова", ({ reuse, answered }) => (answered ? reuse + " из " + answered + " ответивших" : "Нет ответов")]];
  const isSmall = compare.some(({ count }) => count < 5);
  return [el("section", {}, el("h2", { className: "project-h2" }, "Сравнение"), isSmall ? el("p", { className: "small" }, "Попыток мало, это наблюдение, а не доказательство. Выводы делайте хотя бы от пяти участников на каждый способ.") : null,
    table(["", ...Object.values(ways)], rows.map(([label, read]) => [label, ...compare.map(item => (item.count ? read(item) : "Нет попыток"))]))),
    el("section", {}, el("h2", { className: "project-h2" }, "Попытки"), el("div", { className: "head-actions" }, button("Скачать CSV без личных данных", "secondary", () => download("Проверка на участниках.csv", researchCsv(sessions), "text/csv;charset=utf-8"), { id: "research-csv" })),
      table(["Участник", "Способ", "Итог", "До результата", "Помощь", ""], sessions.map((session, index) => [String(session.participant), ways[session.way], session.end === "finished" ? "Выполнил" : "Остановился", say(secondsOf(session, "resultAt")), session.help.length ? session.help.map(({ stage }) => stageNames[stage] ?? "отмечена").join(", ") : "Не просил",
        button("Удалить", "text-btn", () => openDialog("Удалить попытку?", el("p", {}, "Запись участника " + session.participant + " исчезнет из этого браузера, вернуть её нельзя."), { save: "Удалить", onSave: () => { const data = loadResearch(); message = "Попытка удалена."; store({ ...data, sessions: data.sessions.filter((_, i) => i !== index) }); } }), { "aria-label": "Удалить попытку участника " + session.participant })])))];
}
render();
addEventListener("pageshow", event => { if (event.persisted) render(); });
