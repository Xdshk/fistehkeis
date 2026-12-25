// Общие детали кабинета: узлы, формы, окна, графики. Без данных и расчётов.
import { monthName } from "../core/office-model.mjs?v=20261225p";
import { dayOf, todayMoscow } from "../core/dates.mjs?v=20261225p";

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (name in node && name !== "list") node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false));
  return node;
}
/** Заменяет содержимое узла. Пустые места пропускает: сам replaceChildren напечатал бы слово null. */
export const fill = (node, ...children) => node.replaceChildren(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false));
export const button = (text, className, onClick, props = {}) => { const node = el("button", { type: "button", className, ...props }, text); node.addEventListener("click", onClick); return node; };
export const link = (text, href, className = "inline-link") => el("a", { href, className }, text);
export const plural = (count, one, few, many) => count.toLocaleString("ru-RU") + " " + ({ one, few }[new Intl.PluralRules("ru").select(count)] ?? many);
export const projectsWord = count => plural(count, "проект", "проекта", "проектов");
export const dateText = (iso, isShort = false) => dayOf(iso) ? new Date(dayOf(iso) + "T12:00:00Z").toLocaleDateString("ru-RU", { day: "numeric", month: isShort ? "short" : "long", year: "numeric", timeZone: "UTC" }).replace(/\s*г\.$/u, "") : "Не указана";
export const today = () => todayMoscow();
export const short = value => value >= 1e6 ? (value / 1e6).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " млн" : value >= 1e4 ? Math.round(value / 1e3).toLocaleString("ru-RU") + " тыс." : value.toLocaleString("ru-RU");

export function download(name, content, type) {
  const node = el("a", { href: URL.createObjectURL(new Blob([content], { type })), download: name.replace(/[\\/:*?"<>|]/gu, " ") });
  document.body.append(node);
  node.click();
  node.remove();
  setTimeout(() => URL.revokeObjectURL(node.href), 10000);
}
export const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function copy(text, status, area) {
  try { await navigator.clipboard.writeText(text); status.textContent = "Скопировано."; }
  catch { area?.select?.(); status.textContent = area && document.execCommand("copy") ? "Скопировано." : "Браузер запретил копирование. Выделите текст и скопируйте вручную."; }
}

/* Формы */

let counter = 0;
/**
 * fields: [{ key, label, type: text|area|select|date|number|checks|url, options: [[значение, подпись]], hint, required, max }]
 * Возвращает { nodes, read() }: read даёт { values } или { problem } и сам ставит курсор в поле с ошибкой.
 */
export function formOf(fields, values = {}) {
  const parts = fields.map(field => {
    const id = "f" + ++counter + "-" + field.key;
    const value = values[field.key];
    const about = field.hint ? { "aria-describedby": id + "-hint" } : {};
    let input;
    if (field.type === "area") input = el("textarea", { id, className: "form-area", rows: field.rows ?? 3, value: value ?? "", ...about });
    else if (field.type === "select") { input = el("select", { id, ...about }, field.options.map(([key, text]) => el("option", { value: key }, text))); input.value = value ?? field.options[0]?.[0] ?? ""; if (input.selectedIndex < 0) input.selectedIndex = 0; }
    else if (field.type === "checks") input = el("div", { className: "chips", id }, field.options.map(([key, text]) => el("label", { className: "chip" }, el("input", { type: "checkbox", value: key, checked: (value ?? []).includes(key) }), text)));
    else input = el("input", { id, type: field.type === "date" ? "date" : "text", inputMode: field.type === "number" ? "decimal" : field.type === "url" ? "url" : "text", autocomplete: "off", value: value ?? "", ...(field.max ? { max: field.max } : {}), ...about });
    const caption = field.label + (field.required ? "" : field.optional ? ", необязательно" : "");
    const node = field.type === "checks" ? el("fieldset", { className: "form-row" }, el("legend", {}, caption), input) : el("div", { className: "form-row" }, el("label", { htmlFor: id }, caption), field.hint ? el("p", { className: "small", id: id + "-hint" }, field.hint) : null, input);
    return { field, input, node };
  });
  return {
    nodes: parts.map(({ node }) => node),
    input: key => parts.find(({ field }) => field.key === key).input,
    read() {
      const result = {};
      for (const { field, input } of parts) {
        if (field.type === "checks") { result[field.key] = [...input.querySelectorAll("input:checked")].map(node => node.value); continue; }
        const text = input.value.trim();
        const fail = problem => { input.setAttribute("aria-invalid", "true"); input.focus(); return { problem }; };
        input.removeAttribute("aria-invalid");
        if (field.required && !text) return fail("Заполните поле «" + field.label + "».");
        if (field.type === "number") {
          const clean = text.replace(/[\s\u00a0₽]/gu, "").replace(",", ".");
          if (clean && !/^\d+(\.\d{1,2})?$/u.test(clean)) return fail("«" + field.label + "»: нужно число от нуля.");
          result[field.key] = clean ? Number(clean) : null;
        } else result[field.key] = text;
      }
      return { values: result };
    }
  };
}

/** onSave возвращает текст ошибки или ничего. Без onSave окно только для чтения. */
export function openDialog(title, body, { save = "Сохранить", onSave = null, isWide = false } = {}) {
  const from = document.activeElement;
  const message = el("p", { className: "hint", role: "alert" });
  const form = el("form", { method: "dialog" }, el("h2", { tabIndex: -1 }, title), body, message,
    el("div", { className: "actions" }, onSave ? el("button", { type: "submit", className: "primary" }, save) : null, button(onSave ? "Отмена" : "Закрыть", onSave ? "text-btn" : "secondary", () => dialog.close())));
  const dialog = el("dialog", { className: "export project-dialog" + (isWide ? " is-wide" : ""), "aria-label": title }, form);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!onSave) { dialog.close(); return; }
    let problem;
    try { problem = onSave(); } catch (error) { console.error(error); problem = "Не удалось сохранить: " + error.message; }
    if (problem) message.textContent = problem;
    else dialog.close();
  });
  dialog.addEventListener("close", () => { dialog.remove(); (from?.isConnected ? from : from?.id && document.getElementById(from.id) || document.getElementById("view")).focus({ preventScroll: true }); });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/* Графики. Каждая полоса и столбец это кнопка: по ней открывается список проектов. */

export function panel(title, note, ...body) {
  return el("section", { className: "panel" }, el("h2", {}, title), note ? el("p", { className: "small" }, note) : null, body);
}
/** rows: [{ label, value, text, onClick }]. Длина считается от max, чтобы ряды сравнивались честно. */
export function bars(rows, max = Math.max(1, ...rows.map(({ value }) => value))) {
  return el("div", { className: "bars" }, rows.map(({ label, value, text, onClick }) => button("", "bar-row", onClick, { disabled: !value, "aria-label": label + ": " + (text ?? value) })).map((node, index) => {
    const { label, value, text } = rows[index];
    const fill = el("i", {});
    fill.style.width = value / max * 100 + "%";
    node.append(el("span", { className: "bar-label" }, label), el("span", { className: "bar-track" }, fill), el("span", { className: "bar-value" }, text ?? String(value)));
    return node;
  }));
}
/** points: [{ month, values: [число или null], say, onClick }], names: подписи рядов. null: данных нет, это не ноль. */
export function columns(points, { names = [], say }) {
  const max = Math.max(1, ...points.flatMap(({ values }) => values.map(value => value ?? 0)));
  const last = points.at(-1);
  const status = el("p", { className: "columns-status", role: "status" }, say(last));
  return el("div", { className: "columns" },
    names.length > 1 ? el("p", { className: "legend" }, names.map((name, i) => el("span", {}, el("i", { className: "tone-" + i }), name))) : null,
    el("div", { className: "columns-plot" }, el("span", { className: "columns-max" }, short(max)), points.map(point => {
      const stack = el("span", { className: "column-stack" }, point.values.map((value, i) => { const bar = el("i", { className: "tone-" + i + (value === null ? " is-missing" : "") }); bar.style.height = value === null ? "" : value / max * 100 + "%"; return bar; }));
      const node = button("", "column", () => { status.textContent = say(point); point.onClick?.(); }, { "aria-label": say(point) });
      node.append(stack, el("span", { className: "column-label" }, monthName(point.month)));
      for (const name of ["pointerenter", "focus"]) node.addEventListener(name, () => { status.textContent = say(point); });
      return node;
    })), status);
}
export function table(heads, rows, className = "") {
  return el("div", { className: "table-wrap", tabIndex: 0, role: "region", "aria-label": "Таблица, прокручивается вбок" }, el("table", { className: "data " + className }, el("thead", {}, el("tr", {}, heads.map(head => el("th", { scope: "col" }, head)))), el("tbody", {}, rows.map(cells => el("tr", {}, cells.map((cell, index) => index ? el("td", {}, cell) : el("th", { scope: "row" }, cell)))))));
}
/** Длинный список открывается порциями. Сколько открыто, помним до ухода из кабинета. */
const opened = {};
export function portion(app, key, list, size = 25) {
  const count = opened[key] ?? size;
  return [list.slice(0, count), list.length > count ? button("Показать ещё " + Math.min(size, list.length - count) + " из " + (list.length - count), "secondary more", () => { opened[key] = count + size; app.render(); }, { id: "more-" + key }) : null];
}
export const empty = (text, ...actions) => el("div", { className: "nothing" }, el("p", {}, text), actions);

/** Печать одной страницы: всё остальное скрыто стилями. */
export function printPage(title, ...body) {
  const page = document.getElementById("print");
  fill(page, body);
  const before = document.title;
  document.title = title;
  window.print();
  document.title = before;
}
