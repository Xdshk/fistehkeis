// Расчёт экономии времени ОСП. Считает по введённым допущениям и прямо об этом говорит.
import { effectFields, effectDemo, countEffect } from "../core/effect.mjs?v=20261226a";
import { el, button, link, fill } from "./kit.mjs?v=20261226a";

const KEY = "osp:office:effect";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const num = (value, digits = 1) => value.toLocaleString("ru-RU", { maximumFractionDigits: digits });
const hours = value => num(value) + " ч";

export function renderEffect(app) {
  const kept = read();
  const values = kept.values ?? {};
  const out = el("div", { className: "effect-result", role: "status" });
  const inputs = Object.fromEntries(effectFields.map(field => [field.key, el("input", { id: "effect-" + field.key, inputMode: "decimal", autocomplete: "off", value: values[field.key] === undefined ? "" : String(values[field.key]).replace(".", ","), "aria-describedby": "effect-" + field.key + "-about" })]));
  let isExample = kept.isExample === true;
  const parse = text => { const clean = text.replace(/[\s\u00a0₽%]/gu, "").replace(",", "."); return clean === "" ? undefined : /^\d+(\.\d+)?$/u.test(clean) ? Number(clean) : NaN; };
  const show = () => {
    const input = Object.fromEntries(effectFields.map(({ key }) => [key, parse(inputs[key].value)]));
    for (const { key, max } of effectFields) inputs[key].setAttribute("aria-invalid", String(Number.isNaN(input[key]) || (max && input[key] > max) || false));
    try { localStorage.setItem(KEY, JSON.stringify({ isExample, values: Object.fromEntries(Object.entries(input).filter(([, value]) => Number.isFinite(value))) })); } catch { /* до закрытия вкладки */ }
    const wrong = effectFields.filter(({ key, max }) => Number.isNaN(input[key]) || (max && input[key] > max));
    const missing = effectFields.filter(({ key, isOptional }) => !isOptional && input[key] === undefined);
    const result = countEffect(input);
    if (!result || Number.isNaN(input.rate)) { fill(out, el("h2", {}, "Результат"), el("p", {}, wrong.length ? "Проверьте: " + wrong.map(({ label, max }) => label.toLowerCase() + (max ? ", от 0 до " + max : "")).join("; ") + "." : "Осталось заполнить: " + missing.map(({ label }) => label.toLowerCase()).join("; ") + ".")); return; }
    const isLess = result.saved >= 0;
    fill(out, isExample ? el("p", { className: "mark-chip" }, "Пример: числа придуманы, это не данные ОСП") : null, el("h2", {}, "Оценка, а не измеренный результат"),
      el("dl", { className: "progress-facts" }, [["Сейчас", hours(result.before), "в месяц"], ["С кабинетом", hours(result.after), "в месяц"], [isLess ? "Экономия" : "Перерасход", hours(Math.abs(result.saved)), "в месяц, " + hours(Math.abs(result.savedYear)) + " в год"], ["Собирается без ручного запроса", num(result.share, 0) + "%", num(result.own) + " из " + num(result.all) + " обновлений в месяц"], ...(result.money === null ? [] : [[isLess ? "Экономия в деньгах" : "Перерасход в деньгах", num(Math.abs(result.money), 0) + " ₽", "в месяц, " + num(Math.abs(result.moneyYear), 0) + " ₽ в год"]])].map(([label, value, note]) => el("div", {}, el("dt", {}, label), el("dd", {}, el("b", {}, value)), el("dd", { className: "small" }, note)))),
      el("h3", {}, "Как посчитано"),
      el("ol", { className: "formula" }, [
        "Обновлений в месяц: " + num(input.startups) + " × " + num(input.updates, 2) + " = " + num(result.all),
        "Сейчас: " + num(result.all) + " × " + num(input.collect) + " мин ÷ 60 + " + num(input.report) + " ч на отчёт = " + hours(result.before),
        "Команды, которые не обновляют сами: " + num(result.all - result.own) + " × " + num(input.collect) + " мин ÷ 60 = " + hours(result.manual) + " ручной работы",
        "Проверка готовых обновлений: " + num(result.own) + " × " + num(input.check) + " мин ÷ 60 = " + hours(result.checked),
        "С кабинетом: " + hours(result.manual) + " + " + hours(result.checked) + " + " + num(input.reportAfter) + " ч на отчёт = " + hours(result.after)
      ].map(text => el("li", {}, text))),
      el("p", { className: "small" }, "Допущения: время на каждую команду одинаковое; команды, которые не обновляют сами, требуют прежней работы; внедрение и обучение не учтены. Проверить оценку можно, замерив эти минуты в течение месяца."));
  };
  for (const input of Object.values(inputs)) input.addEventListener("input", () => { isExample = false; show(); });
  const put = data => { for (const { key } of effectFields) inputs[key].value = data[key] === undefined ? "" : String(data[key]).replace(".", ","); show(); };
  show();
  return [link("← Отчёты", app.href("reports"), "back"),
    el("div", { className: "view-head" }, el("div", {}, el("h1", {}, "Сколько времени сэкономит кабинет"), el("p", { className: "section-sub" }, "Введите свои числа. Пустые поля мы не заполняем за вас.")), el("div", { className: "head-actions" }, button("Подставить пример", "secondary", () => { isExample = true; put(effectDemo); }, { id: "effect-example" }), button("Очистить", "text-btn", () => { isExample = false; put({}); }, { id: "effect-clear" }))),
    el("div", { className: "effect" }, el("div", {}, effectFields.map(({ key, label, unit, hint, isOptional }) => el("div", { className: "form-row" }, el("label", { htmlFor: "effect-" + key }, label + (isOptional ? ", необязательно" : "")), el("p", { className: "small", id: "effect-" + key + "-about" }, unit + (hint ? ". " + hint : "")), inputs[key]))), out)];
}
