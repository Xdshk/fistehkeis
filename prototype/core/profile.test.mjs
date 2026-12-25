import test from "node:test";
import assert from "node:assert/strict";
import { metrics, readMetric, sayMetric, emptyProfile, readProfile, latest, series, compareRecords, buildUpdate, buildRevocation, compareUpdates, appendUpdate, metricFacts, withMetrics, readiness, catalogStageOf } from "./profile.mjs";
import { autoBlock } from "./auto-block.mjs";
import { recommendOpportunities } from "./opportunities.mjs";

const [revenue, clients] = metrics;
const record = (date, extra) => ({ date, at: "", stage: null, status: "active", ...Object.fromEntries(metrics.map(({ key }) => [key, null])), ...extra });
const profile = { ...emptyProfile("p1"), industry: ["Образование"], needs: ["clients"], programs: ["Физтех.Идея"], accelerators: ["Физтех.Старт", "Физтех.Идея"], contacts: "a@example.com",
  history: [record("2026-12-01", { stage: "pilot", payingCustomers: 8, monthlyRevenue: 65000, pilots: 0 }), record("2026-11-01", { stage: "mvp", payingCustomers: 2, monthlyRevenue: 15000 })] };

test("Ноль и отсутствие данных различаются", () => {
  assert.deepEqual([readMetric(clients, ""), readMetric(clients, "0")], [{ value: null }, { value: 0 }]);
  assert.deepEqual([sayMetric(clients, null), sayMetric(clients, 0)], ["Нет данных", "0"]);
  assert.equal(readMetric(revenue, "65 000,50 ₽").value, 65000.5);
  for (const text of ["-5", "много", "1e5", "1,234"]) assert.ok(readMetric(revenue, text).problem, text);
  assert.ok(readMetric(clients, "2,5").problem);
});

test("История идёт по датам, порядок ввода не важен, пропуск не ноль", () => {
  assert.equal(latest(profile).date, "2026-12-01");
  assert.deepEqual(series(profile, "pilots"), [{ date: "2026-11-01", value: null }, { date: "2026-12-01", value: 0 }]);
  const fixed = { ...profile, history: [...profile.history, record("2026-12-01", { payingCustomers: 9 })] };
  assert.equal(latest(fixed).payingCustomers, 9);
  assert.equal(fixed.history.length, 3, "прежняя запись осталась");
  const rows = compareRecords(profile.history[1], profile.history[0]).map(({ label, before, after }) => [label, before, after]);
  assert.deepEqual(rows[0], ["Стадия", "MVP", "Пилот"]);
  assert.deepEqual(rows.find(([label]) => label === "Пилоты"), ["Пилоты", "Нет данных", "0"]);
});

test("В обновление попадают только разрешённые группы, контактов нет", () => {
  const facts = { name: "Икс", description: "Описание" };
  const update = buildUpdate(profile, facts, { groups: ["about", "growth"] }, "2026-12-25T10:00:00.000Z");
  assert.deepEqual(Object.keys(update), ["schemaVersion", "projectId", "name", "description", "industry", "stage", "status", "teamSize", "monthlyRevenue", "activeUsers", "payingCustomers", "pilots", "investments", "grants", "needs", "programs", "details", "contacts", "sheet", "applications", "university", "notStudent", "source", "sections", "updatedAt", "consent"]);
  assert.deepEqual([update.stage, update.payingCustomers, update.pilots, update.activeUsers, update.monthlyRevenue], ["pilot", 8, 0, null, null]);
  assert.deepEqual([update.needs, update.programs, update.consent], [[], [], { office: true, experts: false, partners: false, partnerMoney: false }]);
  assert.ok(!JSON.stringify(update).includes("example.com"));
  assert.deepEqual(buildUpdate(profile, facts, { groups: ["needs"] }).programs, ["Физтех.Идея", "Физтех.Старт"]);
});

test("Сравнение показывает старое и новое, в том числе то, что перестали передавать", () => {
  const facts = { name: "Икс", description: "" };
  const before = buildUpdate({ ...profile, history: [profile.history[1]] }, facts, { groups: ["about", "growth", "money"] });
  const rows = compareUpdates(before, buildUpdate(profile, facts, { groups: ["about", "growth"] }), ["about", "growth"]);
  const row = key => rows.find(item => item.key === key);
  assert.deepEqual([row("payingCustomers").before, row("payingCustomers").after, row("payingCustomers").isChanged], ["2", "8", true]);
  assert.equal(row("name").isChanged, false);
  assert.equal(row("monthlyRevenue").after, "Не передаётся");
  assert.equal(row("needs"), undefined);
});

test("Прежнее обновление без новых полей сравнивается, длинный лист меняется заметно", () => {
  const { details, sheet, applications, contacts, sections, ...old } = buildUpdate(readProfile(JSON.stringify({ projectId: "p", name: "А" })), { name: "А" }, { groups: ["about"] });
  const profile = readProfile(JSON.stringify({ projectId: "p", name: "А", lastSent: old }));
  const next = buildUpdate(profile, { name: "А", sheet: "я".repeat(300) + "1" }, { groups: ["about", "documents", "details"] });
  assert.equal(compareUpdates(profile.lastSent, next, ["about", "documents", "details"]).find(({ key }) => key === "sheet").isChanged, true);
  assert.equal(compareUpdates(next, { ...next, sheet: "я".repeat(300) + "2" }, ["documents"]).find(({ key }) => key === "sheet").isChanged, true);
});

test("Журнал дополняется, испорченный не затирается, отзыв без сведений", () => {
  const first = appendUpdate(null, { projectId: "a" });
  assert.deepEqual(JSON.parse(appendUpdate(first, { projectId: "b" })).map(item => item.projectId), ["a", "b"]);
  assert.equal(appendUpdate("{}", {}), null);
  assert.equal(appendUpdate("сломано", {}), null);
  const off = buildRevocation("p1", "2026-12-25T10:00:00.000Z");
  assert.deepEqual([off.projectId, off.name, off.stage, off.consent], ["p1", "", null, { office: false, experts: false, partners: false, partnerMoney: false }]);
});

test("Испорченный профиль не ломает страницу", () => {
  for (const text of [null, "", "[]", "{}", "не json"]) assert.equal(readProfile(text), null);
  const read = readProfile(JSON.stringify({ ...profile, logo: "javascript:1", consent: { office: "да" }, history: [{ date: "2026-02-31" }, { date: "2026-01-05", payingCustomers: -1, stage: "x" }] }));
  assert.deepEqual([read.logo, read.consent.office, read.history.length, read.history[0].payingCustomers, read.history[0].stage], ["", false, 1, null, null]);
  assert.deepEqual(readProfile(JSON.stringify(profile)), profile);
});

test("Показатели дополняют пустые ответы и не трогают написанное автором", () => {
  assert.equal(autoBlock(metricFacts({ ...profile, history: [...profile.history, record("2026-10-01", { monthlyRevenue: 0 })] }).finance, { chart: true }).block.chart.rows.length, 3);
  const merged = withMetrics({ name: "Икс", results: "Своё", stage: "" }, profile);
  assert.deepEqual([merged.results, merged.stage], ["Своё", "Пилот"]);
  assert.equal(metricFacts(emptyProfile("x")).results, "");
});

test("Готовность называет недостающее, стадия профиля управляет подбором", () => {
  const empty = readiness({}, emptyProfile("x"));
  assert.deepEqual([empty.done, empty.missing.length], [0, empty.total]);
  assert.ok(!readiness({ name: "Икс" }, profile).missing.some(({ label }) => ["Название", "Стадия", "Показатели", "Отрасль"].includes(label)));
  assert.equal(catalogStageOf(profile), "pilot");
  assert.equal(recommendOpportunities({ name: "Икс" }, { known: { stage: "pilot", domains: ["edtech"] } }).profile.stage, "pilot");
  assert.deepEqual(recommendOpportunities({ name: "Икс" }, { known: { domains: ["edtech"] } }).profile.domains, ["edtech"]);
});

test("Готовность: название из профиля засчитано, найденное в документах отличается от пропуска", () => {
  const profile = { ...emptyProfile("x"), name: "Сфера" };
  const ready = readiness({ team: "Двое" }, profile, ["about", "name", "team"]);
  assert.ok(![...ready.missing, ...ready.unconfirmed].some(({ key }) => ["name", "team"].includes(key)));
  assert.deepEqual(ready.unconfirmed, [{ key: "about", label: "Краткое описание" }]);
  assert.equal(ready.done + ready.missing.length + ready.unconfirmed.length, ready.total);
});
test("Демопроект: профиль, документы и карточка Офиса говорят одно и то же", async () => {
  const { demoProfile, demoDocuments } = await import("./forms.mjs");
  const { projects, cohorts } = await import("./office-demo.mjs");
  const sphere = projects.find(({ id }) => id === demoProfile.projectId);
  const profile = readProfile(JSON.stringify(demoProfile));
  const last = sphere.updates.at(-1);
  assert.equal(profile.university, sphere.university);
  assert.ok(profile.programs.includes(cohorts.find(({ id }) => id === sphere.cohortId).program));
  assert.ok(demoDocuments[1].pages[0].includes(profile.name) && demoDocuments[1].pages[0].includes(profile.lastSent.description));
  assert.deepEqual([last.description, last.industry, last.stage, last.payingCustomers], [profile.lastSent.description, profile.lastSent.industry, profile.lastSent.stage, profile.lastSent.payingCustomers]);
  // Группу «Суть проекта» основатель не отмечал: у Офиса её быть не должно.
  assert.deepEqual(last.sections, demoProfile.groups);
  assert.ok(sphere.updates.every(({ details }) => Object.values(details).every(value => value === "")));
});
