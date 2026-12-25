import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { dayOf, todayMoscow, stampNow, DEMO_DAY } from "./dates.mjs";
import { addDays, daysBetween, stateAt, buildProjects, periodOf, revenueSeries } from "./office-model.mjs";
import { buildUpdate, emptyProfile } from "./profile.mjs";

test("Момент события показываем по Москве: полночь, месяц и год", () => {
  // Тот самый случай: 00:53 26 декабря в Москве.
  assert.equal(dayOf("2026-12-25T21:53:00.000Z"), "2026-12-26");
  assert.equal(dayOf("2026-12-25T20:59:59.999Z"), "2026-12-25");
  assert.equal(dayOf("2026-12-25T21:00:00.000Z"), "2026-12-26");
  assert.equal(dayOf("2026-11-30T21:00:00.000Z"), "2026-12-01");
  assert.equal(dayOf("2026-12-31T21:00:00.000Z"), "2027-01-01");
  assert.equal(dayOf("2028-02-28T21:30:00.000Z"), "2028-02-29");
  assert.equal(todayMoscow(new Date("2026-12-31T22:00:00Z")), "2027-01-01");
});

test("Дату, которую выбрал человек, не сдвигаем; мусор не превращается в дату", () => {
  for (const day of ["2026-12-31", "2027-01-01", "2028-02-29"]) assert.equal(dayOf(day), day);
  for (const value of [null, undefined, "", "мусор"]) assert.equal(dayOf(value), "");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2026-12-31T21:00:00.000Z", "2027-01-01"), 0);
});

test("Ночное обновление попадает в тот же день и месяц, что видит основатель", () => {
  const update = buildUpdate({ ...emptyProfile("p"), history: [{ date: "2027-01-01", stage: "sales", status: "active", monthlyRevenue: 5 }] }, { name: "П" }, { groups: ["about", "money"] }, "2026-12-31T21:10:00.000Z");
  const [project] = buildProjects([], [update]);
  assert.equal(stateAt(project, "2026-12-31"), null);
  assert.equal(stateAt(project, "2027-01-01").monthlyRevenue, 5);
  assert.equal(project.createdAt, "2027-01-01");
  assert.equal(revenueSeries([project], periodOf("3", "2027-01-01")).at(-1).value, 5);
});

test("Новая запись всегда позже прежней, демо остаётся в своём дне", () => {
  const now = new Date("2027-02-01T10:00:00.000Z");
  assert.equal(stampNow(false, "2026-01-01T00:00:00.000Z", now), now.toISOString());
  assert.equal(stampNow(false, "2027-02-01T10:00:00.000Z", now), "2027-02-01T10:00:00.001Z");
  const first = stampNow(true, "2026-12-20T09:00:00.000Z", now), second = stampNow(true, first, now);
  assert.ok(second > first);
  assert.deepEqual([dayOf(first), dayOf(second)], [DEMO_DAY, DEMO_DAY]);
  assert.equal(dayOf(stampNow(true, "2027-01-30T00:00:00.000Z", now)), DEMO_DAY);
});

test("В интерфейсе не режем время по UTC и не печатаем пустые узлы", () => {
  for (const folder of ["../ui/", "../office/"]) for (const file of fs.readdirSync(new URL(folder, import.meta.url)).filter(name => name.endsWith(".mjs") && !name.includes("test"))) {
    const code = fs.readFileSync(new URL(folder + file, import.meta.url), "utf8");
    assert.doesNotMatch(code, /toISOString\(\)\.slice\(0, 10\)|getFullYear/u, file);
    if (folder === "../office/") assert.doesNotMatch(code, /replaceChildren\([^;]*: null/u, file);
  }
});
