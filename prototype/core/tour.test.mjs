// Показ и проверка на участниках: порядок шагов, согласие, счёт и обезличенная выгрузка.
import { test } from "node:test";
import assert from "node:assert/strict";
import { scenarios, readTour, pageOf } from "./demo-tour.mjs";
import { startSession, passStage, gotResult, askedHelp, endSession, comparePairs, isDone, pendingPair, nextParticipant, pairsCsv, median, readResearch, researchCsv } from "./research.mjs";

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
  assert.deepEqual(first.stages.map(({ at }) => at), [1000, 5000]);
  assert.deepEqual([first.resultAt, first.missed, first.fixes, first.errors, second.fixes, first.help.length], [60000, null, 2, null, null, 1]);
  assert.deepEqual([median([]), median([3, 1, 2]), median([1, null, 4])], [null, 2, 2.5]);
});

test("Выгрузка обезличена и не запускает формулы", () => {
  const csv = researchCsv([endSession(begin({ task: "=1+1;\"" }), { end: "finished", email: "a@b.ru", name: "Имя" }, 5000)]);
  assert.ok(csv.startsWith("\ufeffУчастник;"));
  assert.match(csv, /"'=1\+1;"""/u);
  assert.doesNotMatch(csv, /a@b|Имя|1970|undefined|null|NaN/u);
  assert.equal(csv.trim().split("\r\n").length, 2);
});

// Одна строка: участник, задание, способ, начало в секундах, секунд до результата (null: не получил).
const tried = (participant, task, way, start, seconds, patch = {}) => { const at = start * 1000; const session = startSession({ participant, way, task, hasConsent: true }, at);
  return endSession(seconds === null ? session : gotResult(session, at + seconds * 1000), { end: seconds === null ? "stopped" : "finished", ...patch }, at + (seconds ?? 50) * 1000 + 5000); };
test("Пары: разные участники и разные задания между собой не сравниваются", () => {
  const strangers = comparePairs([tried(1, "Презентация", "usual", 0, 600), tried(2, "Презентация", "ours", 1000, 60), tried(3, "Заявка", "usual", 2000, 900), tried(3, "Презентация", "ours", 4000, 90)]);
  assert.deepEqual([strangers.full, strangers.open, strangers.saved, strangers.percent, strangers.help.ours, strangers.finished.ours], [0, 4, null, null, null, null]);
  // Прежний расчёт сравнил бы медианы 750 и 75 с и показал бы экономию там, где её никто не измерял.
  assert.ok(strangers.pairs.every(({ state, saved }) => state === "second" && saved === null));
});
test("Пары: экономия каждого, медиана личных экономий, незавершённые отдельно", () => {
  const result = comparePairs([
    tried(1, "Презентация", "usual", 0, 600, { errors: 2, fixes: 4 }), tried(1, " презентация. ", "ours", 1000, 300, { errors: 0 }),
    tried(2, "Заявка", "ours", 2000, 200, { errors: 1 }), tried(2, "Заявка", "usual", 3000, 400, { errors: 3 }),
    tried(3, "Презентация", "usual", 4000, 100), tried(3, "Презентация", "ours", 5000, 150),
    tried(4, "Презентация", "usual", 6000, 500), tried(4, "Презентация", "ours", 7000, null),
    tried(5, "Презентация", "usual", 8000, 500)
  ]);
  assert.deepEqual(result.pairs.map(({ state, saved }) => [state, saved]), [["full", 300], ["full", 200], ["full", -50], ["unfinished", null], ["second", null]]);
  assert.deepEqual(result.pairs.slice(0, 3).map(({ percent }) => percent), [50, 50, -50]);
  assert.deepEqual([result.full, result.people, result.open, result.both, result.saved, result.percent, result.firstUsual], [3, 3, 2, 4, 200, 50, 2]);
  assert.deepEqual(result.finished, { usual: 4, ours: 3 });
  // Исправления известны только для одного способа: сравнения нет, и это не ноль.
  assert.deepEqual(result.counted.filter(({ key }) => ["errors", "fixes"].includes(key)), [{ key: "errors", known: 2, usual: 2.5, ours: 0.5 }, { key: "fixes", known: 0, usual: null, ours: null }]);
});
test("Пары: много заданий у одного не перевешивают остальных, повтор и демо не входят", () => {
  const many = ["А", "Б", "В"].flatMap((task, index) => [tried(1, task, "usual", index * 1000, 100), tried(1, task, "ours", index * 1000 + 500, 90)]);
  const list = [...many, tried(2, "А", "usual", 5000, 100), tried(2, "А", "ours", 6000, 50), tried(2, "А", "ours", 7000, 1), tried(3, "А", "usual", 8000, 100), tried(3, "А", "ours", 9000, 1, { isDemo: true })];
  const result = comparePairs(list);
  assert.deepEqual([result.full, result.people, result.saved, result.repeats, result.demo, result.open], [4, 2, 30, 1, 1, 1]);
  assert.equal(comparePairs([tried(1, "А", "usual", 0, 60, { end: "finished" }), { ...tried(1, "А", "ours", 100, 20), resultAt: null }]).pairs[0].state, "noTime");
  assert.equal(comparePairs([]).saved, null);
});
test("После первого способа предлагаем второй, очерёдность чередуется", () => {
  const one = [tried(1, "Заявка", "usual", 0, 60)];
  assert.deepEqual(pendingPair(one), { participant: 1, task: "Заявка", way: "ours" });
  assert.deepEqual([nextParticipant([]).way, nextParticipant(one).way, nextParticipant(one).participant, nextParticipant(one).task], ["usual", "ours", 2, "Заявка"]);
  const pair = [...one, tried(1, "Заявка", "ours", 100, 60)];
  assert.equal(pendingPair(pair), null);
  assert.ok(isDone(pair, { participant: 1, task: "заявка", way: "ours" }) && !isDone(pair, { participant: 1, task: "Другое", way: "ours" }));
  assert.equal(nextParticipant([...pair, tried(2, "Заявка", "ours", 200, 60)]).way, "usual");
});
test("CSV пар: строка на пару, пропуск пустой, числа читаются как числа", () => {
  const rows = pairsCsv([tried(1, "=СУММ(1)", "usual", 0, 90), tried(1, "=СУММ(1)", "ours", 100, 120, { errors: 0 }), tried(2, "Заявка", "ours", 300, 40)]).slice(1).trim().split("\r\n").map(row => row.split(";"));
  assert.ok(rows.every(row => row.length === rows[0].length));
  assert.deepEqual(rows[1].slice(0, 12), ["1", "'=СУММ(1)", "Полная", "Обычный способ", "90", "120", "-30", "-33,3", "Да", "Да", "", "0"]);
  assert.deepEqual(rows[2].slice(2, 10), ["Второй способ не пройден", "Наш сервис", "", "40", "", "", "", "Да"]);
});
test("Старые записи без новых полей читаются как пропуск", () => {
  const { errors, resultAt, ...old } = tried(1, "А", "usual", 0, 60);
  const [read] = readResearch(JSON.stringify({ sessions: [old] })).sessions;
  assert.deepEqual([read.errors, read.resultAt], [null, null]);
});
