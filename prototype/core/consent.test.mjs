// Отзыв и повторное согласие: старые закрытые сведения не возвращаются ни на один экран и ни в один файл.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildUpdate, buildRevocation, emptyProfile, UPDATES_KEY } from "./profile.mjs";
import { buildProjects, lastKnown, dashboard, periodOf, revenueSeries, transitionSeries, projectHistory, partnerCard, matchPartner, matches, stateAt } from "./office-model.mjs";
import { createStore } from "./office-store.mjs";
import { buildReport, reportCsv, reportXlsx, projectRow, projectsCsv, projectsXlsx, projectColumns } from "./office-report.mjs";

const TODAY = "2026-12-26";
const year = periodOf("12", TODAY);
const record = { date: TODAY, at: "", stage: "pilot", status: "active", teamSize: 3, monthlyRevenue: 86000, activeUsers: null, payingCustomers: 4, pilots: 2, investments: 500000, grants: 300000 };
const profile = { ...emptyProfile("sensor"), history: [record] };
const full = ["about", "growth", "money", "contacts", "details"];
const send = (at, groups, extra = {}, own = profile) => buildUpdate(own, { name: groups.includes("about") ? "Тест Сенсор" : "", description: "Датчик влажности зерна", details: { solution: "Щуп с радиомодулем" }, contacts: "sensor@example.org" }, { groups, ...extra }, at);
const project = updates => buildProjects([], updates).find(({ id }) => id === "sensor");
const baseOf = own => ({ projects: [own], cohorts: [], care: {}, requests: [], tasks: [], experts: [] });
const outputs = own => {
  const base = baseOf(own);
  const reports = ["all", "graduates", "pilots", "funding"].map(kind => buildReport(kind, {}, year, base, { today: TODAY, isDemo: false }));
  const row = projectRow(own, base, TODAY);
  const files = [...reports.flatMap(report => [reportCsv(report), new TextDecoder().decode(reportXlsx(report))]), projectsCsv([row], projectColumns), new TextDecoder().decode(projectsXlsx([row], projectColumns))];
  return JSON.stringify([dashboard([own], year, base), revenueSeries([own], year), projectHistory(own, null, {}, TODAY), partnerCard(own, TODAY), row, reports, files]);
};
const closedMoney = /86[\s\u00a0]?000|500[\s\u00a0]?000|300[\s\u00a0]?000/u;

test("«Тест Сенсор»: после отзыва и нового согласия без денег старая выручка и пилоты не возвращаются", () => {
  const first = send("2026-12-26T08:00:00.000Z", full);
  assert.match(outputs(project([first])), closedMoney);
  const off = buildRevocation("sensor", "2026-12-26T09:00:00.000Z");
  const revoked = project([first, off]);
  assert.equal(revoked.isRevoked, true);
  assert.doesNotMatch(outputs(revoked), closedMoney);
  assert.doesNotMatch(outputs(revoked), /зерна|радиомодул|example\.org/u);
  const again = project([first, off, send("2026-12-26T10:00:00.000Z", ["about"])]);
  assert.equal(again.isRevoked, false);
  for (const key of ["monthlyRevenue", "pilots", "payingCustomers", "investments", "grants"]) assert.equal(lastKnown(again, key, TODAY), null, key);
  assert.doesNotMatch(outputs(again), closedMoney);
  assert.equal(matches(again, { q: "радиомодулем" }, baseOf(again), TODAY), false);
});

test("Снятая группа исчезает без полного отзыва, а возвращённая начинается с чистого листа", () => {
  const first = send("2026-12-20T08:00:00.000Z", full);
  const noMoney = send("2026-12-22T08:00:00.000Z", ["about", "growth"]);
  const closed = project([first, noMoney]);
  assert.equal(lastKnown(closed, "monthlyRevenue", TODAY), null);
  assert.equal(lastKnown(closed, "pilots", TODAY).value, 2);
  assert.doesNotMatch(outputs(closed), closedMoney);
  assert.doesNotMatch(outputs(closed), /радиомодул|example\.org/u);
  // И за прошлую дату тоже: отчёт за прошлый период не обходит нынешний запрет.
  assert.equal(lastKnown(closed, "monthlyRevenue", "2026-12-21"), null);
  const later = send("2026-12-24T08:00:00.000Z", full, {}, { ...profile, history: [{ ...record, monthlyRevenue: 90000, investments: 0, grants: 0 }] });
  const open = project([first, noMoney, later]);
  assert.equal(lastKnown(open, "monthlyRevenue", TODAY).value, 90000);
  assert.equal(lastKnown(open, "monthlyRevenue", "2026-12-21"), null);
  assert.doesNotMatch(outputs(open), closedMoney);
});

test("Партнёры: разрешение на показ и на выручку проверяются отдельно и не действуют задним числом", () => {
  const open = { partners: true, partnerMoney: true };
  const first = send("2026-12-20T08:00:00.000Z", full, open);
  assert.equal(partnerCard(project([first]), TODAY).revenue, 86000);
  const hidden = send("2026-12-21T08:00:00.000Z", full, { partners: true });
  assert.equal(partnerCard(project([first, hidden]), TODAY).revenue, null);
  const off = send("2026-12-22T08:00:00.000Z", full);
  assert.equal(partnerCard(project([first, off]), TODAY), null);
  assert.deepEqual(matchPartner({ industry: "", technology: "датчик влажности", task: "", stages: [] }, [project([first, off])], TODAY).rows, []);
  const unknown = { ...profile, history: [{ ...record, monthlyRevenue: null, pilots: null, stage: "mvp" }] };
  const back = project([first, off, send("2026-12-23T08:00:00.000Z", full, open, unknown)]);
  const card = partnerCard(back, TODAY);
  assert.equal(card.revenue, null);
  assert.equal(card.pilots, "Нет данных");
  assert.doesNotMatch(JSON.stringify(card), /example\.org/u);
  // Для Офиса, которому доступ не закрывали, прежняя цифра остаётся.
  assert.equal(lastKnown(back, "monthlyRevenue", TODAY).value, 86000);
});

test("Партнёр не видит поля группы, которую основатель не передал", () => {
  const card = partnerCard(project([send("2026-12-20T08:00:00.000Z", ["about"], { partners: true, partnerMoney: true })]), TODAY);
  assert.deepEqual([card.revenue, card.solution, card.pilots], [null, "", "Был пилот"]);
  const bare = partnerCard(project([send("2026-12-20T08:00:00.000Z", ["money"], { partners: true })]), TODAY);
  assert.deepEqual([bare.revenue, bare.description, bare.pilots], [null, "", "Нет данных"]);
});

test("Отзыв в ту же миллисекунду и старый файл после отзыва доступ не открывают", () => {
  const at = "2026-12-26T09:00:00.000Z";
  assert.equal(project([send(at, full), buildRevocation("sensor", at)]).isRevoked, true);
  assert.equal(project([buildRevocation("sensor", at), send(at, full)]).isRevoked, true);
  assert.equal(project([buildRevocation("sensor", at), send("2026-12-25T09:00:00.000Z", full)]).isRevoked, true);
});

test("Журнал основателя при отзыве не переписывается, рабочая база читает его одинаково после перезагрузки", () => {
  const disk = {};
  const adapter = { read: key => disk[key] ?? null, write: (key, text) => { disk[key] = text; } };
  const log = [send("2026-12-26T08:00:00.000Z", full), buildRevocation("sensor", "2026-12-26T09:00:00.000Z"), send("2026-12-26T10:00:00.000Z", ["about"])];
  disk[UPDATES_KEY] = JSON.stringify(log);
  for (let i = 0; i < 2; i += 1) {
    const store = createStore("work", adapter);
    const [own] = buildProjects(store.list("projects"), store.updates());
    assert.equal(lastKnown(own, "monthlyRevenue", TODAY), null);
    assert.equal(stateAt(own, TODAY).description, "Датчик влажности зерна");
  }
  assert.equal(JSON.parse(disk[UPDATES_KEY])[0].monthlyRevenue, 86000);
});
