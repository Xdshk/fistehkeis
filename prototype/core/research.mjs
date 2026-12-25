// Проверка на участниках: журнал одной попытки, сравнение двух способов и обезличенная выгрузка.
// Содержимое документов, ответы, имена и суммы сюда не попадают: только время, счётчики и ответы на закрытые вопросы.
export const RESEARCH_KEY = "osp:research:v1";
export const ways = { usual: "Обычный способ", ours: "Наш сервис" };
export const stageNames = { documents: "Документы", review: "Сверка", draft: "Результат", programs: "Программы", project: "Мой проект" };
export const reuseAnswers = { yes: "Да", rather: "Скорее да", unsure: "Не знаю", ratherNot: "Скорее нет", no: "Нет" };
export const shareReasons = { benefit: "Вижу пользу для проекта", trust: "Доверяю Офису", control: "Понятно, что уйдёт", noNeed: "Не вижу пользы", privacy: "Не хочу раскрывать данные", unclear: "Непонятно, что будет с данными", other: "Другая причина" };
export const counters = { errors: "Ошибки в готовом результате", fixes: "Ручные исправления", mismatches: "Расхождения", missed: "Пропущенные поля" };

/** Без согласия участника запись не начинается. */
export function startSession({ participant, way, task, hasConsent }, now = Date.now()) {
  if (hasConsent !== true) return null;
  if (!Object.hasOwn(ways, way) || !Number.isInteger(participant) || participant < 1) return null;
  return { participant, way, task: String(task ?? "").slice(0, 120), hasConsent: true, startedAt: now, resultAt: null, endedAt: null, end: null, stages: [], help: [], errors: null, fixes: null, mismatches: null, missed: null, isDemo: false, reuse: "", share: "", reason: "" };
}
/** Каждый этап записываем один раз: когда участник до него дошёл. */
export const passStage = (session, stage, now = Date.now()) => (!Object.hasOwn(stageNames, stage) || session.stages.some(item => item.stage === stage) ? session : { ...session, stages: [...session.stages, { stage, at: now }] });
export const gotResult = (session, now = Date.now()) => (session.resultAt ? session : { ...session, resultAt: now });
export const askedHelp = (session, stage, now = Date.now()) => ({ ...session, help: [...session.help, { stage: Object.hasOwn(stageNames, stage) ? stage : "", at: now }] });

const count = value => (Number.isInteger(value) && value >= 0 && value < 10000 ? value : null);
export function endSession(session, { end, errors, fixes, mismatches, missed, isDemo = false, reuse = "", share = "", reason = "" }, now = Date.now()) {
  return { ...session, endedAt: now, end: end === "finished" ? "finished" : "stopped", errors: count(errors), fixes: count(fixes), mismatches: count(mismatches), missed: count(missed), isDemo: isDemo === true,
    reuse: Object.hasOwn(reuseAnswers, reuse) ? reuse : "", share: ["yes", "no"].includes(share) ? share : "", reason: Object.hasOwn(shareReasons, reason) ? reason : "" };
}

export function readResearch(text) {
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  const isSession = item => item?.hasConsent === true && Object.hasOwn(ways, item.way ?? "") && Number.isFinite(item.startedAt) && Array.isArray(item.stages) && Array.isArray(item.help);
  // В старых записях части полей нет: пропуск остаётся пропуском.
  const tidy = item => ({ ...item, resultAt: Number.isFinite(item.resultAt) ? item.resultAt : null, ...Object.fromEntries(Object.keys(counters).map(key => [key, count(item[key])])) });
  return { active: isSession(data?.active) ? data.active : null, sessions: (Array.isArray(data?.sessions) ? data.sessions : []).filter(item => isSession(item) && Number.isFinite(item.endedAt)).map(tidy) };
}

export const secondsOf = (session, key) => (session[key] === null ? null : Math.round((session[key] - session.startedAt) / 1000));
export function median(values) {
  const known = values.filter(value => value !== null).sort((a, b) => a - b);
  if (!known.length) return null;
  const middle = known.length >> 1;
  return known.length % 2 ? known[middle] : (known[middle - 1] + known[middle]) / 2;
}
/* Парное сравнение: один участник, одно задание, два способа */

export const otherWay = way => (way === "usual" ? "ours" : "usual");
/** Регистр, лишние пробелы и точка в конце не делают задание другим. */
export const taskKey = task => String(task ?? "").toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/\s+/gu, " ").replace(/[\s.]+$/u, "").trim();
const pairKey = ({ participant, task }) => participant + "|" + taskKey(task);
export const pairStates = { full: "Полная", second: "Второй способ не пройден", unfinished: "Задание не выполнено", noTime: "Не отмечено время результата" };

/** Пары в порядке начала. Повтор того же способа не берём: участник уже знает задание. Демо сюда не передаём. */
function pairsOf(sessions) {
  const groups = new Map();
  for (const session of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    const pair = groups.get(pairKey(session)) ?? { participant: session.participant, task: session.task, first: session.way, usual: null, ours: null, repeats: 0 };
    if (pair[session.way]) pair.repeats += 1; else pair[session.way] = session;
    groups.set(pairKey(session), pair);
  }
  return [...groups.values()].map(pair => {
    const both = [pair.usual, pair.ours];
    const state = both.includes(null) ? "second" : both.some(({ end }) => end !== "finished") ? "unfinished" : both.some(({ resultAt }) => resultAt === null) ? "noTime" : "full";
    const [before, after] = both.map(session => (session ? secondsOf(session, "resultAt") : null));
    const saved = state === "full" ? before - after : null;
    return { ...pair, state, before, after, saved, percent: saved === null || before === 0 ? null : saved / before * 100 };
  });
}

/**
 * Сводка: пары, медиана личной экономии и отдельно успешность, ошибки и помощь.
 * Время сравниваем только в полных парах. У участника с несколькими заданиями сначала берём его собственную медиану, чтобы он не весил больше других.
 * Успешность, ошибки и помощь считаем там, где пройдены оба способа, ошибки только при двух известных числах.
 */
export function comparePairs(sessions) {
  const pairs = pairsOf(sessions.filter(({ isDemo }) => isDemo !== true));
  const full = pairs.filter(({ state }) => state === "full");
  const both = pairs.filter(({ state }) => state !== "second");
  const people = [...new Set(full.map(({ participant }) => participant))];
  const typical = key => median(people.map(person => median(full.filter(({ participant }) => participant === person).map(pair => pair[key]))));
  const counted = Object.keys(counters).map(key => {
    const known = both.filter(({ usual, ours }) => usual[key] !== null && ours[key] !== null);
    return { key, known: known.length, usual: median(known.map(({ usual }) => usual[key])), ours: median(known.map(({ ours }) => ours[key])) };
  });
  const total = read => (both.length ? both.reduce((sum, pair) => sum + read(pair), 0) : null);
  return {
    pairs, full: full.length, people: people.length, open: pairs.length - full.length, both: both.length, demo: sessions.length - sessions.filter(({ isDemo }) => isDemo !== true).length,
    repeats: pairs.reduce((sum, { repeats }) => sum + repeats, 0), saved: typical("saved"), percent: typical("percent"), counted,
    firstUsual: full.filter(({ first }) => first === "usual").length,
    finished: { usual: total(({ usual }) => Number(usual.end === "finished")), ours: total(({ ours }) => Number(ours.end === "finished")) },
    help: { usual: total(({ usual }) => usual.help.length), ours: total(({ ours }) => ours.help.length) }
  };
}

/** Проходил ли участник это задание этим способом. Демопопытка не считается. */
export const isDone = (sessions, { participant, task, way }) => sessions.some(session => session.isDemo !== true && session.way === way && pairKey(session) === pairKey({ participant, task }));
/** Кому предложить второй способ: участник последней попытки, если пара не собрана. */
export function pendingPair(sessions) {
  const last = sessions.filter(({ isDemo }) => isDemo !== true).sort((a, b) => a.endedAt - b.endedAt).at(-1);
  if (!last) return null;
  const next = { participant: last.participant, task: last.task, way: otherWay(last.way) };
  return isDone(sessions, next) ? null : next;
}
/** Следующий участник начинает со способа, с которого начинали реже: так знакомство с заданием не помогает одному способу. */
export function nextParticipant(sessions) {
  const starts = pairsOf(sessions.filter(({ isDemo }) => isDemo !== true)).map(({ first }) => first);
  const usual = starts.filter(way => way === "usual").length;
  return { participant: Math.max(0, ...sessions.map(({ participant }) => participant)) + 1, way: usual > starts.length - usual ? "ours" : "usual", task: sessions.at(-1)?.task ?? "" };
}

const csvOf = rows => {
  const cell = value => { const text = value === null || value === undefined ? "" : typeof value === "number" ? String(value).replace(".", ",") : String(value); const safe = typeof value !== "number" && /^[=+\-@\t\r]/u.test(text) ? "'" + text : text; return /[";\n\r]/u.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe; };
  return "\ufeff" + rows.map(row => row.map(cell).join(";")).join("\r\n") + "\r\n";
};
/** Строка на пару. Экономия отрицательная, если с сервисом вышло дольше. Чего не измерили, то пусто. */
export function pairsCsv(sessions) {
  const sides = [["usual", "обычный способ"], ["ours", "наш сервис"]];
  const heads = ["Участник", "Задача", "Пара", "Начал со способа", ...sides.map(([, name]) => "Секунд до результата, " + name), "Экономия, секунд", "Экономия, %", ...sides.map(([, name]) => "Выполнил, " + name), ...Object.values(counters).flatMap(label => sides.map(([, name]) => label + ", " + name)), ...sides.map(([, name]) => "Просил помощи, раз, " + name)];
  return csvOf([heads, ...comparePairs(sessions).pairs.map(pair => [pair.participant, pair.task, pairStates[pair.state], ways[pair.first], pair.before, pair.after, pair.saved, pair.percent === null ? null : Number(pair.percent.toFixed(1)),
    ...sides.map(([way]) => (pair[way] ? (pair[way].end === "finished" ? "Да" : "Нет") : null)), ...Object.keys(counters).flatMap(key => sides.map(([way]) => pair[way]?.[key])), ...sides.map(([way]) => pair[way]?.help.length)])]);
}
/** Обезличенная выгрузка: номер участника вместо имени, без даты и времени суток. */
export function researchCsv(sessions) {
  const heads = ["Участник", "Способ", "Задача", "Чем закончилось", "Секунд до результата", "Секунд всего", "Этапы", ...Object.values(counters), "Где нужна помощь", "Готов пользоваться снова", "Согласен передавать данные в ОСП", "Причина", "Вымышленные документы"];
  const rows = sessions.map(session => [session.participant, ways[session.way], session.task, session.end === "finished" ? "Завершил" : "Остановился", secondsOf(session, "resultAt"), secondsOf(session, "endedAt"),
    session.stages.map(({ stage, at }) => stageNames[stage] + " " + Math.round((at - session.startedAt) / 1000) + " с").join(", "), ...Object.keys(counters).map(key => session[key]), session.help.map(({ stage }) => stageNames[stage] ?? "Без этапа").join(", "),
    reuseAnswers[session.reuse], { yes: "Да", no: "Нет" }[session.share], shareReasons[session.reason], session.isDemo ? "Да" : "Нет"]);
  return csvOf([heads, ...rows]);
}
