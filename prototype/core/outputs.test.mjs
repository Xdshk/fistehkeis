import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { reviewDocuments } from "./application.mjs";
import { forms } from "./forms.mjs";
import { buildSheet, sheetIntro, sheetText, buildMessage, buildApplication, buildOfficeRow, suggestPlace } from "./outputs.mjs";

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
  assert.deepEqual(review.results, ["2 пилота"]);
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
  assert.ok(buildMessage(facts, "community", "25 декабря 2026").startsWith("Всем привет! Делаю проект СменаПлан."));
  assert.ok(buildMessage(facts, "teammate", "25 декабря 2026").startsWith("Всем привет! Ищу людей в команду проекта СменаПлан."));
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
  const root = new URL("../", import.meta.url);
  const text = ["ui/", "core/", "office/", "core/pitch-templates/", "demo/", "research/"].flatMap(dir => readdirSync(new URL(dir, root)).filter(name => /\.(mjs|html)$/u.test(name) && !name.endsWith(".test.mjs")).map(name => readFileSync(new URL(dir + name, root), "utf8"))).join("\n");
  // Импорт без версии взял бы второй экземпляр модуля или старый файл из кеша.
  assert.deepEqual([...text.matchAll(/from "(\.[^"]+\.mjs)"/gu)].map(match => match[1]), []);
  const versions = [...text.matchAll(/(?:\?v=|VERSION = ")([\w-]+)/gu)].map(match => match[1]);
  assert.ok(versions.length >= 6);
  assert.equal(new Set(versions).size, 1);
});

test("Число сохраняет подпись, без которой теряет смысл", () => {
  const review = reviewDocuments(fields, [{ name: "x", pages: ["Стадия: Пилот\n• Выручка за месяц — 80 тыс. ₽"] }]);
  const shown = key => review.find(field => field.key === key).options.map(option => option.labelled ?? option.value);
  assert.deepEqual([shown("stage"), shown("results")], [["Пилот"], ["Выручка за месяц: 80 тыс. ₽"]]);
});

test("Реальные слайды презентации: титул «ПРОЕКТ», «Первые результаты», «Анализ рынка» и запрос", () => {
  const pages = [
    "ПРОЕКТ\nСменаПлан\nПомогаем кофейням планировать смены",
    "АНАЛИЗ РЫНКА\nСети кофеен от 5 точек",
    "ПЕРВЫЕ РЕЗУЛЬТАТЫ\n5\nпилотных точек\n2\nоплаты",
    "КОМАНДА ПРОЕКТА\nАнна — продукт\nКОГО ИЩУ В КОМАНДУ\nМаркетолог для привлечения",
    "ИЩУ СЕТИ ДЛЯ ПИЛОТА\nИщем 3 сети кофеен для проверки расписаний"
  ];
  const review = found(pages);
  assert.deepEqual(review.name, ["СменаПлан"]);
  assert.deepEqual(review.market, ["Сети кофеен от 5 точек"]);
  assert.deepEqual(review.results, ["5 пилотных точек\n2 оплаты"]);
  assert.deepEqual(review.team, ["Анна — продукт"]);
  assert.ok(review.ask.includes("Маркетолог для привлечения"));
  assert.ok(review.ask.includes("Ищем 3 сети кофеен для проверки расписаний"));
});

test("Сторителлинг-презентация без подписи «Проект» берёт название с титульного слайда и запрос с суммой", () => {
  const pages = [
    "СменаПлан\nКак сократить простои в кофейне",
    "Как это устроено\nТри шага планирования",
    "Что уже проверено?\n5 тестовых аккаунтов и 2 пилота",
    "От 150 000 ₽ на следующий этап\nЛимиты на данные и 10 пилотов"
  ];
  const review = found(pages);
  assert.deepEqual(review.name, ["СменаПлан"]);
  assert.deepEqual(review.results, ["5 тестовых аккаунтов и 2 пилота"]);
  assert.deepEqual(review.ask, ["От 150 000 ₽ на следующий этап\nЛимиты на данные и 10 пилотов"]);
});

test("Описание под названием берётся дословно, длинный текст не обрывается", () => {
  assert.deepEqual(sheetIntro(facts), { intro: facts.problem, complete: true });
  assert.deepEqual(sheetIntro({}), { intro: "", complete: true });
  const tail = "Подробности. ".repeat(20).trim();
  assert.deepEqual(sheetIntro({ problem: "Считаем прибыль 1.5 раза быстрее. " + tail }), { intro: "Считаем прибыль 1.5 раза быстрее.", complete: false });
  assert.deepEqual(sheetIntro({ problem: "слово ".repeat(50).trim() }), { intro: "", complete: false });
});

test("Анкеты программ берут решение, рынок и клиентов, а не только один ответ", () => {
  const facts = { problem: "Долго", solution: "Быстро", audience: "Заводы", market: "Большой", competitors: "Ручной труд", business: "Подписка" };
  const field = (id, key) => buildApplication(forms.find(form => form.id === id), facts).fields.find(item => item.key === key);
  assert.equal(field("sprint-2", "summary").value, "Проблема: Долго\nРешение: Быстро");
  assert.equal(field("sprint-2", "summary").maxChars, 500);
  assert.equal(field("skolkovo-resident", "commercialization").value, "Клиенты: Заводы\nРынок: Большой\nКонкуренты: Ручной труд\nБизнес-модель: Подписка");
  assert.equal(field("sber-student", "team").value, "");
});
