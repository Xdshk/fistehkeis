import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewDocuments } from "./application.mjs";
import { forms } from "./forms.mjs";
import { buildSheet, sheetText, buildMessage, buildApplication, buildOfficeRow, suggestPlace } from "./outputs.mjs";

const fields = forms[0].fields;
const facts = {
  name: "СменаПлан", problem: "Расписание ведут вручную\nСобираем смены за 5 минут", audience: "Сети кофеен",
  stage: "2 пилота\n40 тыс. ₽ в месяц", team: "Анна, продукт\nБорис, разработка", ask: "Ищем 5 сетей"
};
const found = pages => Object.fromEntries(reviewDocuments(fields, [{ name: "x.pdf", pages }])
  .map(field => [field.key, field.options.map(option => option.value)]));

test("Роль на слайде команды не становится названием, живые заголовки находятся", () => {
  const review = found(["Кому мы помогаем\nСети кофеен", "Нам уже платят\n2\nпилота", "Кто делает продукт\nАнна\nпродукт\nБорис\nразработка", "Проект\nРасписание смен"]);
  assert.deepEqual(review.name, []);
  assert.deepEqual(review.audience, ["Сети кофеен"]);
  assert.deepEqual(review.stage, ["2 пилота"]);
  assert.deepEqual(review.team, ["Анна продукт\nБорис разработка"]);
  assert.deepEqual(found(["Проект: СменаПлан"]).name, ["СменаПлан"]);
});

test("Лист не показывает пустые поля и читается обратно без потерь", () => {
  assert.deepEqual(buildSheet({ name: "А", stage: " " }), { name: "А", sections: [] });
  const again = found([sheetText(facts, "25 декабря 2026")]);
  for (const [key, value] of Object.entries(facts)) assert.deepEqual(again[key], [value]);
});

test("Сообщение содержит только факты автора, пустые пропускает", () => {
  const client = buildMessage(facts, "client", "25 декабря 2026");
  assert.ok(client.startsWith("Здравствуйте! Пишу о проекте СменаПлан."));
  assert.ok(!client.includes("Борис"));
  assert.ok(buildMessage(facts, "investor", "25 декабря 2026").includes("Команда:\nАнна, продукт"));
  assert.ok(!buildMessage({ name: "А" }, "client", "сегодня").includes("Что уже есть"));
  assert.equal(buildMessage({}, "client", "сегодня"), "");
  assert.throws(() => buildMessage(facts, "press", "сегодня"), RangeError);
});

test("Заявка берёт те же факты, неизвестное поле остаётся пустым", () => {
  const byKey = id => Object.fromEntries(buildApplication(forms.find(form => form.id === id), facts).fields.map(field => [field.key, field.value]));
  assert.equal(byKey("phystech-idea").goal, facts.ask);
  assert.equal(byKey("student-startup").annotation, facts.problem);
  assert.equal(byKey("student-startup").commercialization, "");
});

test("Строка для Офиса содержит только четыре ячейки и не становится формулой", () => {
  assert.equal(buildOfficeRow({ name: "А" }, "25.12.2026"), null);
  const row = buildOfficeRow(facts, "25.12.2026");
  assert.equal(row.text, "СменаПлан\t2 пилота; 40 тыс. ₽ в месяц\tИщем 5 сетей\t25.12.2026");
  assert.ok(buildOfficeRow({ stage: "=1+1" }, "").text.includes("'=1+1"));
});

test("Подсказка страницы выбирает место, свежий документ важнее при равенстве", () => {
  const documents = [{ pages: ["Титул", "Ищем пилот"] }, { pages: ["Титул", "Разное", "Ищем сети"] }];
  assert.deepEqual(suggestPlace(documents, "ask"), { documentIndex: 1, page: 3, line: null });
  assert.deepEqual(suggestPlace(documents, "name"), { documentIndex: 1, page: 1, line: null });
});

test("Версия в адресах файлов одна, иначе браузер смешает старый и новый код", () => {
  const text = ["index.html", "app.mjs"].map(name => readFileSync(new URL("../ui/" + name, import.meta.url), "utf8")).join("\n");
  const versions = [...text.matchAll(/\?v=([\w-]+)/gu)].map(match => match[1]);
  assert.ok(versions.length >= 6);
  assert.equal(new Set(versions).size, 1);
});

test("Число сохраняет подпись, без которой теряет смысл", () => {
  const stage = reviewDocuments(fields, [{ name: "x", pages: ["Стадия: Пилот\n• Выручка за месяц — 80 тыс. ₽"] }]).find(field => field.key === "stage");
  assert.deepEqual(stage.options.map(option => option.labelled ?? option.value),
    ["Пилот", "Выручка за месяц: 80 тыс. ₽", "Пилот\nВыручка за месяц: 80 тыс. ₽"]);
});
