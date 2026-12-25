// Проверка на участниках: журнал одной попытки, сравнение двух способов и обезличенная выгрузка.
// Содержимое документов, ответы, имена и суммы сюда не попадают: только время, счётчики и ответы на закрытые вопросы.
export const RESEARCH_KEY = "osp:research:v1";
export const ways = { usual: "Обычный способ", ours: "Наш сервис" };
export const stageNames = { documents: "Документы", review: "Сверка", draft: "Результат", programs: "Программы", project: "Мой проект" };
export const reuseAnswers = { yes: "Да", rather: "Скорее да", unsure: "Не знаю", ratherNot: "Скорее нет", no: "Нет" };
export const shareReasons = { benefit: "Вижу пользу для проекта", trust: "Доверяю Офису", control: "Понятно, что уйдёт", noNeed: "Не вижу пользы", privacy: "Не хочу раскрывать данные", unclear: "Непонятно, что будет с данными", other: "Другая причина" };
export const counters = { fixes: "Ручные исправления", mismatches: "Расхождения", missed: "Пропущенные поля" };

/** Без согласия участника запись не начинается. */
export function startSession({ participant, way, task, hasConsent }, now = Date.now()) {
  if (hasConsent !== true) return null;
  if (!Object.hasOwn(ways, way) || !Number.isInteger(participant) || participant < 1) return null;
  return { participant, way, task: String(task ?? "").slice(0, 120), hasConsent: true, startedAt: now, resultAt: null, endedAt: null, end: null, stages: [], help: [], fixes: null, mismatches: null, missed: null, isDemo: false, reuse: "", share: "", reason: "" };
}
/** Каждый этап записываем один раз: когда участник до него дошёл. */
export const passStage = (session, stage, now = Date.now()) => (!Object.hasOwn(stageNames, stage) || session.stages.some(item => item.stage === stage) ? session : { ...session, stages: [...session.stages, { stage, at: now }] });
export const gotResult = (session, now = Date.now()) => (session.resultAt ? session : { ...session, resultAt: now });
export const askedHelp = (session, stage, now = Date.now()) => ({ ...session, help: [...session.help, { stage: Object.hasOwn(stageNames, stage) ? stage : "", at: now }] });

const count = value => (Number.isInteger(value) && value >= 0 && value < 10000 ? value : null);
export function endSession(session, { end, fixes, mismatches, missed, isDemo = false, reuse = "", share = "", reason = "" }, now = Date.now()) {
  return { ...session, endedAt: now, end: end === "finished" ? "finished" : "stopped", fixes: count(fixes), mismatches: count(mismatches), missed: count(missed), isDemo: isDemo === true,
    reuse: Object.hasOwn(reuseAnswers, reuse) ? reuse : "", share: ["yes", "no"].includes(share) ? share : "", reason: Object.hasOwn(shareReasons, reason) ? reason : "" };
}

export function readResearch(text) {
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  const isSession = item => item?.hasConsent === true && Object.hasOwn(ways, item.way ?? "") && Number.isFinite(item.startedAt) && Array.isArray(item.stages) && Array.isArray(item.help);
  return { active: isSession(data?.active) ? data.active : null, sessions: (Array.isArray(data?.sessions) ? data.sessions : []).filter(item => isSession(item) && Number.isFinite(item.endedAt)) };
}

export const secondsOf = (session, key) => (session[key] === null ? null : Math.round((session[key] - session.startedAt) / 1000));
export function median(values) {
  const known = values.filter(value => value !== null).sort((a, b) => a - b);
  if (!known.length) return null;
  const middle = known.length >> 1;
  return known.length % 2 ? known[middle] : (known[middle - 1] + known[middle]) / 2;
}
/** Медианы по каждому способу. Время до результата считаем только у тех, кто его получил. */
export function compareWays(sessions) {
  return Object.keys(ways).map(way => {
    const own = sessions.filter(session => session.way === way);
    return { way, count: own.length, finished: own.filter(({ end }) => end === "finished").length, result: median(own.map(session => secondsOf(session, "resultAt"))), total: median(own.map(session => secondsOf(session, "endedAt"))),
      ...Object.fromEntries(Object.keys(counters).map(key => [key, median(own.map(session => session[key]))])), help: own.length ? own.reduce((sum, { help }) => sum + help.length, 0) : null, reuse: own.filter(({ reuse }) => ["yes", "rather"].includes(reuse)).length, answered: own.filter(({ reuse }) => reuse).length };
  });
}
/** Обезличенная выгрузка: номер участника вместо имени, без даты и времени суток. */
export function researchCsv(sessions) {
  const heads = ["Участник", "Способ", "Задача", "Чем закончилось", "Секунд до результата", "Секунд всего", "Этапы", ...Object.values(counters), "Где нужна помощь", "Готов пользоваться снова", "Согласен передавать данные в ОСП", "Причина", "Вымышленные документы"];
  const cell = value => { const text = value === null || value === undefined ? "" : String(value); const safe = /^[=+\-@\t\r]/u.test(text) ? "'" + text : text; return /[";\n\r]/u.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe; };
  const rows = sessions.map(session => [session.participant, ways[session.way], session.task, session.end === "finished" ? "Завершил" : "Остановился", secondsOf(session, "resultAt"), secondsOf(session, "endedAt"),
    session.stages.map(({ stage, at }) => stageNames[stage] + " " + Math.round((at - session.startedAt) / 1000) + " с").join(", "), ...Object.keys(counters).map(key => session[key]), session.help.map(({ stage }) => stageNames[stage] ?? "Без этапа").join(", "),
    reuseAnswers[session.reuse], { yes: "Да", no: "Нет" }[session.share], shareReasons[session.reason], session.isDemo ? "Да" : "Нет"]);
  return "\ufeff" + [heads, ...rows].map(row => row.map(cell).join(";")).join("\r\n") + "\r\n";
}
