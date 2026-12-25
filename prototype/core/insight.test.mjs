// Сводка, очередь, «до и после», внешние проекты, калькулятор: проверяем на маленьких примерах, где ответ виден глазами.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildUpdate, buildRevocation, emptyProfile, notableChanges, changesMark, readProfile, readUpdate } from "./profile.mjs";
import { buildProjects, attention, happened, isExternal, stateAt, daysBetween } from "./office-model.mjs";
import { createStore } from "./office-store.mjs";
import { digestPeriod, buildDigest, digestReport, digestXlsx } from "./office-digest.mjs";
import { compareProgress, pointOf } from "./office-progress.mjs";
import { countEffect, effectDemo } from "./effect.mjs";

const TODAY = "2026-12-25";
const all = ["about", "growth", "money", "needs"];
const put = (id, day, record, groups = all, time = "T09:00:00.000Z") => buildUpdate({ ...emptyProfile(id), history: [{ date: day, stage: null, status: "active", teamSize: null, monthlyRevenue: null, activeUsers: null, payingCustomers: null, pilots: null, investments: null, grants: null, ...record }] }, { name: id }, { groups }, day + time);
const card = (id, extra = {}) => ({ id, origin: "staff", name: id, cohortId: null, createdAt: "2026-01-10", part: null, updates: [], ...extra });
const empty = { care: {}, requests: [], tasks: [], partners: [], queue: [] };
const memory = () => { const data = {}; return { read: key => data[key] ?? null, write: (key, text) => { data[key] = text; } }; };
const demoBase = () => { const store = createStore("demo", memory()); const care = Object.fromEntries(store.list("care").map(item => [item.id, item])); return { store, projects: buildProjects(store.list("projects"), store.updates()), care, cohorts: store.list("cohorts"), requests: store.requests(), tasks: store.list("tasks"), partners: store.list("partners"), queue: store.list("queue") }; };

test("Сводка: срок включает сегодня, свои даты проверяются", () => {
  assert.deepEqual(digestPeriod({}, TODAY), { key: "7", from: "2026-12-19", to: TODAY });
  assert.equal(digestPeriod({ digest: "30" }, "2027-01-05").from, "2026-12-07");
  assert.deepEqual(digestPeriod({ digest: "own", from: "2026-11-01", to: "2026-11-30" }, TODAY), { key: "own", from: "2026-11-01", to: "2026-11-30" });
  for (const bad of [{ from: "2026-12-01", to: "2026-11-01" }, { from: "", to: TODAY }, { from: "2026-12-01", to: "2027-01-01" }]) assert.equal(digestPeriod({ digest: "own", ...bad }, TODAY).key, "7");
});

test("Сводка: считаем события из истории, а не догадки", () => {
  const projects = buildProjects([card("А"), card("Б"), card("В"), card("Г"), card("Молчун")], [
    // Продаж не было, потом появились: это событие недели.
    put("А", "2026-11-20", { stage: "mvp", payingCustomers: 0, monthlyRevenue: 0, pilots: 0, investments: 0, grants: 100 }), put("А", "2026-12-22", { stage: "sales", payingCustomers: 2, monthlyRevenue: 10, pilots: 1, investments: 500, grants: 100 }),
    // Первая же запись сообщает о продажах: когда они начались, неизвестно.
    put("Б", "2026-12-23", { stage: "sales", payingCustomers: 5, monthlyRevenue: 50, investments: 900 }),
    put("В", "2026-12-18", { stage: "idea" }), put("Г", "2026-12-20", { stage: "pilot", pilots: 1 }), buildRevocation("Г", "2026-12-21T09:00:00.000Z")
  ]);
  const digest = buildDigest(projects, { ...empty, requests: [{ projectId: "А", createdAt: "2026-12-18T21:30:00.000Z", categoryLabel: "Клиенты", status: "solved", solvedAt: "2026-12-24" }], tasks: [{ projectId: "А", title: "т", due: "2026-12-24", done: false }, { projectId: "А", title: "т", due: TODAY, done: false }] }, digestPeriod({}, TODAY));
  const count = Object.fromEntries(digest.items.map(({ key, rows }) => [key, rows.length]));
  assert.deepEqual(count, { updated: 2, created: 0, applied: 0, sale: 1, pilot: 1, investments: 1, grants: 0, asked: 1, solved: 1, quiet: 1, late: 1 });
  assert.equal(digest.items.find(({ key }) => key === "investments").rows[0].sum, 500);
  assert.match(digest.text, /^За последние 7 дней 2 команды обновили сведения\. /u);
  assert.match(digest.text, /У 1 команды сведения не обновлялись больше 60 дней\. 1 задача просрочена\.$/u);
  assert.ok(!digest.items.some(({ rows }) => rows.some(({ id }) => id === "Г")), "после отзыва проект не попадает в события");
  assert.equal(happened(projects.find(({ id }) => id === "Б"), "sale", "2026-12-19", TODAY), null);
});

test("Сводка по пустой базе и файлы", () => {
  const none = buildDigest([], empty, digestPeriod({}, TODAY));
  assert.equal(none.text, "За последние 7 дней ни одна команда не обновляла сведения.");
  const demo = demoBase();
  const digest = buildDigest(demo.projects, demo, digestPeriod({}, TODAY));
  const report = digestReport(digest, true);
  assert.match(report, /вымышлены/u);
  assert.doesNotMatch(report + JSON.stringify(digest), /undefined|NaN|\[object|Invalid/u);
  for (const { key, count } of digest.parts.filter(part => part.key)) assert.equal(count, digest.items.find(item => item.key === key).rows.length);
  assert.ok(new TextDecoder().decode(digestXlsx(digest, true)).startsWith("PK"));
  const month = buildDigest(demo.projects, demo, digestPeriod({ digest: "30" }, TODAY));
  assert.ok(digest.items.every((item, index) => item.isState || item.rows.length <= month.items[index].rows.length));
});

test("Очередь: обработанное не возвращается без нового основания", () => {
  const { store, ...base } = demoBase();
  const queue = attention(base.projects, base, TODAY);
  assert.equal(new Set(queue.map(({ id }) => id)).size, queue.length);
  assert.ok(queue.every(({ at, text, action, name }) => at && text && action && name));
  assert.deepEqual(queue.map(({ priority }) => priority), queue.map(({ priority }) => priority).sort());
  const stale = queue.find(({ kind }) => kind === "stale");
  store.put("queue", { id: stale.id, doneAt: TODAY });
  const read = projects => attention(projects, { ...base, queue: store.list("queue") }, TODAY);
  assert.equal(read(base.projects).length, queue.length - 1);
  assert.equal(attention(base.projects, { ...base, queue: store.list("queue") }, TODAY, true).length, 1);
  assert.ok(!read(base.projects).some(({ id }) => id === stale.id));
  // Команда снова прислала данные и опять замолчала: это новое основание.
  const later = base.projects.map(project => (project.id === stale.projectId ? { ...project, updates: [...project.updates, { ...project.updates.at(-1), updatedAt: "2026-09-01T09:00:00.000Z" }] } : project));
  assert.ok(read(later).some(({ kind, projectId }) => kind === "stale" && projectId === stale.projectId));
  assert.ok(attention(base.projects, { ...base, queue: [{ id: queue[0].id, assigneeId: "demo-ex-1" }] }, TODAY).find(({ id }) => id === queue[0].id).ownerId === "demo-ex-1");
});

test("Очередь: молчание с 91-го дня, запрос компании только к тем, кто разрешил показ", () => {
  const of = day => attention(buildProjects([card("А")], [put("А", day, { stage: "mvp" })]), empty, TODAY).filter(({ kind }) => kind === "stale").length;
  assert.equal(daysBetween("2026-09-26", TODAY), 90);
  assert.deepEqual([of("2026-09-26"), of("2026-09-25")], [0, 1]);
  const demo = demoBase();
  const matches = attention(demo.projects, demo, TODAY).filter(({ kind }) => kind === "match");
  assert.ok(matches.length);
  for (const { projectId } of matches) assert.equal(stateAt(demo.projects.find(({ id }) => id === projectId), TODAY).consent.partners, true);
});

test("До и после: пропуск не ноль, ненаступивший срок не в знаменателе, сравниваем одних и тех же", () => {
  const cohort = { id: "c", startedAt: "2026-02-16", finishedAt: "2026-05-25" };
  const own = { cohortId: "c", part: { started: true, finished: true } };
  const projects = buildProjects([card("Обе", own), card("Только вход", own), card("Без выручки", own), card("Ушла", { ...own, part: { started: true, finished: false } }), card("Чужая")], [
    put("Обе", "2026-02-24", { stage: "idea", monthlyRevenue: 0, payingCustomers: 0, pilots: 0 }), put("Обе", "2026-05-20", { stage: "sales", monthlyRevenue: 100, payingCustomers: 2, pilots: 1 }),
    put("Только вход", "2026-02-20", { stage: "mvp", monthlyRevenue: 1000 }),
    put("Без выручки", "2026-02-20", { stage: "mvp" }), put("Без выручки", "2026-06-01", { stage: "pilot", pilots: 2 })
  ]);
  const exit = compareProgress(projects, cohort, "exit", TODAY);
  assert.deepEqual([exit.started, exit.counted.length, exit.given.length, exit.both.length, exit.silent], [4, 3, 2, 2, ["Только вход"]]);
  const revenue = exit.values.find(({ key }) => key === "monthlyRevenue");
  assert.deepEqual([revenue.count, revenue.before, revenue.after, revenue.grew], [1, 0, 100, 1]);
  assert.deepEqual(exit.values.find(({ key }) => key === "grants").before, null);
  const pilot = exit.steps.find(({ key }) => key === "pilot");
  assert.deepEqual([pilot.count, pilot.before.length, pilot.after.length], [2, 0, 2]);
  const yearLater = compareProgress(projects, cohort, "365", TODAY);
  assert.deepEqual([yearLater.counted.length, yearLater.notYet.length, yearLater.silent.length], [0, 3, 0]);
  assert.equal(pointOf(projects[0], cohort, "180", "2026-11-25").state, "waiting");
  assert.equal(pointOf(projects[0], cohort, "180", TODAY).state, "none");
  assert.equal(pointOf(projects[0], { ...cohort, finishedAt: null }, "exit", TODAY).state, "future");
});

test("До и после не показывает закрытые деньги", () => {
  const cohort = { id: "c", startedAt: "2026-02-16", finishedAt: "2026-05-25" };
  const projects = buildProjects([card("А", { cohortId: "c", part: { started: true, finished: true } })], [put("А", "2026-02-24", { stage: "idea", monthlyRevenue: 7 }), put("А", "2026-05-25", { stage: "sales", monthlyRevenue: 77 }), put("А", "2026-07-01", { stage: "sales" }, ["about"])]);
  assert.equal(compareProgress(projects, cohort, "exit", TODAY).values.find(({ key }) => key === "monthlyRevenue").count, 0);
});

test("Внешние проекты: вуз не угадываем", () => {
  assert.deepEqual([{ university: "" }, { university: "МФТИ" }, { university: "Московский физтех" }, { university: "Другой" }, { university: "", notStudent: true }].map(isExternal), [false, false, false, true, true]);
  const profile = { ...emptyProfile("p"), university: "Другой вуз", source: "friends" };
  assert.equal(buildUpdate(profile, { name: "П" }, { groups: ["about"] }).university, "");
  const [project] = buildProjects([], [readUpdate(buildUpdate(profile, { name: "П" }, { groups: ["origin"] })).update]);
  assert.deepEqual([project.university, project.source, isExternal(project)], ["Другой вуз", "friends", true]);
  const [closed] = buildProjects([], [buildUpdate(profile, {}, { groups: ["origin"] }, "2026-12-01T09:00:00.000Z"), buildUpdate(profile, {}, { groups: ["about"] }, "2026-12-02T09:00:00.000Z")]);
  assert.deepEqual([closed.university, closed.source], ["", ""]);
  const old = readProfile(JSON.stringify({ projectId: "x" }));
  assert.deepEqual([old.university, old.notStudent, old.source, old.offerOff], ["", false, "", false]);
});

test("Предложение обновить сведения: только существенное и только то, что автор передаёт", () => {
  const record = { date: "2026-12-01", stage: "pilot", status: "active", teamSize: 3, monthlyRevenue: 100, activeUsers: null, payingCustomers: 10, pilots: 1, investments: null, grants: null };
  const start = { ...emptyProfile("p"), history: [record] };
  const sent = { ...start, lastSent: buildUpdate(start, { name: "П" }, { groups: ["about", "growth"] }) };
  const next = patch => notableChanges({ ...sent, history: [record, { ...record, date: "2026-12-20", ...patch }] }).map(({ key }) => key);
  assert.deepEqual(next({}), []);
  assert.deepEqual(next({ payingCustomers: 10.5 }), []);
  assert.deepEqual(next({ payingCustomers: 11 }), ["payingCustomers"]);
  assert.deepEqual(next({ pilots: 0 }), ["pilots"]);
  assert.deepEqual(next({ stage: "sales" }), ["stage"]);
  assert.deepEqual(next({ monthlyRevenue: 9000 }), [], "о непереданной выручке не напоминаем");
  assert.deepEqual(next({ teamSize: null }), []);
  assert.ok(changesMark(notableChanges(start)).includes("stage:Пилот"));
});

test("Калькулятор: формула совпадает с ручным счётом, пустое не считается нулём", () => {
  assert.equal(countEffect({}), null);
  assert.equal(countEffect({ ...effectDemo, share: 101 }), null);
  assert.equal(countEffect({ ...effectDemo, collect: null }), null);
  const result = countEffect(effectDemo);
  // 90 × 20 мин = 30 ч и 10 ч отчёта. Потом 36 × 20 мин = 12 ч, 54 × 4 мин = 3,6 ч и 2 ч.
  assert.deepEqual([result.before, +result.after.toFixed(2), +result.saved.toFixed(2), Math.round(result.savedYear), Math.round(result.money)], [40, 17.6, 22.4, 269, 17920]);
  assert.equal(countEffect({ ...effectDemo, rate: null }).money, null);
  assert.ok(countEffect({ ...effectDemo, share: 0, reportAfter: 20 }).saved < 0, "экономии может и не быть");
});
