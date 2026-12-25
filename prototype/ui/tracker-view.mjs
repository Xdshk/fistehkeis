// «Мои заявки»: выбранные программы, статусы и сроки. Список живёт только в этом браузере.
import { todayMoscow } from "../core/dates.mjs?v=20261226b";
import { statuses, isDone, nearestDate, datesOf, daysLeft, byNearest, setStatus, readTracker, buildCalendar } from "../core/tracker.mjs?v=20261226b";

const TRACKER_KEY = "odna-zayavka:tracker";

/**
 * isDemo(): статусы демопроекта не попадают в настоящий список и исчезают вместе с ним.
 * items(): каталог с правками Офиса. actionOf(item): кнопка продолжения или null. onChange(): список изменился.
 */
export function mountTracker(root, { el, isDemo, items, actionOf, onChange }) {
  let list = read();
  let demoList = {};
  let isKept = true;
  let showArchive = false;
  const current = () => (isDemo() ? demoList : list);

  function read() {
    try { return readTracker(localStorage.getItem(TRACKER_KEY)); } catch { return {}; }
  }
  function save(next) {
    if (isDemo()) { demoList = next; return; }
    list = next;
    try { localStorage.setItem(TRACKER_KEY, JSON.stringify(list)); isKept = true; } catch { isKept = false; }
  }
  // В другой вкладке список мог измениться.
  addEventListener("storage", event => { if (event.key === TRACKER_KEY || event.key === null) { list = read(); onChange(); } });

  function select(item, focusId) {
    const now = current()[item.id]?.status ?? "";
    const node = el("select", { id: focusId, className: "status-select" + (now ? " is-set" : ""), "aria-label": "Мой статус: " + item.title },
      el("option", { value: "" }, now ? "Убрать из моих" : "Добавить в мои"),
      ...Object.entries(statuses).map(([key, title]) => el("option", { value: key }, title)));
    node.value = now;
    node.addEventListener("change", () => {
      save(setStatus(fresh(), item, node.value, todayMoscow()));
      onChange();
      (document.getElementById(focusId) ?? root.querySelector("h2"))?.focus({ preventScroll: true });
    });
    return node;
  }
  // Перед записью берём свежий список, чтобы не затереть выбор из соседней вкладки.
  function fresh() {
    if (!isDemo() && isKept) list = read();
    return current();
  }

  function when(item, status) {
    const near = nearestDate(item);
    if (item.isClosed) return "Приём закрыт, отметил Офис";
    if (item.openFrom && item.openFrom > todayMoscow()) return "Приём откроется " + new Date(item.openFrom + "T12:00:00Z").toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    if (near) return near.text + (isDone(status) && near.kind === "deadline" ? "" : ". " + daysLeft(near));
    const { deadline, event } = datesOf(item);
    const past = deadline ?? event;
    // Событие длится несколько дней: начало прошло, но в каталоге оно ещё идёт.
    if (past && item.dates && item.expiresAt && Date.now() < Date.parse(item.expiresAt)) return item.dates;
    return past ? (deadline ? "Срок подачи прошёл: " : "Событие прошло: ") + past.text : item.schedule ?? "Срок в каталоге не указан, проверьте на официальной странице";
  }

  function row([id, entry]) {
    // Программа могла уйти из каталога: заявка автора всё равно остаётся в списке.
    const item = items().find(found => found.id === id) ?? { id, title: entry.title, url: entry.url };
    const near = nearestDate(item);
    const isUrgent = near?.kind === "deadline" && near.days <= 3 && !isDone(entry.status);
    const action = isDone(entry.status) ? null : actionOf(item);
    return el("li", { className: "track" + (isDone(entry.status) ? " is-done" : "") },
      el("div", {},
        item.url ? el("a", { href: item.url, target: "_blank", rel: "noopener" }, item.title) : el("b", {}, item.title),
        el("p", { className: "small" + (isUrgent ? " is-urgent" : "") }, when(item, entry.status))),
      el("div", { className: "track-actions" }, select(item, "track-" + id), ...(action ? [action] : [])));
  }

  function download(items) {
    const text = buildCalendar(items);
    if (!text) return;
    const link = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" })), download: "Сроки заявок.ics" });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  function render() {
    const all = Object.entries(current());
    const itemOf = ([id, entry]) => items().find(found => found.id === id) ?? { id, ...entry };
    const sorted = [...all].sort((a, b) => isDone(a[1].status) - isDone(b[1].status) || byNearest(Date.now())(itemOf(a), itemOf(b)));
    const active = sorted.filter(([, { status }]) => status !== "archived");
    const archived = sorted.filter(([, { status }]) => status === "archived");
    root.hidden = !all.length;
    if (root.hidden) return;
    const dated = active.map(itemOf).filter(item => item.url && nearestDate(item));
    const calendar = el("button", { type: "button", className: "btn-compact", disabled: !dated.length }, "Даты в календарь (.ics)");
    calendar.addEventListener("click", () => download(dated));
    const archive = el("button", { type: "button", className: "text-btn", "aria-expanded": String(showArchive) }, showArchive ? "Скрыть архив" : "Архив: " + archived.length);
    archive.addEventListener("click", () => { showArchive = !showArchive; render(); });
    root.replaceChildren(
      el("div", { className: "tracks-head" }, el("h2", { tabIndex: -1 }, "Мои заявки"), calendar),
      ...(active.length ? [el("ul", { className: "tracks" }, ...active.map(row))] : []),
      ...(archived.length ? [archive, ...(showArchive ? [el("ul", { className: "tracks" }, ...archived.map(row))] : [])] : []),
      ...(isDemo() ? [el("p", { className: "small" }, "Статусы демопроекта исчезнут, когда вы из него выйдете.")]
        : isKept ? [] : [el("p", { className: "small" }, "Браузер запретил хранилище: список исчезнет, когда вы закроете вкладку.")]));
  }

  return { render, lines: () => Object.entries(current()).map(([id, entry]) => (items().find(item => item.id === id)?.title ?? entry.title) + ": " + statuses[entry.status].toLowerCase()), select: item => select(item, "status-" + item.id), clearDemo() { demoList = {}; }, when };
}
