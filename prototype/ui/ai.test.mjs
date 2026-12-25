import test from "node:test";
import assert from "node:assert/strict";
import { isValidProxyUrl, normalizeAiResult } from "./ai.mjs";

test("Проверка адреса ИИ-прокси пропускает только HTTPS и локальный тест", () => {
  assert.equal(isValidProxyUrl("https://vigodnoli.ru/api/extract"), true);
  assert.equal(isValidProxyUrl("http://127.0.0.1:8787/extract"), true);
  assert.equal(isValidProxyUrl("http://example.com/extract"), false);
  assert.equal(isValidProxyUrl("javascript:alert(1)"), false);
  assert.equal(isValidProxyUrl(""), false);
});

test("Ответ ИИ-прокси очищается, пустые поля отбрасываются, а номера страниц ограничены файлом", () => {
  const docs = [
    { name: "old.pdf", date: "2026-09-01", pages: ["Стр 1", "Стр 2"] },
    { name: "new.pptx", date: "2026-11-24", pages: ["Стр 1", "Стр 2", "Стр 3"] }
  ];
  const normalized = normalizeAiResult({
    fields: {
      name: { value: "Выгодно ли?", documentIndex: 1, page: 1 },
      stage: { value: "2 пилота", documentIndex: 99, page: 500 },
      team: { value: "   ", documentIndex: 0, page: 1 }
    },
    questions: ["Вопрос 1", "", "Вопрос 2", "Вопрос 3", "Лишний 4"],
    tips: ["Правка 1", "Правка 2", "Лишняя 3"]
  }, docs);

  assert.equal(normalized.fields.name.value, "Выгодно ли?");
  assert.equal(normalized.fields.name.source.name, "new.pptx");
  assert.equal(normalized.fields.name.source.page, 1);
  assert.equal(normalized.fields.stage.source.documentIndex, 1);
  assert.equal(normalized.fields.stage.source.page, 1);
  assert.equal(normalized.fields.team, undefined);
  assert.deepEqual(normalized.questions, ["Вопрос 1", "Вопрос 2", "Вопрос 3"]);
  assert.deepEqual(normalized.tips, ["Правка 1", "Правка 2"]);
});
