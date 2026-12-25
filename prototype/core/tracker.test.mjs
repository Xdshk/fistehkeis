import test from "node:test";
import assert from "node:assert/strict";
import { opportunities, explainOpportunity, detectProfile } from "./opportunities.mjs";
import { datesOf, nearestDate, daysLeft, matchesDates, byNearest, setStatus, readTracker, buildCalendar } from "./tracker.mjs";

const now = Date.parse("2026-12-25T12:00:00+03:00");
const deadline = { id: "d", title: "Приём; заявок, тест", url: "https://example.com", dates: "До 11 января 2027", expiresAt: "2027-01-12T00:00:00+03:00" };
const event = { id: "e", title: "Питч", url: "https://example.com", dates: "29 декабря, 16:00–17:30", expiresAt: "2026-12-29T17:30:00+03:00" };
const unknown = { id: "u", title: "Без срока", url: "https://example.com" };

test("Срок подачи и дата события не смешиваются, неизвестное остаётся неизвестным", () => {
  assert.equal(datesOf(deadline).event, null);
  assert.equal(new Date(datesOf(deadline).deadline.at).toISOString(), "2027-01-11T20:59:59.000Z");
  assert.equal(datesOf(event).deadline, null);
  assert.deepEqual(datesOf(unknown), { deadline: null, event: null });
  const both = { ...unknown, deadline: "2026-12-26", eventDate: "2027-02-01T10:00:00+03:00" };
  assert.equal(nearestDate(both, now).kind, "deadline");
  assert.equal(nearestDate(both, Date.parse("2026-12-28T00:00:00+03:00")).kind, "event");
  assert.equal(datesOf({ ...unknown, deadline: "скоро" }).deadline, null);
});

test("Дни считаются по Москве, окончания правильные", () => {
  const left = (value, at = now) => daysLeft(nearestDate({ ...unknown, deadline: value }, at));
  assert.equal(left("2026-12-25"), "Подача закрывается сегодня");
  assert.equal(left("2026-12-26", Date.parse("2026-12-25T23:59:00+03:00")), "Подача закрывается завтра");
  assert.equal(left("2026-12-27"), "Подача закрывается через 2 дня");
  assert.equal(left("2027-01-15"), "Подача закрывается через 21 день");
  assert.ok(daysLeft(nearestDate(event, now)).startsWith("Событие через 4 дня"));
});

test("Фильтр и порядок: ближайшие первыми, без даты в конце", () => {
  assert.deepEqual([unknown, deadline, event].sort(byNearest(now)).map(({ id }) => id), ["e", "d", "u"]);
  assert.deepEqual(["all", "month", "dated", "unknown"].map(when => [unknown, deadline, event].filter(item => matchesDates(item, when, now)).length), [3, 2, 2, 1]);
});

test("Статусы: дата добавления сохраняется, испорченные данные не ломают список", () => {
  const first = setStatus({}, deadline, "interested", "2026-12-20");
  const second = setStatus(first, deadline, "applied", "2026-12-25");
  assert.deepEqual(second.d, { status: "applied", title: deadline.title, url: deadline.url, since: "2026-12-20" });
  assert.deepEqual(setStatus(second, deadline, "", ""), {});
  assert.deepEqual(readTracker("не json"), {});
  assert.deepEqual(readTracker("null"), {});
  assert.deepEqual(readTracker(JSON.stringify({ a: { status: "взлом", title: "x" }, b: { status: "passed", title: "Б", url: "javascript:alert(1)" } })), { b: { status: "passed", title: "Б", url: "", since: "" } });
});

test("Календарь: дата на весь день, экранирование, строки до 75 байт", () => {
  const text = buildCalendar([deadline, event, unknown], now);
  assert.equal(text.match(/BEGIN:VEVENT/gu).length, 2);
  assert.ok(text.includes("DTSTART;VALUE=DATE:20270111\r\nDTEND;VALUE=DATE:20270112"));
  assert.ok(text.replace(/\r\n /gu, "").includes("Приём\\; заявок\\, тест"));
  assert.ok(text.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.equal(buildCalendar([unknown], now), null);
});

test("Все программы каталога читаются: дата есть ровно там, где она записана", () => {
  for (const item of opportunities) {
    const { deadline: end, event: day } = datesOf(item);
    assert.equal(Boolean(end || day), Boolean(item.dates), item.id);
  }
});

test("Объяснение опирается на факты: без стадии и запроса совпадений по ним нет", () => {
  const item = opportunities.find(({ id }) => id === "phystech-idea");
  const empty = explainOpportunity(item, {}, detectProfile({}));
  assert.ok(!empty.matched.some(line => /Стадия|задача/u.test(line)));
  assert.ok(empty.check.some(line => line.includes("Стадия в фактах не указана")));
  assert.ok(empty.next.startsWith("Допишите"));
  assert.equal(empty.documents, null);
  const facts = { name: "А", problem: "Б", solution: "В", stage: "Прототип", team: "Двое", ask: "Ищем пилот" };
  assert.deepEqual(explainOpportunity(item, facts, detectProfile(facts)).missing, []);
  const rich = explainOpportunity({ ...item, requirements: ["Только ООО"], documents: ["Анкета"], benefits: ["Грант"] }, facts, detectProfile(facts));
  assert.ok(rich.check.includes("Только ООО"));
  assert.deepEqual([rich.documents, rich.benefits], [["Анкета"], ["Грант"]]);
});

test("Сроки каталога читаются как написаны: приём, отбор и событие не путаются", () => {
  const near = id => nearestDate(opportunities.find(item => item.id === id), Date.parse("2026-12-25T12:00:00+03:00"));
  assert.deepEqual([near("alfa-future-grants").kind, near("alfa-future-grants").days], ["deadline", 37]);
  assert.deepEqual([near("sk-micro").kind, near("sk-micro").days], ["deadline", 35]);
  assert.deepEqual([near("mik-academy").kind, near("mik-academy").days], ["deadline", 31]);
  assert.deepEqual([near("elka").kind, near("elka").days], ["event", 14], "итоги 8 января, а не 7-го");
  assert.deepEqual([near("skolkovo-fast-track").kind, near("skolkovo-fast-track").days], ["event", 19], "считаем от начала потоков");
});
