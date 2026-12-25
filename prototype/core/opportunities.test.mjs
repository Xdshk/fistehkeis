import test from "node:test";
import assert from "node:assert/strict";
import { detectProfile, recommendOpportunities } from "./opportunities.mjs";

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
  assert.ok(result.items.some(item => item.id === "fsi-student-startup"));
  assert.ok(result.items.some(item => item.id === "mik-academy"));
  assert.ok(result.items.some(item => item.id === "moscow-vc-pitches"));
  assert.ok(!result.items.some(item => item.id === "fsi-umnik"));
  assert.ok(result.gaps.some(gap => gap.field === "stage"));
  assert.ok(result.gaps.some(gap => gap.field === "team"));
});

test("Инженерный проект с выручкой получает «Старт-1» и Сколково без студенческих конкурсов для идеи", () => {
  const result = recommendOpportunities({
    name: "Стенд «Сфера»",
    problem: "Датчики и стенд на производстве проверяют аномалии перед испытаниями",
    audience: "Промышленные заводы и B2B-производства",
    stage: "2 пилотных завода, 1 оплаченный контракт, выручка 80 тыс. ₽ в месяц",
    team: "2 инженера МФТИ + менеджер по продажам",
    ask: "Ищем 3 производства для платного пилота"
  });
  assert.equal(result.profile.stage, "sales");
  assert.ok(result.items.some(item => item.id === "fsi-start-1"));
  assert.ok(result.items.some(item => item.id === "skolkovo-fast-track"));
  assert.ok(!result.items.some(item => item.id === "ya-v-dele"));
  assert.equal(result.gaps.length, 0);
  assert.equal(result.allItems.length, 14);
  assert.equal(result.allItems.find(item => item.id === "ya-v-dele").recommended, false);
});

test("Без заполненного проекта доступны все 14 программ, цели определяются по запросу", () => {
  const empty = recommendOpportunities({});
  assert.equal(empty.hasFacts, false);
  assert.equal(empty.allItems.length, 14);
  assert.equal(empty.items.length, 14);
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
