// «Что изменилось»: сводка за выбранный срок. Только подсчёт записей из базы, одинаковый результат при одинаковых данных.
import { stages, sayMetric } from "./profile.mjs?v=20261226a";
import { happened, lastKnown, stateAt, isStale, addDays, daysBetween } from "./office-model.mjs?v=20261226a";
import { dayOf } from "./dates.mjs?v=20261226a";
import { buildXlsx } from "./xlsx.mjs?v=20261226a";

export const digestPeriods = { 7: "7 дней", 30: "30 дней", 90: "90 дней", own: "Свой срок" };
/** Срок включает сегодняшний день: «7 дней» это сегодня и шесть предыдущих. Неверные свои даты заменяем неделей. */
export function digestPeriod({ digest = "7", from = "", to = "" }, today) {
  if (digest === "own" && dayOf(from) && dayOf(to) && from <= to && to <= today) return { key: "own", from, to };
  const key = ["30", "90"].includes(digest) ? digest : "7";
  return { key, from: addDays(today, 1 - Number(key)), to: today };
}

const plural = (count, one, few, many) => ({ one, few }[new Intl.PluralRules("ru").select(count)] ?? many);
const rub = value => sayMetric({ unit: "₽" }, value);
/** Прирост накопленной суммы: только если известно, сколько было раньше. */
function raised(project, key, from, to) {
  const now = lastKnown(project, key, to);
  const before = lastKnown(project, key, addDays(from, -1)) ?? project.updates.filter(({ updatedAt }) => dayOf(updatedAt) >= from && dayOf(updatedAt) <= to).map(update => ({ value: update[key] })).find(({ value }) => value !== null);
  return now && before && now.value > before.value ? now.value - before.value : 0;
}

/** Каждая строка: { key, label, rows: [{ id, name, at, detail }] }. Число на экране это всегда длина списка rows. */
export function buildDigest(projects, base, { from, to }) {
  const inside = at => Boolean(at) && dayOf(at) >= from && dayOf(at) <= to;
  const names = new Map(projects.map(({ id, name }) => [id, name]));
  const row = (project, at, detail = "") => ({ id: project.id, name: project.name, at: dayOf(at), detail });
  const pick = make => projects.flatMap(project => make(project) ?? []);
  const own = list => list.filter(({ projectId }) => names.has(projectId));
  const updated = project => project.updates.filter(({ updatedAt }) => inside(updatedAt));
  const money = key => pick(project => { const sum = raised(project, key, from, to); return sum ? [{ ...row(project, lastKnown(project, key, to).at, "+" + rub(sum)), sum }] : []; });
  const event = key => pick(project => { const at = happened(project, key, from, to); return at ? [row(project, at)] : []; });
  const items = [
    { key: "updated", label: "Обновили сведения", rows: pick(project => { const list = updated(project); return list.length ? [row(project, list.at(-1).updatedAt, stages[stateAt(project, to)?.stage] ?? "")] : []; }) },
    { key: "created", label: "Новые проекты", rows: pick(project => (inside(project.createdAt) ? [row(project, project.createdAt)] : [])) },
    { key: "applied", label: "Заявки в программы", rows: pick(project => (inside(project.part?.appliedAt) ? [row(project, project.part.appliedAt)] : [])) },
    { key: "sale", label: "Первые продажи", rows: event("sale") },
    { key: "pilot", label: "Запустили пилоты", rows: event("pilot") },
    { key: "investments", label: "Получили инвестиции", rows: money("investments") },
    { key: "grants", label: "Получили гранты", rows: money("grants") },
    { key: "asked", label: "Новые запросы", rows: own(base.requests).filter(({ createdAt }) => inside(createdAt)).map(request => ({ id: request.projectId, name: names.get(request.projectId), at: dayOf(request.createdAt), detail: request.categoryLabel })) },
    { key: "solved", label: "Решённые запросы", rows: own(base.requests).filter(({ status, solvedAt }) => status === "solved" && inside(solvedAt)).map(request => ({ id: request.projectId, name: names.get(request.projectId), at: request.solvedAt, detail: request.categoryLabel })) },
    { key: "quiet", label: "Нет сведений больше 60 дней", isState: true, rows: pick(project => (isStale(project, to, 60) ? [row(project, stateAt(project, to)?.updatedAt ?? project.createdAt, stateAt(project, to) ? "последнее " + daysBetween(stateAt(project, to).updatedAt, to) + " дн. назад" : "ещё не присылали")] : [])) },
    { key: "late", label: "Просроченные задачи", isState: true, rows: own(base.tasks).filter(({ done, due }) => !done && due && due < to).map(task => ({ id: task.projectId, name: names.get(task.projectId), at: task.due, detail: task.title })) }
  ];
  const of = key => items.find(item => item.key === key).rows;
  const days = daysBetween(from, to) + 1;
  const say = (key, one, few, many) => { const count = of(key).length; return count ? { key, count, text: plural(count, one, few, many) } : null; };
  const total = key => rub(of(key).reduce((sum, item) => sum + item.sum, 0));
  // Фразы: [начало, [части], конец]. Нулевые события в текст не идут, они видны в таблице.
  const phrases = [
    [say("updated", "команда обновила", "команды обновили", "команд обновили") ?? { text: "Ни одна команда не обновляла" }, " сведения"],
    [say("sale", "проект получил первых клиентов", "проекта получили первых клиентов", "проектов получили первых клиентов")], [say("pilot", "проект запустил первый пилот", "проекта запустили первый пилот", "проектов запустили первый пилот")],
    [say("investments", "проект привлёк инвестиции", "проекта привлекли инвестиции", "проектов привлекли инвестиции"), of("investments").length ? " на " + total("investments") : ""], [say("grants", "проект получил грант", "проекта получили гранты", "проектов получили гранты"), of("grants").length ? " на " + total("grants") : ""],
    [say("created", "новый проект в базе", "новых проекта в базе", "новых проектов в базе")], [say("applied", "заявка в программы", "заявки в программы", "заявок в программы")],
    [say("asked", "новый запрос", "новых запроса", "новых запросов")], [say("solved", "запрос решён", "запроса решены", "запросов решены")]
  ].filter(([part]) => part);
  const state = [of("quiet").length ? ["У ", say("quiet", "команды", "команд", "команд"), " сведения не обновлялись больше 60 дней."] : null, of("late").length ? [say("late", "задача просрочена", "задачи просрочены", "задач просрочены"), "."] : null].filter(Boolean);
  const parts = ["За последние " + days + " " + plural(days, "день", "дня", "дней") + " "].concat(phrases.flatMap(([part, tail = ""], index) => [part.key ? part : part.text.toLowerCase(), tail + (index === phrases.length - 1 || index === 0 ? ". " : ", ")]), state.flatMap(list => [...list, " "]));
  if (days === 1) parts[0] = "За последний день ";
  const text = parts.map(part => (typeof part === "string" ? part : part.count.toLocaleString("ru-RU") + " " + part.text)).join("").replace(/\s+/gu, " ").trim();
  return { from, to, days, items, parts, text };
}

const ru = day => day.split("-").reverse().join(".");
/** Готовый кусок внутреннего отчёта: фраза и поимённые списки. */
export function digestReport(digest, isDemo) {
  return ["Сводка по проектам с " + ru(digest.from) + " по " + ru(digest.to) + (isDemo ? " (демоданные, проекты вымышлены)" : ""), "", digest.text, "",
    ...digest.items.filter(({ rows }) => rows.length).map(({ label, rows }) => label + ": " + rows.length + ". " + rows.slice(0, 12).map(({ name, detail }) => name + (detail ? " (" + detail + ")" : "")).join(", ") + (rows.length > 12 ? " и ещё " + (rows.length - 12) : "") + "."),
    "", "Источник: сведения, которые подтвердили основатели, и записи сотрудников. Команды без согласия не учтены."].join("\n");
}
export function digestXlsx(digest, isDemo) {
  const head = cells => ({ cells, kind: "head" });
  return buildXlsx([
    { name: "Сводка", widths: [34, 14, 60], rows: [{ cells: ["Что изменилось"], kind: "title" }, { cells: ["Срок", "с " + ru(digest.from) + " по " + ru(digest.to)] }, { cells: ["Источник", isDemo ? "Демобаза, все проекты и цифры вымышлены" : "Подтверждённые сведения основателей и записи сотрудников"] }, { cells: [] }, head(["Событие", "Количество", "Проекты"]), ...digest.items.map(({ label, rows }) => ({ cells: [label, rows.length, rows.map(({ name }) => name).join(", ")] }))] },
    { name: "Список", widths: [30, 28, 14, 50], freeze: 1, rows: [head(["Событие", "Проект", "Дата", "Подробности"]), ...digest.items.flatMap(({ label, rows }) => rows.map(({ name, at, detail }) => ({ cells: [label, name, ru(at), detail] })))] }
  ]);
}

