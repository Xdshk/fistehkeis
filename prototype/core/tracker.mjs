// Мои программы: статусы, сроки и файл календаря. Здесь только расчёты, хранит всё браузер автора.

export const statuses = { interested: "Интересно", preparing: "Готовлю заявку", applied: "Заявка подана", passed: "Прошёл отбор", declined: "Не прошёл", archived: "Архив" };
// Заявка уже отправлена или отложена: срок подачи больше не торопит.
export const isDone = status => ["applied", "passed", "declined", "archived"].includes(status);

const DAY = 86400000;
const MOSCOW = 3 * 3600000;
// Номер московского дня: «осталось 2 дня» не зависит от часа и часового пояса автора.
const dayOf = time => Math.floor((time + MOSCOW) / DAY);
const isoDay = /^\d{4}-\d{2}-\d{2}$/u;
// Дата без времени действует до конца этого дня по Москве.
function moment(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const time = Date.parse(isoDay.test(value) ? value + "T23:59:59+03:00" : value);
  return Number.isNaN(time) ? null : { at: time, allDay: isoDay.test(value) };
}
const say = ({ at, allDay }) => new Date(at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow", day: "numeric", month: "long", year: "numeric", ...(!allDay && { hour: "2-digit", minute: "2-digit" }) }).replace(" г.", "").replace(" в ", ", ") + (allDay ? "" : " МСК");

/**
 * Срок подачи и дата события это разные вещи. Новые поля каталога, если они есть: deadline, eventDate (ISO), registrationUrl.
 * Пока их нет, читаем нынешние dates и expiresAt: «до …» и «Отбор: …» это срок подачи, остальное дата события. Неизвестное остаётся null.
 */
export function datesOf(item) {
  const deadline = moment(item.deadline);
  const event = moment(item.eventDate);
  const found = { deadline: deadline && { ...deadline, text: say(deadline) }, event: event && { ...event, text: deadline ? say(event) : item.dates ?? say(event) } };
  if (deadline || event || !item.dates || !item.expiresAt) return found;
  // expiresAt хранит миг, когда программа исчезает из каталога: полночь после последнего дня.
  const end = Date.parse(item.expiresAt);
  const isMidnight = (end + MOSCOW) % DAY === 0;
  const at = { at: isMidnight ? end - 1000 : end, allDay: isMidnight || !/\d{1,2}:\d{2}/u.test(item.dates), text: item.dates };
  return /(?:^|[\s(])до\s+\d|^отбор:/iu.test(item.dates) ? { deadline: at, event: null } : { deadline: null, event: at };
}

/** Ближайшая дата, которая ещё впереди: { kind: "deadline" | "event", at, text, days }. */
export function nearestDate(item, now = Date.now()) {
  const { deadline, event } = datesOf(item);
  return [["deadline", deadline], ["event", event]].filter(([, date]) => date && date.at >= now)
    .map(([kind, date]) => ({ kind, ...date, days: dayOf(date.at) - dayOf(now) }))
    .sort((a, b) => a.at - b.at)[0] ?? null;
}

export function daysLeft({ kind, days }) {
  const rule = new Intl.PluralRules("ru").select(days);
  const left = days === 0 ? "сегодня" : days === 1 ? "завтра" : "через " + days + " " + ({ one: "день", few: "дня" }[rule] ?? "дней");
  return (kind === "deadline" ? "Подача закрывается " : "Событие ") + left;
}

/** Сначала то, что скоро, потом без даты. */
export const byNearest = now => (a, b) => (nearestDate(a, now)?.at ?? Infinity) - (nearestDate(b, now)?.at ?? Infinity);

/** when: "all" | "month" | "dated" | "unknown". */
export function matchesDates(item, when, now = Date.now()) {
  const near = nearestDate(item, now);
  if (when === "month") return Boolean(near) && near.days <= 30;
  if (when === "dated") return Boolean(near);
  if (when === "unknown") return !near;
  return true;
}

/** Правит список программ автора: { id: { status, title, url, since } }. Пустой статус убирает программу из списка. */
export function setStatus(list, item, status, since) {
  const next = { ...list };
  if (Object.hasOwn(statuses, status)) next[item.id] = { status, title: item.title, url: item.url, since: list[item.id]?.since ?? since };
  else delete next[item.id];
  return next;
}

export function readTracker(text) {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(text)).filter(([, entry]) => entry && Object.hasOwn(statuses, entry.status) && typeof entry.title === "string")
      .map(([id, { status, title, url, since }]) => [id, { status, title, url: /^https:\/\//u.test(url) ? url : "", since: typeof since === "string" ? since : "" }]));
  } catch { return {}; }
}

/* Календарь */

const stamp = time => new Date(time).toISOString().replace(/[-:]|\.\d{3}/gu, "");
const dateOnly = time => new Date(time + MOSCOW).toISOString().slice(0, 10).replace(/-/gu, "");
const escape = text => text.replace(/[\\;,]/gu, "\\$&").replace(/\r?\n/gu, "\\n");
// Строка файла не длиннее 75 байт, продолжение начинается с пробела.
function fold(line) {
  const parts = [""];
  let size = 0;
  for (const char of line) {
    const bytes = new TextEncoder().encode(char).length;
    if (size + bytes > 74) { parts.push(""); size = 0; }
    parts[parts.length - 1] += char;
    size += bytes;
  }
  return parts.join("\r\n ");
}

/** Файл .ics с датами, которые есть в каталоге. null: дат нет, выдумывать нечего. */
export function buildCalendar(items, now = Date.now()) {
  const events = items.flatMap(item => Object.entries(datesOf(item)).filter(([, date]) => date && date.at >= now).map(([kind, date]) => [
    "BEGIN:VEVENT", "UID:" + item.id + "-" + kind + "@odna-zayavka", "DTSTAMP:" + stamp(now),
    ...(date.allDay ? ["DTSTART;VALUE=DATE:" + dateOnly(date.at), "DTEND;VALUE=DATE:" + dateOnly(date.at + DAY)] : ["DTSTART:" + stamp(date.at), "DTEND:" + stamp(date.at + 3600000)]),
    "SUMMARY:" + escape((kind === "deadline" ? "Последний день подачи: " : "") + item.title),
    "DESCRIPTION:" + escape("В каталоге: " + date.text + ". Перед датой проверьте официальную страницу: " + item.url),
    "URL:" + item.url,
    ...(kind === "deadline" ? ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + escape("Скоро закрывается подача: " + item.title), "TRIGGER:-P3D", "END:VALARM"] : []),
    "END:VEVENT"
  ]));
  if (!events.length) return null;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Odna zayavka//RU", "CALSCALE:GREGORIAN", ...events.flat(), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
