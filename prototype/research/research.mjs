// Страница проверки: согласие участника, секундомер для обычного способа, итог и сравнение. Всё хранится в этом браузере.
import { ways, stageNames, reuseAnswers, shareReasons, counters, startSession, endSession, gotResult, askedHelp, comparePairs, pairStates, isDone, otherWay, pendingPair, nextParticipant, pairsCsv, researchCsv, secondsOf } from "../core/research.mjs?v=20261226b";
import { loadResearch, saveResearch, clock } from "../ui/research-bar.mjs?v=20261226b";
import { el, fill, button, formOf, openDialog, download, table, empty, plural } from "../office/kit.mjs?v=20261226b";

const view = document.getElementById("view");
let timer = 0;
let message = "";
let plan = null; // выбранная попытка: { participant, way, task }
let isNext = false; // нажали «Следующий участник»
const say = seconds => (seconds === null ? "Нет данных" : clock(seconds * 1000));
const store = data => { if (!saveResearch(data)) message = "Браузер не дал сохранить запись."; render(); };

function render() {
  clearInterval(timer);
  const { active, sessions } = loadResearch();
  fill(view, el("h1", { tabIndex: -1 }, "Проверка на участниках"), el("p", { className: "section-sub" }, "Один участник решает одно задание двумя способами: привычным и через сервис. Здесь только настоящие попытки."), el("p", { className: "hint", role: "status" }, message),
    active ? (active.counts || active.way === "usual" && active.isStopped ? finish(active) : running(active)) : isNext || !(plan ?? pendingPair(sessions)) ? begin(sessions) : second(plan ?? pendingPair(sessions)), results(sessions));
  message = "";
}

function startNow(values, hasConsent, problem) {
  if (isDone(loadResearch().sessions, values)) { problem.textContent = "Участник " + values.participant + " уже проходил это задание этим способом. Выберите второй способ, другое задание или другого участника."; return; }
  const session = startSession({ ...values, hasConsent });
  if (!session) { problem.textContent = hasConsent ? "Номер участника: целое число от 1." : "Без согласия участника запись не начинается."; return; }
  plan = null;
  isNext = false;
  store({ ...loadResearch(), active: session });
  if (session.way === "ours" && loadResearch().active) location.href = "../ui/index.html";
}
const agree = text => { const box = el("input", { type: "checkbox", id: "research-consent" }); return [box, el("label", { className: "check" }, box, el("span", {}, text))]; };
// Проект прошлого участника остался бы в сервисе и ускорил бы следующего.
const hasOldProject = () => { try { return Boolean(localStorage.getItem("odna-zayavka:project")); } catch { return false; } };
const oldProject = () => hasOldProject() ? el("p", { className: "small" }, "В этом браузере сохранён проект. Перед способом «Наш сервис» удалите его на странице «Документы», иначе участник начнёт не с нуля.") : null;
const next = () => { plan = null; isNext = true; render(); view.querySelector("h2").scrollIntoView({ block: "center" }); };

/** Тот же участник, то же задание, другой способ. Продолжать или нет, решает участник. */
function second(pair) {
  const [box, label] = agree("Участник согласен пройти и второй способ");
  const problem = el("p", { className: "field-error", role: "alert" });
  return el("section", { className: "research-start", id: "research-second" }, el("h2", { className: "project-h2" }, "Участник " + pair.participant + ": остался " + ways[pair.way].toLowerCase()),
    el("p", {}, "Задание то же: " + pair.task + "."), el("p", { className: "small" }, "Время сравнивается только у того, кто прошёл оба способа. Продолжать необязательно."), pair.way === "ours" ? oldProject() : null, label, problem,
    el("div", { className: "head-actions" }, button("Пройти вторым способом", "primary", () => { startNow(pair, box.checked, problem); if (!box.checked) box.focus(); }, { id: "research-other" }), button("Следующий участник", "secondary", next, { id: "research-next" })));
}

function begin(sessions) {
  const ahead = nextParticipant(sessions);
  const form = formOf([{ key: "participant", label: "Номер участника", type: "number", required: true, hint: "Без имени. Один человек проходит оба способа под одним номером." }, { key: "way", label: "С какого способа начать", type: "select", options: Object.entries(ways), hint: "Чередуем, чтобы знакомство с заданием не помогало одному способу. Можно поменять." }, { key: "task", label: "Задача", required: true, hint: "Одинаковая для обоих способов. Без названий и имён." }], { participant: String(ahead.participant), way: ahead.way, task: ahead.task || "Собрать презентацию и выбрать программу" });
  const [consent, agreed] = agree("Участник прочитал, что записывается, и согласен");
  const problem = el("p", { className: "field-error", role: "alert" });
  return el("section", { className: "research-start" }, el("h2", { className: "project-h2" }, "Новая попытка"),
    el("div", { className: "card-grid" }, el("div", {}, form.nodes, oldProject(), agreed, problem,
      button("Начать", "primary", () => {
        const { values, problem: wrong } = form.read();
        if (wrong) { problem.textContent = wrong; return; }
        startNow(values, consent.checked, problem);
      }, { id: "research-begin" })),
    el("div", {}, el("h3", {}, "Записываем"), el("p", { className: "small" }, "Время, пройденные этапы, число ошибок, исправлений, расхождений и пропущенных полей, где понадобилась помощь, ответы на три вопроса в конце."), el("h3", {}, "Не записываем"), el("p", { className: "small" }, "Содержимое документов, ответы в полях, имена, контакты и суммы."), el("p", { className: "small" }, "Запись остаётся в этом браузере. Участник может попросить удалить её в любой момент."))));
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
    ...Object.entries(counters).map(([key, label]) => ({ key, label, type: "number", hint: key === "errors" ? "Проверьте итог одинаково для обоих способов. Пусто: не проверяли." : isUsual ? "Посчитайте вместе с участником. Пусто: не считали." : "Посчитал сервис, можно поправить." })),
    { key: "reuse", label: "Готов пользоваться снова", type: "select", options: [["", "Не ответил"], ...Object.entries(reuseAnswers)] }, { key: "share", label: "Согласен передавать данные в ОСП", type: "select", options: [["", "Не ответил"], ["yes", "Да"], ["no", "Нет"]] }, { key: "reason", label: "Почему", type: "select", options: [["", "Не ответил"], ...Object.entries(shareReasons)] }],
    { end: active.resultAt ? "finished" : "stopped", ...Object.fromEntries(Object.keys(counters).map(key => [key, counts[key] === undefined || counts[key] === null ? "" : String(counts[key])])) });
  const problem = el("p", { className: "field-error", role: "alert" });
  return el("section", { className: "research-start" }, el("h2", { className: "project-h2" }, "Итог: участник " + active.participant), el("p", { className: "small" }, ways[active.way] + ". Время до результата: " + (active.resultAt ? say(secondsOf(active, "resultAt")) + "." : "не отмечено, в расчёт экономии попытка не войдёт.")), counts.isDemo ? el("p", { className: "small" }, "Попытка прошла на демопроекте. В сравнение она не попадёт.") : null, form.nodes, problem,
    button("Сохранить попытку", "primary", () => {
      const { values, problem: wrong } = form.read();
      if (wrong) { problem.textContent = wrong; return; }
      const { counts: _, isStopped, stoppedAt, ...session } = active;
      const data = loadResearch();
      message = "Попытка сохранена.";
      plan = null;
      isNext = false;
      store({ active: null, sessions: [...data.sessions, endSession(session, { ...values, isDemo: counts.isDemo }, stoppedAt ?? counts.at ?? Date.now())] });
    }, { id: "research-save" }));
}

const diff = seconds => (seconds === null ? "Нет данных" : seconds === 0 ? "0:00" : (seconds > 0 ? "" : "дольше на ") + say(Math.abs(Math.round(seconds))));
const share = value => (value === null ? "Нет данных" : value.toLocaleString("ru-RU", { maximumFractionDigits: 0 }).replace("-", "−") + "%");
const number = value => (value === null ? "Нет данных" : value.toLocaleString("ru-RU"));
const pairsWord = count => plural(count, "пара", "пары", "пар");

function results(sessions) {
  if (!sessions.length) return el("section", {}, el("h2", { className: "project-h2" }, "Результаты"), empty("Попыток пока нет. Сравнение появится, когда участник пройдёт одно задание двумя способами. Примеры и выдуманные цифры мы сюда не подставляем."));
  const sum = comparePairs(sessions);
  const facts = [["Полных пар", String(sum.full), sum.full ? plural(sum.people, "участник", "участника", "участников") + ". С обычного способа начали: " + sum.firstUsual + " из " + sum.full : "Нужны оба способа с результатом"], ["Незавершённых пар", String(sum.open), "В расчёт времени не входят"],
    ["Экономия времени, медиана", diff(sum.saved), "Медиана личной экономии участников"], ["Экономия, %", share(sum.percent), "От времени обычным способом"]];
  const notes = [sum.full && sum.people < 5 ? "Участников с полной парой меньше пяти: это наблюдение, а не доказательство." : "", sum.full > 1 && Math.abs(sum.firstUsual * 2 - sum.full) > 1 ? "Очерёдность способов не уравнена, на время могло повлиять знакомство с заданием." : "", sum.repeats ? "Повторных попыток: " + sum.repeats + ". В расчёт берём первую." : "", sum.demo ? "Попыток на демопроекте: " + sum.demo + ". В сравнение не входят." : ""].filter(Boolean);
  const open = sum.pairs.filter(({ state }) => state !== "full");
  const full = sum.pairs.filter(({ state }) => state === "full");
  return [el("section", { id: "research-pairs" }, el("h2", { className: "project-h2" }, "Парное сравнение"), el("p", { className: "small" }, "Один участник, одно задание, два способа."),
    el("dl", { className: "progress-facts" }, facts.map(([label, value, note]) => el("div", {}, el("dt", {}, label), el("dd", {}, el("b", {}, value)), el("dd", { className: "small" }, note)))),
    notes.map(text => el("p", { className: "small" }, text)),
    full.length ? table(["Участник", "Задача", "Обычный способ", "Наш сервис", "Экономия", "%", "Начал со способа"], full.map(pair => [String(pair.participant), pair.task, say(pair.before), say(pair.after), diff(pair.saved), share(pair.percent), ways[pair.first]])) : null),
    sum.both ? el("section", { id: "research-quality" }, el("h2", { className: "project-h2" }, "Успешность, ошибки и помощь"), el("p", { className: "small" }, "Где пройдены оба способа: " + pairsWord(sum.both) + ". Числа сравниваем, только если они известны для обоих способов."),
      table(["", ...Object.values(ways), "Данные"], [["Выполнили задание", sum.finished.usual + " из " + sum.both, sum.finished.ours + " из " + sum.both, pairsWord(sum.both)], ["Просили помощи, раз", String(sum.help.usual), String(sum.help.ours), pairsWord(sum.both)],
        ...sum.counted.map(({ key, known, usual, ours }) => [counters[key] + ", медиана", number(usual), number(ours), known + " из " + sum.both])])) : null,
    open.length ? el("section", { id: "research-open" }, el("h2", { className: "project-h2" }, "Незавершённые пары"),
      table(["Участник", "Задача", "Почему не в расчёте", ""], open.map(pair => [String(pair.participant), pair.task, pairStates[pair.state], pair.state === "second" && !loadResearch().active ? button("Пройти вторым способом", "text-btn", () => { plan = { participant: pair.participant, task: pair.task, way: otherWay(pair.first) }; isNext = false; render(); view.querySelector("h2").scrollIntoView({ block: "center" }); }, { "aria-label": "Участник " + pair.participant + ": пройти вторым способом" }) : ""]))) : null,
    el("section", {}, el("h2", { className: "project-h2" }, "Попытки"), el("div", { className: "head-actions" }, button("Скачать пары, CSV", "secondary", () => download("Парное сравнение.csv", pairsCsv(sessions), "text/csv;charset=utf-8"), { id: "research-pairs-csv" }), button("Скачать попытки, CSV", "secondary", () => download("Проверка на участниках.csv", researchCsv(sessions), "text/csv;charset=utf-8"), { id: "research-csv" })),
      table(["Участник", "Задача", "Способ", "Итог", "До результата", "Помощь", ""], sessions.map((session, index) => [String(session.participant), session.task, ways[session.way] + (session.isDemo ? ", демо" : ""), session.end === "finished" ? "Выполнил" : "Остановился", say(secondsOf(session, "resultAt")), session.help.length ? session.help.map(({ stage }) => stageNames[stage] ?? "отмечена").join(", ") : "Не просил",
        button("Удалить", "text-btn", () => openDialog("Удалить попытку?", el("p", {}, "Запись участника " + session.participant + " исчезнет из этого браузера, вернуть её нельзя."), { save: "Удалить", onSave: () => { const data = loadResearch(); message = "Попытка удалена."; store({ ...data, sessions: data.sessions.filter((_, i) => i !== index) }); } }), { "aria-label": "Удалить попытку участника " + session.participant })])))];
}
render();
addEventListener("pageshow", event => { if (event.persisted) render(); });
