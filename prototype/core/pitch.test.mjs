import test from "node:test";
import assert from "node:assert/strict";
import { reviewDocuments } from "./application.mjs";
import { forms, demoDocuments } from "./forms.mjs";
import { pitchSlides, draftPitch, fitText, buildPitch } from "./pitch.mjs";
import { readDocument } from "../ui/extract.mjs";
import { economySummary, whyNotOwn } from "../ui/economy-form.mjs";

const facts = {
  name: "СменаПлан", problem: "Расписание ведут вручную\nСобираем смены за 5 минут", audience: "Сети кофеен",
  stage: "2 пилота", team: "Анна, продукт", ask: "Ищем 5 сетей"
};
const images = { cover: new Uint8Array([1]), slide: new Uint8Array([2]) };
const textsOf = draft => Object.fromEntries(Object.entries(draft).map(([key, { text }]) => [key, text]));

test("Слайды заполняются только подтверждёнными фактами, остальное остаётся пустым", () => {
  const draft = draftPitch(facts);
  assert.equal(draft.problem.text, "Для кого: Сети кофеен\nРасписание ведут вручную\nСобираем смены за 5 минут");
  assert.equal(draft.team.text, facts.team);
  for (const key of ["solution", "product", "technology", "market", "business", "competitors", "finance", "contacts"]) assert.equal(draft[key].text, "", key);
  assert.ok(draft.solution.note.includes("вместе"));
  assert.ok(Object.values(draftPitch({})).every(({ text }) => text === ""));
  assert.equal(draftPitch({ audience: "Кофейни" }).problem.thin, true);
  assert.deepEqual(Object.keys(draft), pitchSlides.map(({ key }) => key));
});

test("Подписи документа раскладывают ответ по слайдам, расчёт попадает только явно", () => {
  const pages = ["Проблема\nДолго", "Решение\nБыстро", "Рынок\n10 тыс. кофеен", "Бизнес-модель\nПодписка", "ЦА\nКофейни"];
  const review = reviewDocuments(forms[0].fields, [{ name: "x", pages }]);
  const pick = key => review.find(field => field.key === key).options.at(-1);
  const answer = key => pick(key).labelled ?? pick(key).value;
  const draft = draftPitch({ problem: answer("problem"), audience: answer("audience") }, { parts: { problem: pick("problem").parts, audience: pick("audience").parts }, economy: ["Прибыль: +1 ₽"] });
  assert.equal(draft.solution.text, "Быстро");
  assert.equal(draft.solution.note, "");
  assert.equal(draft.problem.text, "Для кого: Кофейни\nДолго");
  assert.equal(draft.market.text, "Рынок: 10 тыс. кофеен");
  assert.equal(draft.business.text, "Подписка");
  assert.equal(draft.finance.text, "Прибыль: +1 ₽");
});

test("Готовый PPTX содержит 13 слайдов по порядку шаблона и читается обратно", async () => {
  const bytes = buildPitch({ ...textsOf(draftPitch(facts)), contacts: "a < b & \"c\"" }, images, new Date("2026-12-25T12:00:00Z"));
  const { pages, date } = await readDocument(new File([bytes], "pitch.pptx"));
  assert.equal(pages.length, 13);
  assert.equal(date, "2026-12-25");
  assert.ok(pages[0].startsWith("СменаПлан"));
  assert.deepEqual(pages.slice(1, 12).map(page => page.split("\n")[0]), pitchSlides.slice(2, -1).map(({ title }) => title));
  // Пустой слайд состоит из одного заголовка: подсказка шаблона живёт в макете, а не в тексте.
  assert.equal(pages[4], "Технология");
  assert.equal(pages[12], "СПАСИБО ЗА\nВНИМАНИЕ\na < b & \"c\"");
});

test("Длинный текст уменьшается, а непоместившийся получает предупреждение", () => {
  assert.deepEqual(fitText("team", "Анна"), { size: 18, fits: true });
  assert.ok(fitText("team", "слово ".repeat(220).trim()).size < 18);
  assert.equal(fitText("team", "слово ".repeat(900).trim()).fits, false);
});

test("Название на каждом слайде не заполняет другие поля", () => {
  const rows = [["Проблема", "Не считают прибыль"], ["Для кого", "Селлеры"], ["Стадия", "Прототип"], ["Команда", "2 студента"], ["Запрос", "Ищем 5 селлеров"]];
  const layouts = {
    "в строке заголовка": ([title, text]) => title + "\tВыгодноЛи?\n" + text,
    "под заголовком": ([title, text]) => title + "\nВыгодноЛи?\n" + text,
    "внизу с номером": ([title, text], i) => title + "\n" + text + "\nВыгодноЛи? | " + (i + 2)
  };
  for (const [where, layout] of Object.entries(layouts)) {
    const review = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["ВыгодноЛи?\nСчитаем прибыль", ...rows.map(layout)] }]);
    assert.deepEqual(review.map(field => field.options.map(option => option.value)), [["ВыгодноЛи?"], ...rows.map(([, text]) => [text])], where);
  }
  const [, problem] = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["ВыгодноЛи?", "Проблема\nВыгодноЛи?\nНе считают", "Команда\nВыгодноЛи?"] }]);
  assert.equal(problem.options[0].sources[0].line, 3, "источник указывает на настоящую строку");
  const empty = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["Название проекта: ВыгодноЛи?\nПроблема: ВыгодноЛи?\nКоманда\nВыгодноЛи?"] }]);
  assert.deepEqual(empty.slice(1).map(field => field.state), Array(5).fill("missing"));
  // Чужой колонтитул без названия тоже не ответ. Пример на двух документах не меняется.
  const footer = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["Команда\nОтбор 2026", "Проблема\nДолго\nОтбор 2026", "Запрос\nПилот\nОтбор 2026"] }]);
  assert.deepEqual(footer.map(field => field.options.map(option => option.value)), [[], ["Долго"], [], [], [], ["Пилот"]]);
  assert.equal(reviewDocuments(forms[0].fields, demoDocuments).every(field => field.options.length), true);
});

test("Итог экономики считается по тем же формулам, числа примера в экспорт не проходят", () => {
  const x = { visits: 2000, leads: 200, buyers: 40, ads: 24000, orders: 60, price: 2500, cost: 1100, fixed: 30000, repeats: 3, business: 20, manual: 0, regime: "npd" };
  const plain = lines => lines.join("|").replace(/\s/gu, " ");
  assert.equal(plain(economySummary(x)), "Прибыль после налогов: +23 400 ₽|Выручка: 150 000 ₽, расходы до налогов: 120 000 ₽|CAC: 600 ₽, LTV по марже: 4 200 ₽|Прогноз по цифрам автора, режим: Самозанятость · НПД");
  assert.ok(plain(economySummary({ ...x, price: 900 })).startsWith("Убыток после налогов: −"));
  assert.equal(economySummary({ ...x, price: 90000 }), null);
  const clean = { problem: null, empty: [], example: [], warning: "" };
  assert.equal(whyNotOwn(clean), "");
  assert.ok(whyNotOwn({ ...clean, example: ["price"] }).includes("«Средний чек»"));
  for (const state of [{ empty: ["price"] }, { problem: {} }, { warning: "лимит" }]) assert.ok(whyNotOwn({ ...clean, ...state }));
});

test("Итог экономики из листа не попадает в ответы при повторной загрузке", () => {
  const page = "Стадия и результат\nПрототип\nЗапрос и следующий шаг\nИщем пилот\nЭкономика проекта за месяц\nПрибыль после налогов: +38 000 ₽\nВыручка: 150 000 ₽, расходы до налогов: 103 000 ₽\nНазвание проекта: Икс";
  const values = reviewDocuments(forms[0].fields, [{ name: "x", pages: [page] }]).map(field => field.options.map(option => option.value));
  assert.deepEqual(values, [["Икс"], [], [], ["Прототип"], [], ["Ищем пилот"]]);
});
