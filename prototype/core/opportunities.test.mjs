import test from "node:test";
import assert from "node:assert/strict";
import { opportunities, statusLabels, detectProfile, recommendOpportunities, statusOf } from "./opportunities.mjs";
import { forms } from "./forms.mjs";

test("Отрицание оплат в стадии не превращает пилот в продажи", () => {
  const profile = detectProfile({
    name: "Выгодно ли?",
    problem: "Селлер на WB и Авито считает закупку в Китае наугад",
    audience: "Малые селлеры маркетплейсов",
    stage: "На 23.11 два пилота с Премиумом, 5 регистраций, оплат от пользователей пока нет",
    team: "Студент МАИ, сам сделал сайт и Telegram-бота",
    ask: "Ищу 3 продавцов для пилота"
  });
  assert.equal(profile.stage, "pilot");
  assert.equal(profile.explicitlyNoSales, true);
  assert.ok(profile.domains.includes("ecom"));
  assert.ok(profile.domains.includes("student"));
});

test("Подборка ставит программы ОСП МФТИ первыми и отфильтровывает нерелевантные треки", () => {
  const result = recommendOpportunities({
    name: "Выгодно ли?",
    problem: "Селлер выбирает товар из Китая для WB и Авито",
    audience: "Селлеры маркетплейсов",
    stage: "2 пилота, оплат пока нет",
    team: "Студент, разработка и продукт",
    ask: "Ищем 3 селлеров для пилота"
  });
  assert.equal(result.items[0].category, "osp");
  assert.ok(result.items.some(item => item.id === "mik-academy"));
  assert.ok(result.items.some(item => item.id === "alfa-future-grants"));
  assert.ok(result.items.some(item => item.id === "hse-fest"));
  assert.ok(!result.items.some(item => item.id === "fsi-umnik"));
  assert.ok(!result.items.some(item => item.id === "iidf-trackers-school"));
  assert.ok(result.gaps.some(gap => gap.field === "stage"));
  assert.ok(result.gaps.some(gap => gap.field === "team"));
});

test("Инженерный проект с выручкой получает Сколково и пилотные программы МИК без студенческих конкурсов для идеи", () => {
  const result = recommendOpportunities({
    name: "Стенд «Сфера»",
    problem: "Датчики и стенд на производстве проверяют аномалии перед испытаниями",
    audience: "Промышленные заводы и B2B-производства",
    stage: "2 пилотных завода, 1 оплаченный контракт, выручка 80 тыс. ₽ в месяц",
    team: "2 инженера МФТИ + менеджер по продажам",
    ask: "Ищем 3 производства для платного пилота"
  });
  assert.equal(result.profile.stage, "sales");
  assert.ok(result.items.some(item => item.id === "skolkovo-fast-track"));
  assert.ok(result.items.some(item => item.id === "mik-pilot-testing"));
  assert.ok(result.items.some(item => item.id === "sk-startup-village"));
  assert.ok(!result.items.some(item => item.id === "ya-v-dele"));
  assert.equal(result.gaps.length, 0);
  assert.ok(result.allItems.length >= 70);
  assert.equal(result.allItems.find(item => item.id === "ya-v-dele").recommended, false);
});

test("Без заполненного проекта доступны все актуальные программы, цели определяются по запросу", () => {
  const empty = recommendOpportunities({});
  assert.equal(empty.hasFacts, false);
  assert.ok(empty.allItems.length >= 19);
  assert.equal(empty.items.length, empty.allItems.length);
  assert.equal(empty.items[0].category, "osp");
  assert.deepEqual(empty.gaps, []);

  const needMoneyAndClients = recommendOpportunities({
    name: "Выгодно ли?",
    stage: "2 пилота",
    team: "Сергей — разработка и продукт",
    ask: "От 150 000 ₽ на этап, ищу маркетолога в команду, 3 селлеров на пилот и контакты карго"
  });
  assert.ok(needMoneyAndClients.profile.goals.includes("money"));
  assert.ok(needMoneyAndClients.profile.goals.includes("team"));
  assert.ok(needMoneyAndClients.profile.goals.includes("clients"));
  assert.ok(needMoneyAndClients.profile.goals.includes("contacts"));
  assert.ok(needMoneyAndClients.items.some(item => item.id === "mipt-network-chat" && item.messageRecipient === "community"));
});

test("Для ранней идеи подсказывает интервью, конкурентов, рынок и юнит-экономику, но пропускает уже сделанное", () => {
  const bareIdea = recommendOpportunities({
    name: "Новая идея",
    problem: "Студентам неудобно искать комнаты в общежитии",
    stage: "Только идея"
  });
  assert.equal(bareIdea.profile.stage, "idea");
  assert.equal(bareIdea.nextSteps.length, 4);
  assert.ok(bareIdea.nextSteps.some(step => /юнит-экономик/iu.test(step.title)));
  assert.ok(bareIdea.nextSteps.some(step => /конкурент/iu.test(step.title)));
  assert.ok(bareIdea.nextSteps.some(step => /рынок/iu.test(step.title)));

  const withDeck = recommendOpportunities(
    { name: "Выгодно ли?", stage: "2 пилота, оплат пока нет" },
    { rawText: "АНАЛИЗ РЫНКА TAM SAM\nАНАЛИЗ КОНКУРЕНТОВ\nЮНИТ-ЭКОНОМИКА LTV CAC" }
  );
  assert.ok(!withDeck.nextSteps.some(step => /юнит-экономик/iu.test(step.title)));
  assert.ok(!withDeck.nextSteps.some(step => /рынк/iu.test(step.title)));
  assert.ok(withDeck.nextSteps.some(step => /оплат/iu.test(step.title)));
});

test("Каталог скрывает истёкшие события по московскому времени", () => {
  const at = time => recommendOpportunities({}, { now: Date.parse(time) }).allItems;
  const before = at("2026-12-26T09:59:59Z");
  assert.equal(new Set(before.map(item => item.id)).size, opportunities.length);
  assert.ok(before.some(item => item.id === "ogonek"));
  assert.ok(!at("2026-12-26T10:00:00Z").some(item => item.id === "ogonek"));
  assert.ok(at("2027-07-01T00:00:00Z").every(item => !item.expiresAt));
});

test("Срок на карточке есть ровно у тех программ, которые скрываются по дате", () => {
  for (const item of opportunities) assert.equal(Boolean(item.dates), Boolean(item.expiresAt), item.id);
});

test("Все 76 программ имеют валидный статус, уникальные ID и существующие анкеты", () => {
  assert.ok(opportunities.length >= 70);
  const formIds = new Set(forms.map(form => form.id));
  const ids = new Set();
  for (const item of opportunities) {
    assert.ok(!ids.has(item.id), "Дубль id: " + item.id);
    ids.add(item.id);
    assert.ok(item.status && item.status !== "all" && statusLabels[item.status], "Неверный статус: " + item.id);
    if (item.applyFormId) assert.ok(formIds.has(item.applyFormId), "Нет анкеты: " + item.applyFormId);
  }
});

test("Статус набора: отметка сотрудника и даты важнее исходной записи", () => {
  const now = Date.parse("2026-12-25T12:00:00+03:00");
  assert.equal(statusOf({ status: "open", isClosed: true }, now), "closed");
  assert.equal(statusOf({ status: "unannounced", deadline: "2027-03-01" }, now), "open");
  assert.equal(statusOf({ status: "open", deadline: "2026-12-24" }, now), "closed");
  assert.equal(statusOf({ status: "unannounced", openFrom: "2027-01-10", deadline: "2027-03-01" }, now), "soon");
  assert.equal(statusOf({ status: "ongoing" }, now), "ongoing");
  assert.equal(statusOf({}, now), null);
});
