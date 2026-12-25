// Оценка трудозатрат ОСП. Это расчёт по введённым допущениям, а не измеренный результат.
export const effectFields = [
  { key: "startups", label: "Сколько стартапов сопровождаете", unit: "проектов" },
  { key: "updates", label: "Сколько раз в месяц нужны свежие сведения", unit: "раз на проект", hint: "Раз в квартал это 0,33." },
  { key: "collect", label: "Собрать сведения вручную", unit: "минут на проект", hint: "Написать, дождаться, перенести в таблицу." },
  { key: "check", label: "Проверить готовое обновление", unit: "минут на проект" },
  { key: "share", label: "Доля команд, которые обновляют сами", unit: "%", max: 100 },
  { key: "report", label: "Подготовить отчёт сейчас", unit: "часов в месяц" },
  { key: "reportAfter", label: "Подготовить отчёт с кабинетом", unit: "часов в месяц", hint: "Файл собирается сам, но его нужно прочитать." },
  { key: "rate", label: "Стоимость часа сотрудника", unit: "₽", isOptional: true }
];
// Придуманы для показа формы. На экране так и подписаны.
export const effectDemo = { startups: 90, updates: 1, collect: 20, check: 4, share: 60, report: 10, reportAfter: 2, rate: 800 };

/** null: не хватает данных или число не подходит. Пустая стоимость часа не мешает посчитать время. */
export function countEffect(input) {
  const need = effectFields.filter(({ isOptional }) => !isOptional);
  if (need.some(({ key, max }) => !Number.isFinite(input[key]) || input[key] < 0 || (max && input[key] > max))) return null;
  const { startups, updates, collect, check, share, report, reportAfter } = input;
  const all = startups * updates;
  const own = all * share / 100;
  const before = all * collect / 60 + report;
  const manual = (all - own) * collect / 60, checked = own * check / 60;
  const after = manual + checked + reportAfter;
  const saved = before - after;
  const rate = Number.isFinite(input.rate) && input.rate > 0 ? input.rate : null;
  return { all, own, before, after, manual, checked, saved, savedYear: saved * 12, money: rate === null ? null : saved * rate, moneyYear: rate === null ? null : saved * 12 * rate, share };
}
