import test from "node:test";
import assert from "node:assert/strict";
import { reviewDocuments, buildDraft } from "./application.mjs";
import { form, documents } from "./example.mjs";

test("Один документ требует подтверждения, ноль сохраняется, выручка неизвестна", () => {
  const review = reviewDocuments(form, [documents[0]]);
  assert.deepEqual(review.map(field => field.state), ["confirm", "confirm", "confirm", "missing"]);
  assert.equal(review[1].options[0].sources[0].date, "2026-09-01");
  assert.equal(review[2].options[0].value, "0");
  assert.deepEqual(review[3].options, []);
  assert.ok(buildDraft(review).fields.every(field => field.value === ""));
});

test("Совпадение сохраняет оба источника, различие оставляет выбор автору", () => {
  const [name, stage] = reviewDocuments(form, documents);
  assert.equal(name.options.length, 1);
  assert.deepEqual(name.options[0].sources.map(source => source.documentIndex), [0, 1]);
  assert.equal(stage.state, "conflict");
  assert.deepEqual(stage.options.map(option => option.value), ["Прототип", "Пилот"]);
  assert.deepEqual(stage.options[1].sources, [{
    documentIndex: 1, name: "Презентация.pdf", date: "2026-12-10", page: 2, line: 1
  }]);
  assert.equal(buildDraft([stage], {}, { shareStatus: true }).officeUpdate, null);
});

test("Для копирования доступны выбор и ручная правка, согласие касается только стадии", () => {
  const review = reviewDocuments(form, documents);
  const answers = { name: review[0].options[0].value, stage: "Два пилота", customers: "0", extra: "скрыто" };
  const draft = buildDraft(review, answers);
  assert.equal(draft.text, "Название проекта: Тестовый стенд\nСтадия: Два пилота\nПлатящие клиенты: 0\nВыручка за месяц:");
  assert.equal(draft.officeUpdate, null);
  const shared = buildDraft(review, answers, { shareStatus: true });
  assert.equal(shared.text, draft.text);
  assert.deepEqual(shared.officeUpdate, { stage: "Два пилота" });
  for (const shareStatus of [false, "true", 1]) {
    assert.equal(buildDraft(review, answers, { shareStatus }).officeUpdate, null);
  }
  assert.equal(buildDraft(review, { stage: "   " }, { shareStatus: true }).officeUpdate, null);
});

test("Разметка сохраняет двоеточия внутри значений и позиции повторов", () => {
  const [link] = reviewDocuments([{ key: "url", label: "Сайт" }], [{
    name: "Пример", pages: [" САЙТ ： https://site.test/A\r\nСайт: https://site.test/A\r\nСайт: https://site.test/a"]
  }]);
  assert.equal(link.options[0].value, "https://site.test/A");
  assert.deepEqual(link.options[0].sources.map(source => source.line), [1, 2]);
  assert.equal(link.options[1].sources[0].date, null);
  assert.equal(link.state, "conflict");
});

test("Без текста или разметки остаётся доступен ручной ввод", () => {
  const review = reviewDocuments(form, [{ name: "Слайд", pages: ["", "Мы провели пять пилотов"] }]);
  assert.ok(review.every(field => field.state === "missing"));
  assert.equal(buildDraft(review, { stage: "Пилот" }).fields[1].value, "Пилот");
});

test("Проверка количества документов, формата страниц и неоднозначных полей", () => {
  assert.throws(() => reviewDocuments(form, []), RangeError);
  assert.throws(() => reviewDocuments(form, [...documents, documents[0]]), RangeError);
  assert.throws(() => reviewDocuments(form, [{ name: "x", pages: [null] }]), TypeError);
  assert.throws(() => reviewDocuments([...form, { key: "id", label: "проект" }], documents), TypeError);
});
