// «До и после акселератора»: что команда сама сообщила на входе, на выходе и в контрольные сроки.
// Правила: пропуск не ноль; сравниваем только тех, у кого есть обе точки; ненаступивший срок в знаменатель не входит.
import { stages, metrics } from "./profile.mjs?v=20261226b";
import { stageOrder, addDays, daysBetween } from "./office-model.mjs?v=20261226b";
import { dayOf } from "./dates.mjs?v=20261226b";

/** Порядок показа. Числовые ключи объекта браузер сам переставил бы вперёд. */
export const pointOrder = ["entry", "exit", "30", "90", "180", "365"];
export const points = { entry: "Вход", exit: "Выход", 30: "Через 30 дней", 90: "Через 90 дней", 180: "Через 180 дней", 365: "Через год" };
export const progressMetrics = metrics.filter(({ key }) => key !== "activeUsers");
const BEFORE = 45, AFTER = 35, WINDOW = 15;

/**
 * Одна точка команды: { state, due, at, values }.
 * given: есть обновление рядом со сроком. future: срок не настал. waiting: настал, но окно ответа ещё открыто. none: данных нет.
 */
export function pointOf(project, cohort, key, today) {
  if (!project.part?.started) return { state: "out" };
  if (key !== "entry" && !cohort.finishedAt) return { state: "future" };
  if (key !== "entry" && !project.part.finished) return { state: "out" };
  const due = key === "entry" ? cohort.startedAt : key === "exit" ? cohort.finishedAt : addDays(cohort.finishedAt, Number(key));
  const [from, to] = key === "entry" ? [addDays(due, -BEFORE), addDays(due, AFTER)] : [addDays(due, -WINDOW), addDays(due, WINDOW)];
  if (due > today) return { state: "future", due };
  const near = project.updates.filter(({ updatedAt }) => { const day = dayOf(updatedAt); return day >= from && day <= to && day <= today; })
    .sort((a, b) => Math.abs(daysBetween(due, a.updatedAt)) - Math.abs(daysBetween(due, b.updatedAt)) || a.updatedAt.localeCompare(b.updatedAt))[0];
  if (near) return { state: "given", due, at: dayOf(near.updatedAt), values: near };
  return { state: today <= to ? "waiting" : "none", due };
}

const reached = {
  mvp: ({ stage }) => (stage === null ? null : stageOrder.indexOf(stage) >= stageOrder.indexOf("mvp")),
  pilot: ({ stage, pilots }) => (pilots === null && stage === null ? null : pilots > 0 || (stage !== null && stageOrder.indexOf(stage) >= stageOrder.indexOf("pilot"))),
  sale: ({ monthlyRevenue, payingCustomers }) => (monthlyRevenue === null && payingCustomers === null ? null : monthlyRevenue > 0 || payingCustomers > 0)
};
const reachedLabels = { mvp: "Есть MVP", pilot: "Дошли до пилота", sale: "Есть выручка или платящие клиенты" };

export function compareProgress(projects, cohort, key, today) {
  const teams = projects.filter(({ cohortId, part }) => cohortId === cohort.id && part?.started).map(project => ({ project, points: Object.fromEntries(Object.keys(points).map(name => [name, pointOf(project, cohort, name, today)])) }));
  const counted = teams.filter(team => !["out", "future"].includes(team.points[key].state));
  const given = counted.filter(team => team.points[key].state === "given");
  const both = given.filter(team => team.points.entry.state === "given");
  const ids = list => list.map(({ project }) => project.id);
  const pair = (team, read) => [read(team.points.entry.values), read(team.points[key].values)];
  const known = read => both.map(team => ({ team, pair: pair(team, read) })).filter(({ pair: [a, b] }) => a !== null && b !== null);
  const values = progressMetrics.map(metric => {
    const list = known(state => state[metric.key]);
    const sum = side => list.reduce((total, { pair: item }) => total + item[side], 0);
    return { ...metric, count: list.length, ids: ids(list.map(({ team }) => team)), before: list.length ? sum(0) : null, after: list.length ? sum(1) : null, grew: list.filter(({ pair: [a, b] }) => b > a).length, fell: list.filter(({ pair: [a, b] }) => b < a).length };
  });
  const steps = Object.entries(reached).map(([name, read]) => {
    const list = known(read);
    const at = side => list.filter(({ pair: item }) => item[side]).map(({ team }) => team);
    return { key: name, label: reachedLabels[name], count: list.length, before: ids(at(0)), after: ids(at(1)) };
  });
  const stageCount = side => stageOrder.map(stage => ({ stage, label: stages[stage], ids: ids(both.filter(team => pair(team, state => state.stage)[side] === stage)) }));
  return { teams, key, started: teams.length, counted: ids(counted), given: ids(given), both: ids(both), silent: ids(counted.filter(team => team.points[key].state === "none")), waiting: ids(counted.filter(team => team.points[key].state === "waiting")),
    notYet: ids(teams.filter(team => team.points[key].state === "future")), left: ids(teams.filter(({ project }) => !project.part.finished)), values, steps, stagesBefore: stageCount(0), stagesAfter: stageCount(1),
    working: ids(given.filter(team => team.points[key].values.status === "active")) };
}
