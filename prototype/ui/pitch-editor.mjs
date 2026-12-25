// Редактор презентации. Всё о слайдах он берёт из описания шаблона, поэтому о конкретных шаблонах здесь ни слова.
import { pitchTemplates } from "../core/pitch-templates/index.mjs?v=20261225l";
import { draftPitch, layoutSlide, buildPitch } from "../core/pitch.mjs?v=20261225l";
import { emptyChart, readChart, formatValues, chartTypes, MAX_ROWS, MAX_SERIES } from "../core/chart.mjs?v=20261225l";
import { sameTitle } from "../core/application.mjs?v=20261225l";

const STORE_KEY = "odna-zayavka:pitch";
const VERSION = "20261225l";
const allFields = pitchTemplates.flatMap(template => template.slides.flatMap(slide => slide.fields));
const privateKeys = new Set(allFields.filter(field => field.private).map(field => field.key));
const labelOf = key => allFields.find(field => field.key === key)?.label ?? key;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name in node) node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}
const button = (text, className, onClick, props = {}) => {
  const node = el("button", { type: "button", className, ...props }, text);
  node.addEventListener("click", onClick);
  return node;
};
const plural = (count, one, few, many) => count + " " + ({ one, few }[new Intl.PluralRules("ru").select(count)] ?? many);

/* Черновики: правки и графики по названию проекта, только в этом браузере */

function readStore() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE_KEY));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch { return {}; }
}
const storeKey = name => name.replace(/\s+/gu, " ").trim().toLowerCase();

const isText = value => typeof value === "string";
const isChart = chart => chart && Object.hasOwn(chartTypes, chart.type) && isText(chart.title) && isText(chart.unit) &&
  Array.isArray(chart.series) && chart.series.length >= 1 && chart.series.length <= MAX_SERIES && chart.series.every(isText) &&
  Array.isArray(chart.rows) && chart.rows.length <= MAX_ROWS && chart.rows.every(row => row && isText(row.label) && Array.isArray(row.values) && row.values.length === chart.series.length && row.values.every(isText));

function readDraft(name) {
  const saved = name && readStore()[storeKey(name)];
  if (!saved) return null;
  const entries = (value, check) => Object.fromEntries(Object.entries(value ?? {}).filter(([, item]) => check(item)));
  return {
    template: pitchTemplates.find(({ id }) => id === saved.template) ?? pitchTemplates[0],
    edits: entries(saved.edits, edit => edit && isText(edit.text) && isText(edit.base)),
    charts: entries(saved.charts, isChart)
  };
}

export function forgetPitch(name) {
  const store = readStore();
  delete store[storeKey(name)];
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* хранилище недоступно */ }
}

/* Превью: то же описание слайда, что уходит в файл */

const imageUrl = (template, key) => new URL("./pitch/" + template.images[key] + "?v=" + VERSION, import.meta.url).href;

function placed(node, [x, y, width, height]) {
  Object.assign(node.style, { left: x / 9.6 + "%", top: y / 5.4 + "%", width: width / 9.6 + "%", height: height / 5.4 + "%" });
  return node;
}

function textNode({ box, style, anchor = "t" }, text, size, gap = 0, className = "") {
  const node = placed(el("div", { className: "slide-text anchor-" + anchor + className }), box);
  Object.assign(node.style, { fontFamily: style.font + ", sans-serif", fontWeight: style.bold ? 700 : 400, color: "#" + style.color, fontSize: size / 9.6 + "cqw" });
  text.split("\n").forEach((line, index) => {
    const row = el("p", {}, line || "\u00a0");
    if (index) row.style.marginTop = gap + "em";
    node.append(row);
  });
  return node;
}

const SVG = "http://www.w3.org/2000/svg";
function svg(tag, props = {}, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function chartNode(data, style, box) {
  const [, , width, height] = box;
  const root = svg("svg", { viewBox: `0 0 ${width} ${height}`, class: "slide-chart" });
  const say = formatValues(data);
  const text = (x, y, value, props = {}) => root.append(svg("text", { x, y, "text-anchor": "middle", "font-family": style.font, "font-size": 12, fill: "#" + style.ink, ...props }, value));
  const values = data.series.flatMap(series => series.values);
  const isLine = data.type === "line";
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values) || (low < 0 ? 0 : 1);
  const [top, bottom] = [48, height - (data.series.length > 1 ? 50 : 28) - (low < 0 ? 16 : 0)];
  const left = isLine ? 60 : 12;
  const y = value => bottom - (value - low) / (high - low) * (bottom - top);
  const step = (width - left - 12) / data.labels.length;
  text(width / 2, 18, data.title, { "font-size": 14, "font-weight": 700 });
  if (isLine) for (const part of [0, 0.5, 1]) {
    const value = low + (high - low) * part;
    root.append(svg("line", { x1: left, x2: width - 12, y1: y(value), y2: y(value), stroke: "#" + style.grid }));
  }
  root.append(svg("line", { x1: left, x2: width - 12, y1: y(0), y2: y(0), stroke: "#" + style.grid }));
  data.series.forEach(({ values }, s) => {
    const color = "#" + style.colors[s];
    const center = i => left + step * (i + 0.5);
    if (isLine) {
      root.append(svg("polyline", { points: values.map((value, i) => center(i) + "," + y(value)).join(" "), fill: "none", stroke: color, "stroke-width": 2.5, "stroke-linejoin": "round" }));
      values.forEach((value, i) => { root.append(svg("circle", { cx: center(i), cy: y(value), r: 4, fill: color })); text(center(i), y(value) - 9, say(value)); });
    } else {
      const bar = step / (data.series.length + 0.7);
      values.forEach((value, i) => {
        const x = left + step * i + bar * (0.35 + s);
        root.append(svg("rect", { x, y: Math.min(y(0), y(value)), width: bar, height: Math.abs(y(value) - y(0)), fill: color }));
        text(x + bar / 2, value < 0 ? y(value) + 14 : y(value) - 6, say(value));
      });
    }
  });
  const room = Math.max(3, Math.floor(step / 6.6));
  data.labels.forEach((label, i) => text(left + step * (i + 0.5), bottom + (low < 0 ? 32 : 18), label.length > room ? label.slice(0, room - 1) + "…" : label));
  if (data.series.length > 1) data.series.forEach(({ name }, s) => {
    const x = width / 2 + (s - (data.series.length - 1) / 2) * 130;
    root.append(svg("rect", { x: x - 52, y: height - 15, width: 9, height: 9, fill: "#" + style.colors[s] }));
    text(x - 38, height - 6, name.length > 15 ? name.slice(0, 14) + "…" : name, { "text-anchor": "start" });
  });
  return placed(root, box);
}

function slideNode(template, slide, texts, chart, { hints = false } = {}) {
  const view = layoutSlide(slide, texts, chart);
  const node = el("div", { className: "slide" });
  if (slide.image) node.style.backgroundImage = `url("${imageUrl(template, slide.image)}")`;
  else node.style.backgroundColor = "#" + slide.fill;
  for (const item of slide.decor ?? []) {
    if (item.text) { node.append(textNode(item, item.text, item.style.size)); continue; }
    const figure = placed(el("i", { className: "slide-" + item.type }), item.box);
    Object.assign(figure.style, { backgroundColor: item.fill ? "#" + item.fill : "", borderColor: item.line ? "#" + item.line : "transparent", rotate: (item.rotate ?? 0) + "deg" });
    node.append(figure);
  }
  if (slide.heading) node.append(textNode(slide.heading, slide.heading.text, slide.heading.style.size));
  for (const label of slide.labels ?? []) node.append(textNode(label, label.text, label.style.size));
  for (const field of view.fields) {
    if (!field.text && (!hints || field.hidden)) continue;
    const text = textNode(field, field.text || field.hint, field.text ? field.size : Math.min(16, field.sizes[0]), field.gap, field.text ? "" : " is-hint");
    text.dataset.key = field.key;
    node.append(text);
  }
  if (view.chartBox) node.append(chartNode(chart, template.chartStyle, view.chartBox));
  return node;
}

/* Редактор */

/**
 * source(): { facts, parts, economy, calc } — подтверждённые факты; economy и calc только после «Добавить расчёт».
 * canStore(): false для вымышленного примера, его черновик в браузер не пишем.
 */
export function mountPitchEditor(root, { source, canStore, openEconomy }) {
  let state = null;     // { template, edits: { ключ: { text, base } }, charts: { id слайда: таблица }, slide }
  let draft = {};
  root.innerHTML = `
<section class="pitch-pick" aria-labelledby="pitch-pick-title">
  <h2 id="pitch-pick-title">Шаблон</h2>
  <div class="pitch-templates" role="group" aria-labelledby="pitch-pick-title"></div>
  <p class="hint" id="pitch-switch" role="status"></p>
</section>
<div class="pitch-desk">
  <nav class="pitch-list" aria-label="Слайды"></nav>
  <div class="pitch-main">
    <div class="pitch-preview"></div>
    <p class="small pitch-note"></p>
    <div class="pitch-fields"></div>
    <section class="pitch-chart" aria-label="График"></section>
  </div>
</div>
<div class="pitch-foot">
  <div><p id="pitch-summary" role="status"></p><p class="small" id="pitch-saved"></p></div>
  <button type="button" class="primary" id="download-pitch">Скачать .pptx</button>
  <p class="hint" id="pitch-message" role="status"></p>
</div>`;
  const find = selector => root.querySelector(selector);

  const slideNow = () => state.template.slides.find(({ id }) => id === state.slide) ?? state.template.slides[0];
  const textOf = key => state.edits[key]?.text ?? draft[key]?.text ?? "";
  const texts = template => Object.fromEntries(template.slides.flatMap(slide => slide.fields.map(({ key }) => [key, textOf(key)])));
  const chartOf = slide => (slide.chart ? readChart(state.charts[slide.id]).data : null);
  const isGap = ({ key }) => !textOf(key).trim() || (!state.edits[key] && Boolean(draft[key]?.thin));

  function save() {
    const name = source().facts.name ?? "";
    if (!name.trim() || !canStore()) {
      find("#pitch-saved").textContent = canStore() ? "Впишите название проекта на «Сверке», и черновик сохранится в этом браузере." : "Это пример, его черновик не сохраняется.";
      return;
    }
    const store = readStore();
    store[storeKey(name)] = { template: state.template.id, edits: Object.fromEntries(Object.entries(state.edits).filter(([key]) => !privateKeys.has(key))), charts: state.charts };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      find("#pitch-saved").textContent = "Черновик сохранён в этом браузере.";
    } catch {
      find("#pitch-saved").textContent = "Браузер запретил хранилище. Правки живут, пока открыта вкладка.";
    }
  }

  function edit(key, text) {
    const base = draft[key]?.text ?? "";
    if (text === base) delete state.edits[key];
    else state.edits[key] = { text, base };
    find("#pitch-message").textContent = "";
    save();
    renderPreview();
    renderList();
    renderSummary();
  }

  function renderTemplates() {
    find(".pitch-templates").replaceChildren(...pitchTemplates.map(template => button("", "pitch-template", () => switchTo(template), { "aria-pressed": String(template === state.template) })));
    [...find(".pitch-templates").children].forEach((card, index) => {
      const template = pitchTemplates[index];
      const cover = slideNode(template, template.slides[0], texts(template), null);
      cover.setAttribute("aria-hidden", "true");
      card.append(cover, el("span", { className: "pitch-template-text" },
        el("b", {}, template.title), el("span", {}, template.about),
        el("span", { className: "small" }, plural(template.slides.length, "слайд", "слайда", "слайдов") + ": " + template.slides.map(({ title }) => title.charAt(0).toLowerCase() + title.slice(1)).join(", "))));
    });
  }

  // Поля и слайды с общим ключом видны в обоих шаблонах. Остальное лежит в черновике и вернётся вместе со своим шаблоном.
  function switchTo(template) {
    if (template === state.template) return;
    const from = state.template;
    const keysOf = ({ slides }) => new Set(slides.flatMap(slide => slide.fields.map(({ key }) => key)));
    const [before, after] = [keysOf(from), keysOf(template)];
    const edited = Object.keys(state.edits).filter(key => before.has(key));
    const moved = edited.filter(key => after.has(key));
    const kept = edited.filter(key => !after.has(key)).map(labelledIn(from));
    const chartSlides = from.slides.filter(slide => state.charts[slide.id]);
    const keptCharts = chartSlides.filter(slide => !template.slides.some(({ id, chart }) => id === slide.id && chart)).map(({ title }) => "график «" + title + "»");
    const wanted = slideNow().id;
    state.template = template;
    state.slide = template.slides.some(({ id }) => id === wanted) ? wanted : template.slides[0].id;
    const parts = [];
    if (moved.length) parts.push("Перенесли правки: " + moved.map(labelledIn(template)).join(", ") + ".");
    if (kept.length || keptCharts.length) parts.push("Здесь нет такого места, осталось в «" + from.title + "»: " + [...kept, ...keptCharts].join(", ") + ".");
    save();
    render();
    find("#pitch-switch").textContent = parts.join(" ");
    find('.pitch-template[aria-pressed="true"]').focus({ preventScroll: true });
  }
  const labelledIn = template => key => {
    const slide = template.slides.find(({ fields }) => fields.some(field => field.key === key));
    return "«" + (slide?.fields.length === 1 ? slide.title : labelOf(key)) + "»";
  };

  function renderList() {
    const focused = find(".pitch-list").contains(document.activeElement);
    const current = slideNow();
    find(".pitch-list").replaceChildren(...state.template.slides.map((slide, index) => {
      const gaps = slide.fields.filter(isGap).length;
      const chart = slide.chart && state.charts[slide.id];
      const status = gaps === slide.fields.length ? "Пусто" : gaps ? "Дописать" : "";
      const item = button("", "pitch-item", () => { state.slide = slide.id; render(); });
      if (slide === current) item.setAttribute("aria-current", "true");
      item.append(el("span", { className: "pitch-number" }, String(index + 1)), el("span", {}, slide.title),
        el("span", { className: "pitch-item-status" }, [status, chart ? "график" : ""].filter(Boolean).join(", ")));
      return item;
    }));
    const active = find('.pitch-item[aria-current]');
    if (focused) active.focus({ preventScroll: true });
    // На телефоне список прокручивается вбок, открытый слайд должен быть виден.
    const list = find(".pitch-list");
    list.scrollLeft = active.offsetLeft - list.offsetLeft - 20;
  }

  function renderPreview() {
    const slide = slideNow();
    const node = slideNode(state.template, slide, texts(state.template), chartOf(slide), { hints: true });
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", "Превью слайда «" + slide.title + "»");
    node.addEventListener("click", event => {
      const key = event.target.closest("[data-key]")?.dataset.key;
      if (key) find("#pitch-" + key).focus();
    });
    find(".pitch-preview").replaceChildren(node);
    const view = layoutSlide(slide, texts(state.template), chartOf(slide));
    find(".pitch-note").textContent = view.fields.some(({ text, hidden }) => !text && !hidden)
      ? "Курсивом показаны подсказки. В показе их не видно, в PowerPoint они ждут текст." : "";
    for (const field of view.fields) {
      const status = find("#pitch-status-" + field.key);
      if (!status) continue;
      status.textContent = isGap(field) ? "Нужно дописать" : field.fits ? "" : "Не поместится, сократите";
      find("#pitch-reset-" + field.key).hidden = !state.edits[field.key];
    }
  }

  function renderFields() {
    find(".pitch-fields").replaceChildren(...slideNow().fields.map(({ key, label, hint }) => {
      const area = el("textarea", { id: "pitch-" + key, rows: 1, value: textOf(key), autocomplete: "off" });
      area.setAttribute("aria-describedby", "pitch-hint-" + key);
      const grow = () => { area.style.height = "auto"; area.style.height = area.scrollHeight + 2 + "px"; };
      area.addEventListener("input", () => { grow(); edit(key, area.value); });
      const base = draft[key]?.text ?? "";
      const stale = state.edits[key] && state.edits[key].base !== base;
      const reset = button(base ? "Вернуть текст из фактов" : "Очистить", "text-btn", () => { delete state.edits[key]; save(); render(); find("#pitch-" + key).focus({ preventScroll: true }); }, { id: "pitch-reset-" + key });
      const row = el("div", { className: "pitch-row" },
        el("div", { className: "pitch-row-head" }, el("label", { htmlFor: area.id }, label), el("span", { className: "pitch-status", id: "pitch-status-" + key })),
        el("p", { className: "small", id: "pitch-hint-" + key }, (stale ? "Факт на «Сверке» изменился после вашей правки. " : "") + (draft[key]?.note || hint)),
        area, reset);
      queueMicrotask(grow);
      return row;
    }));
  }

  /* График */

  function changeChart(change, rebuild = false) {
    change(state.charts[slideNow().id]);
    find("#pitch-message").textContent = "";
    save();
    renderPreview();
    renderList();
    renderSummary();
    if (rebuild) renderChart();
    else renderChartStatus();
  }

  function renderChartStatus() {
    const chart = state.charts[slideNow().id];
    const { problem } = readChart(chart);
    find("#chart-status").textContent = problem ? problem + " Пока график не готов, в файл он не попадёт." : "График готов. В PowerPoint числа можно менять: «Конструктор диаграмм» → «Изменить данные».";
    find("#chart-status").classList.toggle("is-ready", !problem);
    const { calc } = source();
    find("#chart-calc-note").textContent = chart.calc && JSON.stringify(calc) !== chart.calc
      ? "Расчёт с тех пор изменился или убран, здесь остались прежние цифры." : "";
  }

  // Второе нажатие подтверждает: введённые числа вернуть будет неоткуда.
  const confirmed = (node, question) => {
    if (node.dataset.asked) return true;
    node.dataset.asked = "1";
    node.textContent = question;
    return false;
  };

  function renderChart() {
    const slide = slideNow();
    const box = find(".pitch-chart");
    const { calc } = source();
    box.hidden = !slide.chart;
    if (!slide.chart) return;
    const chart = state.charts[slide.id];
    const title = el("h3", {}, "График");
    if (!chart) {
      box.replaceChildren(title, el("p", { className: "small" }, "Столбцы для сравнения или линия для динамики, по вашим числам."),
        button("Добавить график", "btn-compact", () => { state.charts[slide.id] = emptyChart(); changeChart(() => {}, true); find("#chart-title").focus(); }, { id: "chart-add" }));
      return;
    }
    const field = (id, label, value, placeholder, change) => {
      const input = el("input", { type: "text", id, value, placeholder, autocomplete: "off" });
      input.addEventListener("input", () => changeChart(chart => change(chart, input.value)));
      return el("label", { className: "chart-field" }, label, input);
    };
    const types = el("fieldset", { className: "segments recipient" }, el("legend", {}, "Тип графика"), ...Object.entries(chartTypes).map(([type, name]) => {
      const radio = el("input", { type: "radio", name: "chart-type", value: type, checked: chart.type === type });
      radio.addEventListener("change", () => changeChart(chart => { chart.type = type; }));
      return el("label", {}, radio, " " + name);
    }));
    const cell = (label, value, placeholder, change, numeric = false) => {
      const input = el("input", { type: "text", value, placeholder, autocomplete: "off", "aria-label": label });
      if (numeric) input.inputMode = "decimal";
      input.addEventListener("input", () => changeChart(chart => { change(chart, input.value); chart.calc = null; }));
      return el("td", {}, input);
    };
    const single = chart.series.length === 1;
    const table = el("table", { className: "chart-table" },
      el("caption", {}, "Числа пишите без единиц: 1 200,5"),
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Подпись"),
        ...chart.series.map((name, s) => {
          if (single) return el("th", { scope: "col" }, "Число");
          const input = el("input", { type: "text", value: name, placeholder: "Что в столбце", autocomplete: "off", "aria-label": "Название столбца " + (s + 1) });
          input.addEventListener("input", () => changeChart(chart => { chart.series[s] = input.value; }));
          return el("th", { scope: "col" }, input);
        }), el("th", {}, el("span", { className: "visually-hidden" }, "Действия")))),
      el("tbody", {}, ...chart.rows.map((row, r) => el("tr", {},
        cell("Подпись, строка " + (r + 1), row.label, r ? "" : "Октябрь", (chart, value) => { chart.rows[r].label = value; }),
        ...row.values.map((value, s) => cell("Число, строка " + (r + 1) + (single ? "" : ", столбец " + (s + 1)), value, "", (chart, value) => { chart.rows[r].values[s] = value; }, true)),
        el("td", {}, button("×", "chart-remove", () => changeChart(chart => { chart.rows.splice(r, 1); chart.calc = null; }, true), { "aria-label": "Убрать строку " + (r + 1), disabled: chart.rows.length <= 2 }))))));

    const places = state.template.slides.filter(item => item.chart && (item === slide || !state.charts[item.id]));
    const select = el("select", { id: "chart-slide" }, ...places.map(item => el("option", { value: item.id }, (state.template.slides.indexOf(item) + 1) + ". " + item.title)));
    select.value = slide.id;
    select.addEventListener("change", () => {
      state.charts[select.value] = chart;
      delete state.charts[slide.id];
      state.slide = select.value;
      save();
      render();
      find("#chart-slide").focus({ preventScroll: true });
    });
    const isBlank = chart.rows.every(({ label, values }) => !label.trim() && values.every(value => !value.trim()));
    const fromCalc = button("Взять цифры из калькулятора", "btn-compact", () => {
      if (!isBlank && !confirmed(fromCalc, "Заменить числа в таблице?")) return;
      changeChart(chart => {
        const number = value => String(Math.round(value * 100) / 100).replace(".", ",").replace("-", "−");
        Object.assign(chart, { type: "bar", title: "Выручка и расходы за месяц, прогноз", unit: "₽", series: [""], calc: JSON.stringify(calc),
          rows: [{ label: "Выручка", values: [number(calc.revenue)] }, { label: "Расходы до налогов", values: [number(calc.expenses)] }] });
      }, true);
    }, { id: "chart-calc", disabled: !calc });
    const remove = button("Убрать график", "text-btn", () => {
      if (!isBlank && !confirmed(remove, "Точно убрать график?")) return;
      delete state.charts[slide.id];
      save();
      render();
      find("#chart-add").focus({ preventScroll: true });
    });

    box.replaceChildren(title, types,
      el("div", { className: "chart-fields" },
        field("chart-title", "Название", chart.title, "Выручка по месяцам", (chart, value) => { chart.title = value; }),
        field("chart-unit", "Единицы", chart.unit, "тыс. ₽", (chart, value) => { chart.unit = value; }),
        el("label", { className: "chart-field" }, "На каком слайде", select)),
      el("div", { className: "chart-scroll" }, table),
      el("div", { className: "chart-actions" },
        button("Добавить строку", "btn-compact", () => changeChart(chart => chart.rows.push({ label: "", values: chart.series.map(() => "") }), true), { disabled: chart.rows.length >= MAX_ROWS }),
        button("Добавить столбец", "btn-compact", () => changeChart(chart => { chart.series.push(""); chart.rows.forEach(row => row.values.push("")); chart.calc = null; }, true), { disabled: chart.series.length >= MAX_SERIES }),
        ...(single ? [] : [button("Убрать последний столбец", "text-btn", event => {
          const last = chart.series.length - 1;
          if (chart.rows.some(row => row.values[last].trim()) && !confirmed(event.currentTarget, "Точно убрать столбец?")) return;
          changeChart(chart => { chart.series.pop(); chart.rows.forEach(row => row.values.pop()); chart.calc = null; }, true);
        })]), fromCalc, remove),
      ...(calc ? [] : [el("p", { className: "small" }, "Калькулятор: впишите свои цифры и нажмите «Добавить расчёт». ", button("Открыть калькулятор", "text-btn", openEconomy))]),
      el("p", { className: "small", id: "chart-calc-note" }), el("p", { className: "chart-status", id: "chart-status", role: "status" }));
    renderChartStatus();
  }

  /* Итог и выгрузка */

  // Графики, которые автор начал, но они ещё не готовы.
  const brokenCharts = () => state.template.slides.filter(slide => slide.chart && state.charts[slide.id] && !chartOf(slide));

  function renderSummary() {
    const fields = state.template.slides.flatMap(({ fields }) => fields);
    const gaps = fields.filter(isGap).length;
    const long = state.template.slides.flatMap(slide => layoutSlide(slide, texts(state.template), chartOf(slide)).fields.filter(({ fits }) => !fits).map(() => "«" + slide.title + "»"));
    const parts = [gaps ? "Заполнено " + (fields.length - gaps) + " из " + plural(fields.length, "поля", "полей", "полей") + ", пустые места останутся с подсказкой." : "Все поля заполнены, проверьте тексты."];
    if (long.length) parts.push("Не помещается текст: " + [...new Set(long)].join(", ") + ".");
    const broken = brokenCharts();
    if (broken.length) parts.push("График не готов и не попадёт в файл: " + broken.map(({ title }) => "«" + title + "»").join(", ") + ".");
    find("#pitch-summary").textContent = parts.join(" ");
    find("#download-pitch").textContent = gaps || broken.length ? "Скачать как есть" : "Скачать .pptx";
  }

  async function download() {
    const { template } = state;
    const run = find("#download-pitch");
    const message = find("#pitch-message");
    run.disabled = true;
    try {
      const images = Object.fromEntries(await Promise.all(Object.keys(template.images).map(async key => {
        const response = await fetch(imageUrl(template, key));
        if (!response.ok) throw new Error(key);
        return [key, new Uint8Array(await response.arrayBuffer())];
      })));
      const charts = Object.fromEntries(template.slides.map(slide => [slide.id, chartOf(slide)]).filter(([, data]) => data));
      const file = new Blob([buildPitch(template, texts(template), { images, charts })], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
      const name = textOf("name").replace(/[\\/:*?"<>|\s]+/gu, " ").trim().slice(0, 80) || "Проект";
      const link = el("a", { href: URL.createObjectURL(file), download: name + ", " + template.fileName + ".pptx" });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      message.textContent = "Файл собран. Если он не скачался, откройте страницу в Chrome или Safari.";
    } catch (error) {
      console.error(error);
      message.textContent = "Не удалось собрать файл. Проверьте интернет и нажмите ещё раз.";
    } finally {
      run.disabled = false;
    }
  }
  find("#download-pitch").addEventListener("click", download);

  function render() {
    find("#pitch-message").textContent = "";
    find("#pitch-switch").textContent = "";
    renderTemplates();
    renderFields();
    renderList();
    renderPreview();
    renderChart();
    renderSummary();
  }

  return {
    // Факты могли измениться на «Сверке»: неправленые поля берут новое, правки остаются.
    open() {
      const { facts, parts, economy } = source();
      draft = draftPitch(facts, { parts, economy });
      const name = facts.name ?? "";
      if (!state) {
        const saved = canStore() ? readDraft(name) : null;
        state = { template: pitchTemplates[0], edits: {}, charts: {}, ...saved };
        state.slide = state.template.slides[0].id;
        find("#pitch-saved").textContent = saved ? "Открыт черновик из этого браузера." : canStore() ? "" : "Это пример, его черновик не сохраняется.";
      }
      // Старые черновики могли унаследовать название вместо ответа.
      for (const [key, { text }] of Object.entries(state.edits)) {
        if (key !== "name" && key !== "about" && name && sameTitle(text, name)) delete state.edits[key];
      }
      render();
    },
    reset() { state = null; }
  };
}
