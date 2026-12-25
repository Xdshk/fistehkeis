import test from "node:test";
import assert from "node:assert/strict";
import { reviewDocuments } from "./application.mjs";
import { forms, demoDocuments } from "./forms.mjs";
import { draftPitch, buildPitch, withoutName } from "./pitch.mjs";
import { buildScene, startCards, startTable } from "./scene.mjs";
import { plain, richRuns, joinRuns, BOLD, ACCENT } from "./text-fit.mjs";
import { pitchTemplates } from "./pitch-templates/index.mjs";
import { autoBlock } from "./auto-block.mjs";
import { emptyChart, parseNumber, parseTable, chartWorkbook, readChart, chartXml, labelSide } from "./chart.mjs";
import { readDocument } from "../ui/extract.mjs";
import { economySummary, whyNotOwn } from "../ui/economy-form.mjs";
import { calculate, calculateScenarios } from "../ui/economy.mjs";

const facts = {
  name: "СменаПлан", problem: "Расписание ведут вручную\nСобираем смены за 5 минут", audience: "Сети кофеен",
  stage: "2 пилота", team: "Анна, продукт", ask: "Ищем 5 сетей"
};
const images = { cover: new Uint8Array([1]), slide: new Uint8Array([2]) };
const [idea, hypotheses] = pitchTemplates;
const optionsOf = pages => Object.fromEntries(reviewDocuments(forms[0].fields, [{ name: "x", pages }]).map(field => [field.key, field.options.map(option => option.value)]));
const table = (rows, extra = {}) => ({ ...emptyChart(), unit: "₽", rows: rows.map(([label, ...values]) => ({ label, values })), ...extra });
const months = table([["Октябрь", "120"], ["Ноябрь", "1 350,5"], ["Декабрь", "−20"]], { title: "Выручка" });
const textsOf = draft => Object.fromEntries(Object.entries(draft).map(([key, { text }]) => [key, text]));

test("Слайды заполняются только подтверждёнными фактами, остальное остаётся пустым", () => {
  const draft = draftPitch(facts);
  assert.equal(draft.problem.text, "Расписание ведут вручную\nСобираем смены за 5 минут\nДля кого: Сети кофеен");
  assert.equal(draft.team.text, facts.team);
  for (const key of ["solution", "product", "market", "business", "finance"]) assert.equal(draft[key].text, "", key);
  assert.ok(draft.solution.note.includes("вместе"));
  assert.ok(Object.values(draftPitch({})).every(({ text }) => text === ""));
  assert.equal(draftPitch({ audience: "Кофейни" }).problem.thin, true);
  const keys = new Set(pitchTemplates.flatMap(({ slides }) => slides.flatMap(({ fields }) => fields.map(({ key }) => key))));
  assert.deepEqual(Object.keys(draft).filter(key => !keys.has(key)), []);
});

test("Каждый заголовок документа попадает на свой слайд, расчёт только явно", () => {
  const pages = ["Проблема\nДолго", "Решение\nБыстро", "Рынок\n10 тыс. кофеен", "Бизнес-модель\nПодписка", "ЦА\nКофейни"];
  const review = reviewDocuments(forms[0].fields, [{ name: "x", pages }]);
  const answers = Object.fromEntries(review.filter(field => field.options.length).map(field => [field.key, field.options[0].labelled ?? field.options[0].value]));
  const draft = draftPitch(answers, { economy: ["Прибыль: +1 ₽"] });
  assert.equal(draftPitch(answers).finance.text, "");
  assert.equal(draft.solution.text, "Быстро");
  assert.equal(draft.solution.note, "");
  assert.equal(draft.problem.text, "Долго\nДля кого: Кофейни");
  assert.equal(draft.market.text, "10 тыс. кофеен");
  assert.equal(draft.business.text, "Подписка");
  assert.equal(draft.finance.text, "Прибыль: +1 ₽");
});

test("Готовый PPTX идёт по порядку шаблона и читается обратно", async () => {
  const texts = { ...textsOf(draftPitch(facts)), contacts: "a < b & \"c\"" };
  for (const template of pitchTemplates) {
    const { pages, date } = await readDocument(new File([buildPitch(template, { texts }, { images, savedAt: new Date("2026-12-25T12:00:00Z") })], "pitch.pptx"));
    assert.equal(pages.length, template.slides.length);
    assert.equal(date, "2026-12-25");
    assert.deepEqual(pages.slice(1).map(page => page.split("\n")[0]), template.slides.slice(1).map(({ heading }) => heading.text.split("\n")[0]));
    const back = optionsOf(pages);
    assert.deepEqual(back.name, [facts.name], template.id);
    assert.deepEqual(back.team, [facts.team], template.id);
    assert.deepEqual(back.ask, [facts.ask], template.id);
    if (template === idea) {
      // Пустой слайд состоит из одного заголовка: подсказка шаблона живёт в макете, а не в тексте.
      assert.equal(pages[4], "Технология");
      assert.equal(pages[12], "СПАСИБО ЗА\nВНИМАНИЕ\na < b & \"c\"");
      assert.deepEqual(back.audience, [facts.audience]);
    }
  }
});

test("Файл с одним названием при повторной загрузке не заполняет другие поля", async () => {
  const name = "ВыгодноЛи?";
  const economy = ["Прибыль после налогов: +38 000 ₽", "Выручка: 150 000 ₽, расходы до налогов: 103 000 ₽", "Прогноз по цифрам автора, режим: НПД"];
  for (const template of pitchTemplates) for (const extra of [{}, { economy }]) {
    const { pages } = await readDocument(new File([buildPitch(template, { texts: textsOf(draftPitch({ name }, extra)) }, { images })], "x.pptx"));
    assert.deepEqual(Object.entries(optionsOf(pages)).filter(([, found]) => found.length), [["name", [name]]], template.id);
  }
});

test("Название, попавшее в поля сохранённого проекта, не считается ответом", () => {
  const broken = { name: "ВыгодноЛи?", problem: "ВыгодноЛи?\nНе считают прибыль", audience: "ВыгодноЛи?", stage: "", team: "ВыгодноЛи?", ask: "ВыгодноЛи? ищет 5 селлеров" };
  assert.deepEqual(withoutName(broken), { name: "ВыгодноЛи?", problem: "Не считают прибыль", audience: "", stage: "", team: "", ask: "ВыгодноЛи? ищет 5 селлеров" });
  const draft = draftPitch(broken);
  for (const key of ["market", "team", "finance"]) assert.equal(draft[key].text, "", key);
  assert.equal(draft.problem.text, "Не считают прибыль");
});

test("Описание шаблонов полное: уникальные ключи, картинки объявлены, места внутри слайда", () => {
  for (const template of pitchTemplates) {
    const keys = template.slides.flatMap(({ fields }) => fields.map(({ key }) => key));
    assert.equal(new Set(keys).size, keys.length, template.id);
    assert.equal(new Set(template.slides.map(({ id }) => id)).size, template.slides.length);
    for (const slide of template.slides) {
      assert.ok(slide.image ? template.images[slide.image] : /^[\dA-F]{6}$/u.test(slide.fill), slide.id);
      const boxes = [...slide.fields.map(({ box }) => box), ...(slide.area ? [slide.area] : [])];
      for (const [x, y, w, h] of boxes) assert.ok(x >= 0 && y >= 0 && x + w <= 960 && y + h <= 540, template.id + " " + slide.id);
      for (const { hint, label } of slide.fields) assert.ok(hint && label);
    }
  }
});

test("Длинный текст уменьшается, а непоместившийся получает предупреждение", () => {
  const team = idea.slides.find(({ id }) => id === "team");
  const fit = team10 => buildScene(idea, team, { texts: { team: team10 } }).find(({ id }) => id === "field:team");
  assert.deepEqual([fit("Анна").size, fit("Анна").fits], [18, true]);
  assert.ok(fit("слово ".repeat(220).trim()).size < 18);
  assert.equal(fit("слово ".repeat(900).trim()).fits, false);
});

test("Числа графика разбираются как ввёл автор, неполная таблица не даёт график", () => {
  assert.deepEqual(["1 200,5", "−3", "0", "12.5", "1\u00a0000"].map(parseNumber), [1200.5, -3, 0, 12.5, 1000]);
  assert.deepEqual(["", "5 ₽", "1,200,5", "1e5", "-", "12%"].map(parseNumber), Array(6).fill(null));
  assert.deepEqual(readChart(months).data.series, [{ name: "Выручка", values: [120, 1350.5, -20] }]);
  assert.equal(readChart(emptyChart()).data, null);
  for (const chart of [table([["Октябрь", "5"], ["Ноябрь", ""]]), table([["Октябрь", "5"], ["", "6"]]), table([["Октябрь", "5"]]), table([["А", "много"], ["Б", "1"]]), { ...months, unit: "" }]) {
    const { data, problem } = readChart(chart);
    assert.equal(data, null);
    assert.ok(problem);
  }
});

test("График уходит в файл с книгой Excel и ровно теми же числами, без данных его нет", async () => {
  const data = readChart(months).data;
  for (const type of ["bar", "hbar", "line"]) {
    const xml = chartXml({ ...data, type }, idea.chartStyle);
    assert.ok(xml.includes(type === "line" ? "<c:lineChart>" : "<c:barChart>"));
    assert.deepEqual([...xml.match(/<c:numCache>.*?<\/c:numCache>/u)[0].matchAll(/<c:v>([^<]*)<\/c:v>/gu)].map(match => match[1]), ["120", "1350.5", "-20"]);
  }
  const draft = { texts: { name: "Икс" }, blocks: { finance: { type: "chart", chart: months } } };
  const text = draft => new TextDecoder().decode(buildPitch(hypotheses, draft));
  const made = text(draft);
  assert.ok(made.includes("ppt/charts/chart1.xml") && made.includes("ppt/embeddings/chart1.xlsx") && made.includes("<v>1350.5</v>"));
  assert.ok(!text({ texts: draft.texts }).includes("ppt/charts/chart"));
  // Числа графика при повторной загрузке не становятся ответами.
  const { pages } = await readDocument(new File([buildPitch(hypotheses, draft)], "x.pptx"));
  assert.deepEqual(Object.values(optionsOf(pages)).flat(), ["Икс"]);
});

test("Главное значение: выбор автора, иначе последнее, в рейтинге самое большое", () => {
  const accent = extra => readChart({ ...months, ...extra }).data.accent;
  assert.deepEqual([accent({}), accent({ type: "hbar" }), accent({ accent: 0 })], [2, 1, 0]);
  const pair = table([["А", "1", "2"], ["Б", "3", "4"]], { series: ["Раз", "Два"] });
  assert.equal(readChart(pair).data.accent, -1);
  const near = readChart({ ...pair, type: "line" }).data;
  assert.deepEqual([labelSide(near, 0), labelSide(near, 1)], ["r", "t"], "подписи соседних линий стоят по разные стороны");
  assert.ok(readChart({ ...pair, type: "stack" }).data);
  assert.ok(readChart({ ...months, type: "stack" }).problem);
});

test("Выделение внутри текста доходит до файла и не ломает строку", async () => {
  const text = "• Прибыль " + ACCENT + "38 тыс." + ACCENT + " в " + BOLD + "месяц" + BOLD;
  assert.equal(joinRuns(richRuns(text)), text);
  const file = buildPitch(idea, { texts: { name: "Икс", market: text } }, { images });
  const xml = new TextDecoder().decode(file);
  assert.ok(/b="1"[^>]*>(?:(?!<a:r>).)*<a:t>месяц/u.test(xml));
  assert.ok(/2D4CD8(?:(?!<a:r>).)*<a:t>38 тыс\./u.test(xml));
  assert.ok(xml.includes('<a:buChar char="•"/>') && !/[\uE001\uE002]/u.test(xml));
  const { pages } = await readDocument(new File([file], "x.pptx"));
  assert.equal(pages[5].split("\n").at(-1), "Прибыль 38 тыс. в месяц");
});

test("Заготовки карточек и таблиц без ответов в файл не попадают", async () => {
  const pagesOf = async (template, blocks) => (await readDocument(new File([buildPitch(template, { texts: { name: "Икс" }, blocks }, { images })], "x.pptx"))).pages;
  for (const template of pitchTemplates) {
    const slides = template.slides.filter(({ start }) => start);
    assert.ok(slides.length);
    const blocks = Object.fromEntries(slides.map(slide => [slide.id, slide.start.cards ? { type: "cards", cards: startCards(slide) } : { type: "table", table: startTable(slide) }]));
    assert.deepEqual(await pagesOf(template, blocks), await pagesOf(template, {}), template.id);
  }
  const market = idea.slides.find(({ id }) => id === "market");
  const cards = startCards(market);
  cards.items[1].value = "5 млн ₽";
  const [, , , , , page] = await pagesOf(idea, { market: { type: "cards", cards } });
  assert.ok(page.includes("SAM\n5 млн ₽") && !page.includes("TAM") && !page.includes("Доступная часть"));
});

test("Команда, дорожная карта и финансы показывают заготовку и рядом с текстом из фактов", () => {
  for (const id of ["team", "roadmap", "finance"]) {
    const slide = idea.slides.find(slide => slide.id === id);
    const ids = edit => buildScene(idea, slide, { texts: { [id]: "Текст" } }, { edit }).map(({ id }) => id);
    assert.ok(ids(true).includes("card:0:value") && ids(true).includes("field:" + id), id);
    assert.ok(!ids(false).some(id => id?.startsWith("card:")), id);
  }
});

test("Все блоки остаются внутри своей области слайда", () => {
  const long = "Длинный ответ автора про рынок и продукт. ".repeat(3).trim();
  for (const template of pitchTemplates) for (const slide of template.slides.filter(({ area }) => area)) {
    const [x, y, w, h] = slide.area;
    const cards = { accent: 0, items: Array.from({ length: 4 }, () => ({ label: "Подпись", value: "1 200 ₽", text: long })) };
    const rows = Array.from({ length: 5 }, () => Array(5).fill("Ответ"));
    for (const block of [{ type: "cards", cards }, { type: "table", table: { accent: 1, rows } }, { type: "chart", chart: months }]) {
      const texts = Object.fromEntries(slide.fields.map(({ key }) => [key, long]));
      for (const { id = "", type, box } of buildScene(template, slide, { texts, blocks: { [slide.id]: block } })) {
        if (id === "heading" || /-(?:lead|note)$/u.test(id) || id.startsWith("label:")) continue;
        assert.ok(box[0] >= x - 1 && box[1] >= y - 1 && box[0] + box[2] <= x + w + 1 && box[1] + box[3] <= y + h + 3, [template.id, slide.id, block.type, id || type, box].join(" "));
      }
    }
  }
});

test("Слишком большая таблица даёт предупреждение, а не молча вылезает", () => {
  const slide = idea.slides.find(({ id }) => id === "competitors");
  const rows = Array.from({ length: 7 }, () => Array(5).fill("Длинный ответ в ячейке таблицы. ".repeat(3).trim()));
  const node = buildScene(idea, slide, { blocks: { competitors: { type: "table", table: { accent: 1, rows } } } }).find(({ type }) => type === "table");
  assert.equal(node.fits, false);
});

const answered = review => Object.fromEntries(review.filter(field => field.options.length).map(field => [field.key, field.options.map(option => option.value)]));

test("Название на каждом слайде не заполняет другие поля", () => {
  const rows = [["Проблема", "Не считают прибыль"], ["Для кого", "Селлеры"], ["Стадия", "Прототип"], ["Команда", "2 студента"], ["Запрос", "Ищем 5 селлеров"]];
  const layouts = {
    "в строке заголовка": ([title, text]) => title + "\tВыгодноЛи?\n" + text,
    "под заголовком": ([title, text]) => title + "\nВыгодноЛи?\n" + text,
    "внизу с номером": ([title, text], i) => title + "\n" + text + "\nВыгодноЛи? | " + (i + 2)
  };
  for (const [where, layout] of Object.entries(layouts)) {
    const review = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["ВыгодноЛи?\nСчитаем прибыль", ...rows.map(layout)] }]);
    assert.deepEqual(answered(review), { name: ["ВыгодноЛи?"], problem: ["Не считают прибыль"], audience: ["Селлеры"], stage: ["Прототип"], team: ["2 студента"], ask: ["Ищем 5 селлеров"] }, where);
  }
  const [, problem] = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["ВыгодноЛи?", "Проблема\nВыгодноЛи?\nНе считают", "Команда\nВыгодноЛи?"] }]);
  assert.equal(problem.options[0].sources[0].line, 3, "источник указывает на настоящую строку");
  const empty = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["Название проекта: ВыгодноЛи?\nПроблема: ВыгодноЛи?\nКоманда\nВыгодноЛи?"] }]);
  assert.deepEqual(empty.slice(1).map(field => field.state), Array(forms[0].fields.length - 1).fill("missing"));
  // Чужой колонтитул без названия тоже не ответ. Пример на двух документах не меняется.
  const footer = reviewDocuments(forms[0].fields, [{ name: "x", pages: ["Команда\nОтбор 2026", "Проблема\nДолго\nОтбор 2026", "Запрос\nПилот\nОтбор 2026"] }]);
  assert.deepEqual(answered(footer), { problem: ["Долго"], ask: ["Пилот"] });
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
  assert.deepEqual(answered(reviewDocuments(forms[0].fields, [{ name: "x", pages: [page] }])), { name: ["Икс"], stage: ["Прототип"], ask: ["Ищем пилот"] });
});

test("Ответ становится блоком, только если все строки ровные, слова не меняются", () => {
  const cards = autoBlock("Анна — продукт\nБорис — разработка").block.cards;
  assert.deepEqual(cards.items, [{ label: "", value: "Анна", text: "продукт" }, { label: "", value: "Борис", text: "разработка" }]);
  assert.equal(autoBlock("Анна — продукт\nищем третьего"), null);
  assert.deepEqual(autoBlock("А | Б\nВ | Г").block.table.rows, [["А", "Б"], ["В", "Г"]]);
  assert.equal(autoBlock("А | Б\nВ"), null);
  const { block, rest } = autoBlock("Выручка по месяцам\nОктябрь — 80 тыс. ₽\nНоябрь — 120 тыс. ₽\nДекабрь — 200 тыс. ₽\nБез инвестиций", { chart: true });
  assert.deepEqual([block.chart.title, block.chart.unit, block.chart.rows.map(row => row.values[0]), rest], ["Выручка по месяцам", "тыс. ₽", ["80", "120", "200"], "Без инвестиций"]);
  assert.equal(autoBlock("Октябрь — 80 тыс. ₽\nНоябрь — 120 шт\nДекабрь — 200 тыс. ₽", { chart: true }).block.type, "cards", "разные единицы не складываем в график");
});

test("Круг и воронка: неподходящие числа объясняются, книга хранит настоящие значения", () => {
  const funnel = table([["Визиты", "150"], ["Заявки", "10"], ["Оплаты", "1"]], { type: "funnel", unit: "человек" });
  const { data } = readChart(funnel);
  assert.deepEqual(data.series[0].values, [150, 10, 1]);
  assert.ok(chartXml(data, idea.chartStyle, [600, 300]).includes("<a:noFill/>"));
  assert.ok(chartWorkbook(data).length > 0);
  assert.ok(readChart({ ...funnel, rows: [...funnel.rows].reverse() }).problem);
  const pie = table([["Подписка", "60"], ["Внедрение", "40"]], { type: "pie", unit: "%" });
  const xml = chartXml(readChart(pie).data, idea.chartStyle, [600, 300]);
  assert.ok(xml.includes("<c:pieChart>") && !xml.includes("<c:catAx>"));
  assert.ok(readChart(table([["А", "-1"], ["Б", "2"]], { type: "pie" })).problem);
  const axes = chartXml(readChart(table([["Окт", "1"], ["Ноя", "2"]], { type: "bar", axisX: "Месяц <2026>", axisY: "Рубли" })).data, idea.chartStyle, [600, 300]);
  assert.ok(axes.includes("Месяц &lt;2026&gt;") && axes.includes("Рубли"));
});

test("Диапазон из Excel: заголовки, единицы, лишнее не теряется молча", () => {
  assert.equal(parseTable("просто текст"), null);
  assert.deepEqual(parseTable("Месяц\tВыручка\tРасходы\r\nОкт\t1 200,5\t900\r\nНоя\t1 500\t950\r\n"), { series: ["Выручка", "Расходы"], title: "", unit: "", rows: [{ label: "Окт", values: ["1 200,5", "900"] }, { label: "Ноя", values: ["1 500", "950"] }], lost: 0 });
  assert.deepEqual(parseTable("Доля\t40%\nДругая\t60%"), { series: [""], title: "", unit: "%", rows: [{ label: "Доля", values: ["40"] }, { label: "Другая", values: ["60"] }], lost: 0 });
  assert.equal(parseTable("Окт\t1\t2\t3\t4").lost, 1);
});

test("Метрики и сценарии совпадают с ручным расчётом", () => {
  const x = { visits: 150, leads: 10, buyers: 1, ads: 90000, orders: 5, price: 40000, cost: 6000, fixed: 60000, repeats: 8, interval: 1, business: 100, manual: 0, regime: "ip" };
  const base = calculate(x);
  // Валовая 5 × 34 000. Безубыточность 150 000 ÷ 34 000. Окупаемость 90 000 ÷ 34 000.
  assert.deepEqual([base.gross, base.grossShare, base.ratio.toFixed(2), base.breakEven.toFixed(2), base.paybackMonths.toFixed(2)], [170000, 0.85, "3.02", "4.41", "2.65"]);
  assert.equal(calculate({ ...x, interval: null }).paybackMonths, null);
  assert.equal(calculate({ ...x, cost: 40000 }).breakEven, null, "без маржи точки безубыточности нет");
  const [low, same, high] = calculateScenarios(x, { low: { orders: -20, costs: 5 }, high: { orders: 40 } });
  assert.equal(same.profit, base.profit);
  // Пессимистичный: 4 × 40 000 − 4 × 6 300 − 90 000 − 63 000 = −18 200 до налога 9 600.
  assert.deepEqual([low.revenue, low.profit, high.revenue], [160000, -27800, 280000]);
});
