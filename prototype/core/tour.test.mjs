// Показ и проверка на участниках: порядок шагов, согласие, счёт и обезличенная выгрузка.
import { test } from "node:test";
import assert from "node:assert/strict";
import { scenarios, readTour, pageOf } from "./demo-tour.mjs";
import { startSession, passStage, gotResult, askedHelp, endSession, compareWays, median, readResearch, researchCsv } from "./research.mjs";

test("Показ: сценарии целые, испорченная запись не ломает страницу", () => {
  for (const { steps } of Object.values(scenarios)) { assert.equal(new Set(steps.map(({ id }) => id)).size, steps.length); assert.ok(steps.every(({ side, title, text }) => pageOf[side] && title && text)); }
  assert.deepEqual(scenarios.full.steps.map(({ side }) => side).join().replace(/(founder,?)+/u, "F").replace(/(office,?)+/u, "O"), "FO");
  assert.equal(readTour(JSON.stringify({ scenario: "full", index: 8 })).step.side, "office");
  for (const bad of [null, "", "{", "{}", '{"scenario":"full","index":99}', '{"scenario":"toString","index":0}', '{"scenario":"full","index":"0"}']) assert.equal(readTour(bad), null);
});

const begin = (patch = {}) => startSession({ participant: 1, way: "ours", task: "Задача", hasConsent: true, ...patch }, 0);
test("Без согласия участника записи нет", () => {
  assert.equal(begin({ hasConsent: false }), null);
  assert.equal(begin({ hasConsent: "yes" }), null);
  assert.equal(begin({ participant: 0 }), null);
  assert.equal(readResearch(JSON.stringify({ active: { ...begin(), hasConsent: false }, sessions: [] })).active, null);
  assert.deepEqual(readResearch("не журнал"), { active: null, sessions: [] });
});

test("Время и счётчики: пропуск не ноль, результат отмечается один раз", () => {
  let session = passStage(passStage(passStage(begin(), "documents", 1000), "review", 5000), "review", 9000);
  session = askedHelp(gotResult(gotResult(session, 60000), 90000), "review", 7000);
  const first = endSession(session, { end: "finished", fixes: 2, mismatches: 4, missed: null, reuse: "yes", share: "no", reason: "privacy" }, 120000);
  const second = endSession(begin({ participant: 2 }), { end: "stopped", fixes: -1 }, 30000);
  const [usual, ours] = compareWays([first, second]);
  assert.deepEqual(first.stages.map(({ at }) => at), [1000, 5000]);
  assert.deepEqual([ours.count, ours.finished, ours.result, ours.total, ours.fixes, ours.missed, ours.help, ours.reuse, ours.answered], [2, 1, 60, 75, 2, null, 1, 1, 1]);
  assert.deepEqual([usual.count, usual.result, usual.help], [0, null, null]);
  assert.deepEqual([median([]), median([3, 1, 2]), median([1, null, 4])], [null, 2, 2.5]);
});

test("Выгрузка обезличена и не запускает формулы", () => {
  const csv = researchCsv([endSession(begin({ task: "=1+1;\"" }), { end: "finished", email: "a@b.ru", name: "Имя" }, 5000)]);
  assert.ok(csv.startsWith("\ufeffУчастник;"));
  assert.match(csv, /"'=1\+1;"""/u);
  assert.doesNotMatch(csv, /a@b|Имя|1970|undefined|null|NaN/u);
  assert.equal(csv.trim().split("\r\n").length, 2);
});
