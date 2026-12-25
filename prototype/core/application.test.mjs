import test from "node:test";
import assert from "node:assert/strict";
import { reviewDocuments, buildDraft } from "./application.mjs";
import { form, documents } from "./example.mjs";
import { forms, demoDocuments } from "./forms.mjs";

const formById = id => forms.find(form => form.id === id).fields;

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

test("Реальные форматы PDF и анкет: буллиты, нумерация, тире и заголовок на отдельной строке", () => {
  const doc = {
    name: "Слайд-дек.pdf",
    date: "2026-12-20",
    pages: [
      [
        "1. **Название проекта**: Аналитика смен",
        "• Стадия — Пилот в 2 сетях",
        "Платящие клиенты:",
        "2 компании",
        "Выручка за месяц",
        "",
        "120 тыс. ₽"
      ].join("\n")
    ]
  };
  const review = reviewDocuments(form, [doc]);
  assert.deepEqual(review.map(f => f.state), ["confirm", "confirm", "confirm", "confirm"]);
  assert.equal(review[0].options[0].value, "Аналитика смен");
  assert.equal(review[1].options[0].value, "Пилот в 2 сетях");
  assert.equal(review[2].options[0].value, "2 компании");
  assert.equal(review[2].options[0].sources[0].line, 4);
  assert.equal(review[3].options[0].value, "120 тыс. ₽");
  assert.equal(review[3].options[0].sources[0].line, 7);
});

test("Пустой заголовок перед следующим заголовком не забирает чужое поле", () => {
  const doc = {
    name: "Анкета.txt",
    pages: ["Выручка за месяц:\nСтадия: MVP\nПлатящие клиенты?\n1 заказчик"]
  };
  const review = reviewDocuments(form, [doc]);
  assert.equal(review[1].options[0].value, "MVP");
  assert.equal(review[2].options[0].value, "1 заказчик");
  assert.equal(review[3].state, "missing");
});

// Прежний демопроект: короткая заявка и презентация с подписями вразнобой.
const twoVersions = [
  {
    name: "Заявка_весна.pdf",
    date: "2026-04-12",
    pages: [
      [
        "1. Название проекта: Тестовый стенд «Сфера»",
        "2. Стадия проекта: Прототип (MVP без продаж)",
        "Проблема и решение:",
        "Инженеры вручную сверяют логи датчиков перед испытаниями.",
        "Наш сервис находит аномалии за 2 минуты до запуска стенда.",
        "• Платящие клиенты — 0, проведено 4 интервью",
        "Команда: 2 студента МФТИ (разработка и алгоритмы)"
      ].join("\n")
    ]
  },
  {
    name: "Презентация_демо.pdf",
    date: "2026-12-10",
    pages: [
      "Название проекта\nТестовый стенд «Сфера»",
      "Текущая стадия\nПилот на 2 производствах, 1 платящий клиент\n\nКлиенты\n2 пилотных завода, 1 оплаченный контракт (80 тыс. ₽/мес)",
      "Состав команды\n3 человека: 2 разработчика МФТИ + менеджер по продажам\n\nВыручка за месяц — 80 тыс. ₽",
      "Что дальше\nИщем 3 производства для платного пилота\nЗапуск за две недели"
    ]
  }
];

test("Реальные формы «Физтех.Идея» и «Студенческий стартап» проходят валидацию и находят расхождения", () => {
  const ideaReview = reviewDocuments(formById("phystech-idea"), twoVersions);
  const byKey = Object.fromEntries(ideaReview.map(f => [f.key, f]));
  assert.equal(byKey.name.state, "confirm");
  assert.equal(byKey.name.options[0].sources.length, 2);
  assert.equal(byKey.stage.state, "conflict");
  assert.equal(byKey.problem.state, "confirm");
  assert.equal(byKey.problem.options[0].sources[0].endLine, 5);
  assert.equal(byKey.audience.state, "conflict");
  assert.equal(byKey.team.state, "conflict");
  assert.equal(byKey.goal.state, "missing");

  const fsiReview = reviewDocuments(formById("student-startup"), twoVersions);
  const fsiByKey = Object.fromEntries(fsiReview.map(f => [f.key, f]));
  assert.equal(fsiByKey.stage.state, "conflict");
  assert.equal(fsiByKey.commercialization.state, "confirm");
  assert.equal(fsiByKey.commercialization.options[0].value, "80 тыс. ₽");
});

const idea = (...pages) => Object.fromEntries(
  reviewDocuments(formById("phystech-idea"), [{ name: "x", pages }]).map(field => [field.key, field]));

test("Длинный список не теряет строки, сверх предела честно помечается", () => {
  const people = ["Анна, продукт", "Борис, разработка", "Вера, продажи", "Глеб, аналитика"];
  const { team } = idea("Команда\n" + people.join("\n"));
  assert.equal(team.options[0].value, people.join("\n"));
  assert.equal(team.options[0].sources[0].endLine, 5);
  assert.equal(team.options[0].truncated, undefined);
  const long = idea("Команда\n" + Array.from({ length: 9 }, (_, i) => "Участник " + i).join("\n")).team;
  assert.equal(long.options[0].value.split("\n").length, 8);
  assert.equal(long.options[0].truncated, true);
});

test("Перенос посреди фразы склеивается, следующий вопрос не попадает в ответ", () => {
  const { problem } = idea("Проблема: Сотрудники меняются\nсменами в чате\nСсылка: нет");
  assert.equal(problem.options[0].value, "Сотрудники меняются сменами в чате");
  const { team } = idea("1. Команда\nДва человека\n2. Сколько вам лет\n20");
  assert.equal(team.options[0].value, "Два человека");
});

test("Таблица: вопрос и ответ в соседних ячейках, пояснение в скобках не мешает", () => {
  const review = idea("Название проекта\tСменаПлан\nКраткое описание проекта (до 500 символов)\tСоставляет расписание\nсмен\nКоманда\t2 человека");
  assert.equal(review.name.options[0].value, "СменаПлан");
  assert.equal(review.problem.options[0].value, "Составляет расписание смен");
  assert.equal(review.team.options[0].value, "2 человека");
  assert.equal(idea("Проблема\tРешение").problem.state, "missing");
});

test("Проблема и решение из одного документа доступны по отдельности и вместе", () => {
  const { problem, name } = idea("Проблема\nДолго", "Решение\nБыстро", "Проект: А\nНазвание: Б");
  assert.deepEqual(problem.options.map(option => option.value), ["Долго", "Быстро", "Долго\nБыстро"]);
  assert.deepEqual(problem.options[2].sources.map(source => source.page), [1, 2]);
  assert.equal(problem.options[2].combined, true);
  assert.equal(name.options.length, 2);
});

test("One-pager собирает слайды презентации, стадия доступна для согласия ОСП", () => {
  const pages = ["Проблема\nДолго", "Решение\nБыстро", "ЦА\nКофейни", "Стадия: Пилот\nВыручка: 40 тыс. ₽", "Команда\nДвое", "Что ищем\nСети от 10 точек"];
  const review = reviewDocuments(formById("one-pager"), [{ name: "Питч.pdf", pages }]);
  const by = Object.fromEntries(review.map(field => [field.key, field]));
  assert.deepEqual(formById("one-pager").filter(field => !field.extra).map(field => field.key), ["name", "problem", "solution", "audience", "stage", "results", "team", "ask"]);
  assert.equal(by.name.state, "missing");
  assert.deepEqual(["problem", "solution", "stage", "results"].map(key => by[key].options.map(option => option.labelled ?? option.value)), [["Долго"], ["Быстро"], ["Пилот"], ["Выручка: 40 тыс. ₽"]]);
  assert.equal(by.ask.options[0].value, "Сети от 10 точек");
  assert.ok(buildDraft(review).fields.every(field => field.value === ""));
  assert.equal(buildDraft(review, { stage: "Пилот" }).officeUpdate, null);
  assert.deepEqual(buildDraft(review, { stage: "Пилот" }, { shareStatus: true }).officeUpdate, { stage: "Пилот" });
});

test("Общий заголовок «Проблема и решение» делится, только когда решение начинается явно", () => {
  const read = page => Object.fromEntries(reviewDocuments(formById("one-pager"), [{ name: "x", pages: [page] }]).map(field => [field.key, field.options]));
  const split = read("Проблема и решение\nЛоги сверяют вручную.\nНаш сервис находит аномалии за 2 минуты.");
  assert.deepEqual([split.problem[0].value, split.solution[0].value], ["Логи сверяют вручную.", "Наш сервис находит аномалии за 2 минуты."]);
  assert.deepEqual([split.problem[0].sources[0].line, split.solution[0].sources[0].line], [2, 3]);
  const whole = read("Проблема и решение\nЛоги сверяют вручную.\nЭто занимает день.");
  assert.equal(whole.problem[0].value.replace(/\n/gu, " "), "Логи сверяют вручную. Это занимает день.");
  assert.deepEqual(whole.solution, []);
});

test("Демопроект отвечает на все вопросы, версии расходятся в стадии, результатах и команде", () => {
  const review = reviewDocuments(formById("one-pager"), demoDocuments);
  assert.deepEqual(review.filter(field => !field.options.length).map(field => field.key), []);
  const state = Object.fromEntries(review.map(field => [field.key, field.state]));
  assert.equal(state.name, "confirm");
  for (const key of ["stage", "results", "team"]) assert.equal(state[key], "conflict", key);
});

test("В one-pager старая и новая стадия из двух документов расходятся", () => {
  const stage = reviewDocuments(formById("one-pager"), demoDocuments).find(field => field.key === "stage");
  assert.equal(stage.state, "conflict");
  assert.equal(stage.options[0].sources[0].documentIndex, 0);
  assert.ok(stage.options.some(option => option.sources[0].documentIndex === 1));
});
