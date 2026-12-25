// Календарная дата и момент времени это разные вещи.
// Дату, которую человек выбрал сам («2026-12-31»), не сдвигаем никогда. Момент события («…T21:53:00.000Z») показываем по Москве.
const moscow = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });
const known = new Map();

/** День события по Москве или сама календарная дата. Пустая строка, если даты нет или она не читается. */
export function dayOf(value) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^\d{4}-\d{2}-\d{2}$/u.test(text)) return text;
  if (known.has(text)) return known.get(text);
  const time = Date.parse(text);
  const day = Number.isNaN(time) ? "" : moscow.format(time);
  if (known.size > 5000) known.clear();
  known.set(text, day);
  return day;
}
export const todayMoscow = (now = new Date()) => dayOf(now);

// Демобаза живёт в одном дне: цифры в ней одинаковы, когда бы её ни открыли.
export const DEMO_DAY = "2026-12-25";
/** Момент действия. В демо это демо-день: время идёт вперёд от предыдущей записи, поэтому порядок не ломается. */
export function stampNow(isDemo, after = "", now = new Date()) {
  const last = Date.parse(after);
  // Часы на устройстве могли отстать: отзыв всё равно должен встать после прежних записей.
  if (!isDemo) return new Date(last >= now.getTime() ? last + 1 : now).toISOString();
  const start = Date.parse(DEMO_DAY + "T12:00:00.000Z");
  return new Date(last >= start && dayOf(after) === DEMO_DAY ? last + 1000 : start).toISOString();
}
