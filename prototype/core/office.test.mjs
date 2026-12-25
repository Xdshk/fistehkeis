import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProjects, stateAt, lastKnown, hasRegularRevenue, periodOf, dashboard, matches, stageSplit, reachedFunnel, revenueSeries, transitionSeries, activitySeries, checkpointOf, checkpointSummary, cohortFunnel, attention, matchPartner, partnerCard, matchExperts, projectHistory, reminderText, addDays, monthName } from "./office-model.mjs";
import { createStore, mergeCatalog, checkProgram, REQUESTS_KEY, isDemoId } from "./office-store.mjs";
import { demoSeed } from "./office-demo.mjs";
import { buildReport, reportXlsx, reportCsv, projectsCsv } from "./office-report.mjs";
import { csvCell, buildXlsx } from "./xlsx.mjs";
import { buildUpdate, buildRevocation, emptyProfile, readUpdate, UPDATES_KEY } from "./profile.mjs";
import { opportunities } from "./opportunities.mjs";

const TODAY = "2026-12-25";
const memory = (start = {}) => { const data = { ...start }; return { data, read: key => data[key] ?? null, write: (key, text) => { data[key] = text; } }; };
const baseOf = store => { const care = Object.fromEntries(store.list("care").map(item => [item.id, item])); return { projects: buildProjects(store.list("projects"), store.updates()), cohorts: store.list("cohorts"), care, requests: store.requests(), tasks: store.list("tasks"), experts: store.list("experts") }; };
const demo = baseOf(createStore("demo", memory()));
const year = periodOf("12", TODAY);
const update = (id, at, fields = {}) => ({ ...buildUpdate({ ...emptyProfile(id), history: [] }, { name: id }, { groups: ["about", "growth", "money", "needs", "contacts", "details"], partners: true, ...fields.consent }, at + "T09:00:00.000Z"), ...fields, consent: { office: true, experts: false, partners: true, partnerMoney: false, ...fields.consent } });
const one = (updates, extra = {}) => buildProjects([{ id: "p", origin: "staff", name: "p", cohortId: "c", createdAt: "2026-01-01", part: { appliedAt: "2026-01-01", started: true, finished: true, demoDay: false }, updates: [], ...extra }], updates)[0];

test("Демобаза: 45 стартапов в основном потоке, записи не противоречат друг другу", () => {
  assert.deepEqual(demoSeed.cohorts.map(({ id }) => demoSeed.projects.filter(({ cohortId }) => cohortId === id).length), [45, 20, 20]);
  assert.equal(new Set(demoSeed.projects.map(({ id }) => id)).size, 91);
  assert.equal(new Set(demoSeed.projects.map(({ name }) => name)).size, 91);
  for (const type of Object.keys(demoSeed)) for (const { id } of demoSeed[type]) assert.ok(isDemoId(id), type + " " + id);
  const ids = new Set(demoSeed.projects.map(({ id }) => id));
  for (const item of ["tasks", "notes", "touches", "requests"].flatMap(type => demoSeed[type])) assert.ok(ids.has(item.projectId));
  for (const { name, updates } of demoSeed.projects) {
    for (const item of updates) {
      const { problem } = readUpdate(item);
      assert.equal(problem, undefined, name);
      assert.ok(item.updatedAt.slice(0, 10) <= TODAY, name);
      if (item.monthlyRevenue > 0) assert.ok(item.payingCustomers > 0, name + ": выручка без клиентов");
      if (item.status !== "active") assert.ok(!item.monthlyRevenue && !item.pilots, name + ": остановлен, а выручка есть");
      if (!item.sections.includes("money")) assert.equal(item.monthlyRevenue, null, name);
      if (!item.sections.includes("contacts")) assert.equal(item.contacts, "", name);
    }
    for (const key of ["grants", "investments"]) updates.reduce((before, item) => { if (item[key] !== null) assert.ok(item[key] >= before, name + ": накопленная сумма уменьшилась"); return item[key] ?? before; }, 0);
  }
});

test("Показатели обзора совпадают с пересчётом вручную", () => {
  const value = Object.fromEntries(dashboard(demo.projects, year, demo).map(item => [item.key, item]));
  const last = demoSeed.projects.map(({ updates }) => [...updates].sort((a, b) => a.updatedAt < b.updatedAt ? 1 : -1)[0]);
  assert.equal(value.all.value, 91);
  assert.equal(value.active.value, last.filter(({ status }) => status === "active").length);
  assert.equal(value.mvp.value, last.filter(({ stage }) => stage === "mvp").length);
  assert.equal(value.sale.value, demoSeed.projects.filter(({ updates }) => updates.some(item => item.payingCustomers > 0 || item.monthlyRevenue > 0)).length);
  let revenue = 0, known = 0;
  for (const { updates } of demoSeed.projects) { if (updates.at(-1).status === "closed") continue; const found = updates.map(item => item.monthlyRevenue).filter(item => item !== null).at(-1); if (found !== undefined) { revenue += found; known += 1; } }
  assert.deepEqual([value.revenue.value, value.revenue.known], [revenue, known]);
  assert.equal(value.investments.value, demoSeed.projects.reduce((sum, { updates }) => sum + (updates.map(item => item.investments).filter(item => item !== null).at(-1) ?? 0), 0));
  assert.equal(value.stale.value, last.filter(({ status, updatedAt }) => status !== "closed" && updatedAt.slice(0, 10) < "2026-11-25").length);
  assert.equal(stageSplit(demo.projects, TODAY).reduce((sum, { ids }) => sum + ids.length, 0), 91);
  for (const item of Object.values(value)) assert.ok(new Set(item.ids).size === item.ids.length && item.ids.length <= 91);
});

test("Нет данных это не ноль", () => {
  const silent = one([update("p", "2026-10-05", { monthlyRevenue: null, pilots: 0 })]);
  const base = { ...demo, projects: [silent], requests: [], care: {} };
  const value = Object.fromEntries(dashboard([silent], year, base).map(item => [item.key, item]));
  assert.equal(value.revenue.value, null);
  assert.equal(value.pilots.value, 0);
  assert.equal(revenueSeries([silent], year).find(({ month }) => month === "2026-10").value, null);
  assert.equal(lastKnown(one([update("p", "2026-10-05", { monthlyRevenue: 5 }), update("p", "2026-11-05", { monthlyRevenue: null })]), "monthlyRevenue", TODAY).value, 5);
});

test("Регулярная выручка: три месяца подряд, пропуск и ноль её прерывают", () => {
  const of = months => one(months.map(([month, value]) => update("p", month + "-10", { monthlyRevenue: value })));
  assert.equal(hasRegularRevenue(of([["2026-10", 1], ["2026-11", 1], ["2026-12", 1]]), TODAY), true);
  assert.equal(hasRegularRevenue(of([["2026-09", 1], ["2026-11", 1], ["2026-12", 1]]), TODAY), false);
  assert.equal(hasRegularRevenue(of([["2026-10", 1], ["2026-11", 0], ["2026-12", 1]]), TODAY), false);
  assert.equal(hasRegularRevenue(of([["2026-11", 1], ["2026-12", 1]]), TODAY), false);
  assert.equal(hasRegularRevenue(of([["2025-11", 1], ["2025-12", 1], ["2026-01", 1]]), TODAY), true);
});

test("Достигнутая стадия не пропадает, когда проект откатился", () => {
  const back = one([update("p", "2026-05-10", { stage: "sales", payingCustomers: 2 }), update("p", "2026-08-10", { stage: "mvp", payingCustomers: 0 })]);
  const base = { ...demo, projects: [back], requests: [] };
  assert.equal(stageSplit([back], TODAY).find(({ key }) => key === "mvp").ids.length, 1);
  assert.equal(reachedFunnel([back], TODAY, base).find(({ key }) => key === "sale").ids.length, 1);
  assert.equal(transitionSeries([back], year).find(({ month }) => month === "2026-05").sale.length, 1);
  assert.equal(stateAt(back, "2026-06-01").stage, "sales");
});

test("Периоды, месяцы и фильтры действуют вместе", () => {
  assert.deepEqual([year.from, year.to, year.months.length], ["2026-01-01", TODAY, 12]);
  assert.deepEqual([periodOf("y2025", TODAY).from, periodOf("y2025", TODAY).to], ["2025-01-01", "2025-12-31"]);
  assert.equal(periodOf("мусор", TODAY).months.length, 12);
  assert.equal(monthName("2026-05"), "май");
  const pick = filters => demo.projects.filter(project => matches(project, filters, demo, TODAY));
  assert.equal(pick({}).length, 91);
  assert.equal(pick({ cohort: "demo-autumn-26" }).length, 45);
  assert.equal(pick({ q: "вибрации" }).length, 1);
  const both = pick({ cohort: "demo-autumn-26", stage: "pilot" });
  assert.ok(both.length && both.every(project => project.cohortId === "demo-autumn-26" && stateAt(project, TODAY).stage === "pilot"));
  for (const item of dashboard(demo.projects, year, demo)) assert.deepEqual(pick({ mark: item.key }).map(({ id }) => id), item.ids, "переход из показателя " + item.key);
  // За прошлый период считаем то, что было известно тогда.
  const past = periodOf("y2025", TODAY);
  assert.equal(dashboard(demo.projects, past, demo).find(({ key }) => key === "all").value, 20);
  assert.ok(activitySeries(demo.projects, year).every(({ ids, base }) => ids.length <= base));
});

test("Контрольные сроки: ответ, молчание, ожидание и будущее различаются", () => {
  const cohort = { id: "c", finishedAt: "2026-10-01", startedAt: "2026-07-01", applied: null };
  const of = dates => one(dates.map(date => update("p", date, { status: "active" })));
  const state = (dates, days, today = TODAY) => checkpointOf(of(dates), cohort, days, today).state;
  assert.equal(addDays("2026-10-01", 30), "2026-10-31");
  assert.equal(state(["2026-11-15"], 30), "answered");
  assert.equal(state(["2026-11-16"], 30), "late");
  assert.equal(state(["2026-09-01"], 30), "silent");
  assert.equal(state(["2026-09-01"], 30, "2026-11-10"), "waiting");
  assert.equal(state(["2026-09-01"], 365), "future");
  assert.equal(checkpointOf({ ...of([]), part: { finished: false } }, cohort, 30, TODAY).state, "none");
  const summary = checkpointSummary([one([update("p", "2026-11-01", { status: "closed" })])], [cohort], 30, TODAY);
  assert.deepEqual([summary.due.length, summary.answered.length, summary.active.length], [1, 1, 0]);
  // Доля работающих не может быть больше доли ответивших.
  for (const days of [30, 60, 90, 180, 365]) { const item = checkpointSummary(demo.projects, demo.cohorts, days, TODAY); assert.ok(item.active.length <= item.answered.length && item.answered.length <= item.due.length); assert.equal(item.due.length + item.notYet.length, demo.projects.filter(({ part }) => part?.finished).length); }
});

test("Путь потока: у долей верные знаменатели, неизвестное число заявок не ноль", () => {
  const { steps } = cohortFunnel(demo.cohorts[0], demo.projects, TODAY);
  const step = key => steps.find(item => item.key === key);
  assert.deepEqual([step("applied").count, step("selected").count, step("selected").base], [412, 45, 412]);
  assert.equal(step("demo").count, 12);
  for (const { count, base } of steps.slice(1)) assert.ok(count <= base);
  const unknown = cohortFunnel({ ...demo.cohorts[0], applied: null }, demo.projects, TODAY).steps;
  assert.equal(unknown[0].count, null);
  assert.equal(unknown[1].base, null);
});

test("Отзыв согласия убирает сведения из карточки и показателей", () => {
  const revoked = one([update("p", "2026-10-05", { monthlyRevenue: 100 }), buildRevocation("p", "2026-12-20T10:00:00.000Z")]);
  assert.equal(revoked.isRevoked, true);
  assert.equal(revoked.name, "p");
  assert.equal(revoked.updates.length, 0);
  const base = { ...demo, projects: [revoked], requests: [], tasks: [], care: {} };
  assert.equal(dashboard([revoked], year, base).find(({ key }) => key === "revenue").value, null);
  assert.deepEqual(attention([revoked], base, TODAY).map(({ kind }) => kind), ["revoked"]);
  assert.equal(partnerCard(revoked, TODAY), null);
  assert.deepEqual(matchPartner({ industry: "", technology: "p", task: "p", stages: [] }, [revoked], TODAY), { rows: [], hidden: 0 });
});

test("Партнёру: только с согласием, без контактов, выручка по отдельному разрешению", () => {
  for (const request of demoSeed.partners) for (const { project, met, ask } of matchPartner(request, demo.projects, TODAY).rows) {
    assert.equal(stateAt(project, TODAY).consent.partners, true);
    assert.ok(met.length);
    assert.ok(![...met, ...ask].some(text => /undefined|null|%/u.test(text)));
  }
  const fields = { contacts: "a@example.com", monthlyRevenue: 100, stage: "pilot" };
  const closed = partnerCard(one([update("p", "2026-12-01", fields)]), TODAY);
  assert.equal(closed.revenue, null);
  assert.ok(!JSON.stringify(closed).includes("example.com"));
  assert.equal(partnerCard(one([update("p", "2026-12-01", { ...fields, consent: { partnerMoney: true } })]), TODAY).revenue, 100);
  assert.equal(partnerCard(one([update("p", "2026-12-01", { ...fields, consent: { partners: false } })]), TODAY), null);
});

test("Хранилище: правки поверх исходных данных, базы не смешиваются, демо сбрасывается", () => {
  const disk = memory();
  const [fake, real] = [createStore("demo", disk), createStore("work", disk)];
  const before = JSON.stringify(demoSeed.projects);
  const project = fake.list("projects")[1];
  fake.put("care", { ...fake.list("care")[1], archived: true });
  fake.put("notes", { projectId: project.id, text: "Секретная заметка", at: TODAY, author: "x" });
  assert.equal(createStore("demo", disk).list("care")[1].archived, true);
  assert.equal(JSON.stringify(demoSeed.projects), before);
  const mine = update("real-1", "2026-12-20");
  assert.deepEqual(real.importUpdates([mine, mine]), { added: 1, repeated: 1, problems: [] });
  assert.equal(real.importUpdates(mine).repeated, 1);
  assert.equal(fake.importUpdates(mine).added, 0);
  assert.equal(real.importUpdates(update("demo-x", "2026-12-20")).added, 0);
  assert.equal(real.importUpdates([{ schemaVersion: 2 }, null, { ...mine, monthlyRevenue: -1 }]).problems.length, 3);
  fake.importUpdates(update("demo-sfera", "2026-12-24", { monthlyRevenue: 200000 }));
  assert.equal(baseOf(fake).projects.length, 91);
  assert.deepEqual(baseOf(real).projects.map(({ id }) => id), ["real-1"]);
  real.addRequest({ projectId: "real-1", projectName: "Р", category: "grant", text: "Помогите" });
  const asked = fake.addRequest({ projectId: "demo-sfera", projectName: "Сфера", category: "clients", text: "Ищем завод" });
  fake.put("answers", { id: asked.id, status: "work", reply: "Ищем", assigneeId: "demo-tr-1", expertId: "demo-ex-3", programId: "" });
  const view = fake.founderView("demo-sfera");
  assert.deepEqual([view.requests[0].status, view.requests[0].reply, view.requests[0].expert.name], ["work", "Ищем", "Денис Ковальский"]);
  assert.ok(!JSON.stringify(fake.founderView(project.id)).includes("Секретная"));
  assert.ok(!Object.keys(view.requests[0]).includes("assigneeId"));
  fake.resetDemo();
  assert.equal(fake.list("care")[1].archived, false);
  assert.equal(fake.requests().some(({ id }) => id === asked.id), false);
  assert.equal(JSON.parse(disk.data[UPDATES_KEY]).length, 1);
  assert.equal(JSON.parse(disk.data[REQUESTS_KEY]).length, 1);
  assert.throws(() => real.resetDemo());
  assert.throws(() => createStore("work", memory({ "osp:office:work:v1": '{"version":9,"items":{}}' })).list("notes"));
});

test("Каталог: исходный список цел, дубли, даты и ссылки проверяются", () => {
  const size = opportunities.length;
  const merged = mergeCatalog(opportunities, [{ ...opportunities[0], title: "Новое имя" }, { id: "x", title: "Своя", isArchived: true }]);
  assert.equal(merged.length, size + 1);
  assert.equal(merged[0].title, "Новое имя");
  assert.notEqual(opportunities[0].title, "Новое имя");
  const good = { title: "Совсем новая программа", url: "https://example.org/a", openFrom: "2027-01-01", deadline: "2027-02-01" };
  assert.deepEqual(checkProgram(good, opportunities), []);
  assert.equal(checkProgram({ ...good, deadline: "2027-02-30" }, []).length, 1);
  assert.equal(checkProgram({ ...good, deadline: "2026-12-01" }, []).length, 1);
  assert.equal(checkProgram({ ...good, url: "javascript:alert(1)" }, []).length, 1);
  assert.equal(checkProgram({ ...good, title: opportunities[0].title.toUpperCase() }, opportunities).length, 1);
  for (const item of opportunities) assert.deepEqual(checkProgram(item, opportunities), [], item.title);
});

test("Подбор эксперта и напоминание", () => {
  const [first] = matchExperts({ category: "legal" }, null, demo.experts, () => 0, TODAY);
  assert.ok(first.expert.skills.includes("Интеллектуальная собственность"));
  const text = reminderText({ name: "Контур" }, { program: "Физтех.Идея+", finishedAt: "2026-11-25" }, TODAY);
  assert.match(text, /Прошло 30 дней после завершения программы «Физтех.Идея\+»/u);
  const events = projectHistory(demo.projects[1], demo.cohorts[0], { stageMarks: [{ at: TODAY, stage: "growth", reason: "звонок" }] }, TODAY);
  assert.equal(events[0].by, "staff");
  assert.equal(stateAt(demo.projects[1], TODAY).stage, "sales");
});

const text = bytes => new TextDecoder().decode(bytes);
test("Отчёты: те же числа во всех форматах, настоящий XLSX, формулы обезврежены", () => {
  for (const kind of ["all", "program", "cohort", "graduates", "pilots", "funding"]) {
    const report = buildReport(kind, {}, year, demo, { today: TODAY, isDemo: true });
    assert.ok(report.projects.length && report.indicators.length && report.tables.length, kind);
    assert.match(report.source, /вымышлен/u);
    const file = text(reportXlsx(report));
    assert.ok(file.startsWith("PK") && file.includes("xl/workbook.xml") && file.includes("xl/charts/chart1.xml"), kind);
    assert.ok(!file.includes("Sheet1!") && !file.includes("externalData"));
    const csv = reportCsv(report);
    assert.ok(csv.startsWith("\ufeff") && csv.includes("Полнота данных"));
    assert.ok(!/undefined|NaN|\[object/u.test(csv + file), kind);
  }
  for (const evil of ["=1+1", "+1", "-1", "@a", "\t=1", " =1"]) assert.ok(csvCell(evil).replace(/^"/u, "").startsWith("'"), evil);
  assert.equal(csvCell(-5), "-5");
  assert.equal(csvCell('a;"b"'), '"a;""b"""');
  const sheet = text(buildXlsx([{ name: "A", widths: [10], rows: [{ cells: ["=HYPERLINK(1)", 5, null] }] }]));
  assert.ok(sheet.includes('t="inlineStr"') && !sheet.includes("<f>"));
  assert.match(projectsCsv([{ name: "=x", monthlyRevenue: null }], [{ key: "name", label: "Название" }, { key: "monthlyRevenue", label: "Выручка" }]), /'=x;\r\n/u);
});
