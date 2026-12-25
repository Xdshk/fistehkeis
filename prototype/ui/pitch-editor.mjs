// Редактор презентации. Всё о слайдах он берёт из описания шаблона, поэтому о конкретных шаблонах здесь ни слова.
import { pitchTemplates } from "../core/pitch-templates/index.mjs?v=20261226a";
import { autoBlock } from "../core/auto-block.mjs?v=20261226a";
import { draftPitch, buildPitch } from "../core/pitch.mjs?v=20261226a";
import { blockTypes, readyBlock, editBlock, startCards, startTable, newCard, sizeKey, MAX_CARDS, MAX_TABLE } from "../core/scene.mjs?v=20261226a";
import { plain } from "../core/text-fit.mjs?v=20261226a";
import { arrangeSlides, emptyLayout, placeKey, unitOf, unitBox, tones, MAX_EXTRAS } from "../core/arrange.mjs?v=20261226a";
import { mountCanvas } from "./slide-canvas.mjs?v=20261226a";
import { slideNode, sceneOf, moveSlide, readRich, writeRich, imageUrl } from "./slide-view.mjs?v=20261226a";
import { emptyChart, readChart, chartTypes, chartHints, hasAxes, parseTable, MAX_ROWS, MAX_SERIES } from "../core/chart.mjs?v=20261226a";
import { sameTitle } from "../core/application.mjs?v=20261226a";

const STORE_KEY = "odna-zayavka:pitch";
const allFields = pitchTemplates.flatMap(template => template.slides.flatMap(slide => slide.fields));
const privateKeys = new Set(allFields.filter(field => field.private).map(field => field.key));
const labelOf = key => allFields.find(field => field.key === key)?.label ?? key;

// Мини-рисунки видов графика.
const icon = body => `<svg viewBox="0 0 64 36" aria-hidden="true">${body}</svg>`;
const chartIcons = {
  bar: icon('<path class="soft" d="M10 20h8v14h-8zM28 14h8v20h-8z"/><path d="M46 5h8v29h-8z"/>'),
  hbar: icon('<path d="M6 4h50v7H6z"/><path class="soft" d="M6 15h33v7H6zM6 26h19v7H6z"/>'),
  line: icon('<path class="wash" d="M6 26l17-9 17 4 18-15v28H6z"/><path class="stroke" d="M6 26l17-9 17 4 18-15"/><circle cx="58" cy="6" r="3.5"/>'),
  stack: icon('<path d="M10 22h8v12h-8zM28 18h8v16h-8zM46 14h8v20h-8z"/><path class="soft" d="M10 13h8v8h-8zM28 8h8v9h-8zM46 3h8v10h-8z"/>'),
  pie: icon('<path class="soft" d="M32 18V3a15 15 0 1 0 14.3 19.5z"/><path d="M34 16V2a15 15 0 0 1 13.6 18.6z"/>'),
  funnel: icon('<path class="soft" d="M6 3h52v8H6z"/><path class="soft" d="M17 14h30v8H17z"/><path d="M27 25h10v8H27z"/>')
};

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

const isCard = card => card && ["label", "value", "text"].every(part => isText(card[part]));
const isBlock = block => block && Object.hasOwn(blockTypes, block.type) &&
  (!block.cards || (Array.isArray(block.cards.items) && block.cards.items.length > 0 && block.cards.items.length <= MAX_CARDS && block.cards.items.every(isCard))) &&
  (!block.table || (Array.isArray(block.table.rows) && block.table.rows.length > 1 && block.table.rows.every(row => Array.isArray(row) && row.length === block.table.rows[0].length && row.length > 1 && row.every(isText)))) &&
  (!block.chart || isChart(block.chart)) &&
  (!block.image || isPicture(block.image)) &&
  (block.type === "text" || block.type === "chart" || block.type === "image" || Boolean(block[block.type]));

const isBox = box => Array.isArray(box) && box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0;
const isPicture = image => isText(image.src) && image.src.startsWith("data:image/jpeg;base64,") && image.width > 0 && image.height > 0;
const isExtra = item => item && /^\w+$/u.test(item.id) && isBox(item.box) && (item.type === "image" ? isPicture(item) : isText(item.text) && (item.type === "text" || (item.type === "plate" && Object.hasOwn(tones, item.tone))));

function readDraft(name) {
  const saved = name && readStore()[storeKey(name)];
  if (!saved) return null;
  const entries = (value, check) => Object.fromEntries(Object.entries(value ?? {}).filter(([, item]) => check(item)));
  // Прежние черновики хранили только графики.
  const old = Object.fromEntries(Object.entries(entries(saved.charts, isChart)).map(([id, chart]) => [id, { type: "chart", chart }]));
  return {
    base: pitchTemplates.find(({ id }) => id === saved.template) ?? pitchTemplates[0],
    edits: entries(saved.edits, edit => edit && isText(edit.text) && isText(edit.base)),
    blocks: { ...old, ...entries(saved.blocks, isBlock) },
    sizes: entries(saved.sizes, size => size >= 8 && size <= 80),
    layout: {
      moves: entries(saved.layout?.moves, isBox),
      hidden: entries(saved.layout?.hidden, value => value === true),
      aligns: entries(saved.layout?.aligns, value => value === "ctr" || value === "r"),
      extras: Object.fromEntries(Object.entries(entries(saved.layout?.extras, Array.isArray)).map(([key, list]) => [key, list.filter(isExtra).slice(0, MAX_EXTRAS)]))
    },
    orders: entries(saved.orders, order => Array.isArray(order) && order.length > 0 && order.every(isText))
  };
}

export function forgetPitch(name) {
  const store = readStore();
  delete store[storeKey(name)];
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* хранилище недоступно */ }
}

/* Редактор */

/**
 * source(): { facts, economy, calc } — подтверждённые факты; economy и calc только после «Добавить расчёт».
 * canStore(): false для вымышленного примера, его черновик в браузер не пишем.
 */
export function mountPitchEditor(root, { source, canStore, openEconomy }) {
  let state = null;     // { base: шаблон, template: он же со слайдами автора, edits: { ключ: { text, base } }, blocks: { id слайда: блок }, sizes, layout, orders: { шаблон: [id слайдов] }, slide }
  let draft = {};
  root.innerHTML = `
<section class="pitch-pick" aria-labelledby="pitch-pick-title">
  <h2 id="pitch-pick-title">Шаблон</h2>
  <div class="pitch-templates" role="group" aria-labelledby="pitch-pick-title"></div>
  <p class="hint" id="pitch-switch" role="status"></p>
</section>
<div class="pitch-desk">
  <div class="pitch-side">
    <nav class="pitch-list" aria-label="Слайды"></nav>
    <div class="pitch-order">
      <button type="button" class="btn-compact" data-slide="add">Добавить слайд</button>
      <button type="button" class="btn-compact" data-slide="copy">Копия</button>
      <button type="button" class="btn-compact" data-slide="up" aria-label="Поднять слайд">↑</button>
      <button type="button" class="btn-compact" data-slide="down" aria-label="Опустить слайд">↓</button>
      <button type="button" class="text-btn" data-slide="remove">Убрать слайд</button>
      <button type="button" class="text-btn" data-slide="restore" hidden>Вернуть убранные</button>
    </div>
  </div>
  <div class="pitch-main">
    <div class="pitch-tools" role="toolbar" aria-label="Правка слайда">
      <span class="tool-group">
        <button type="button" data-tool="undo" aria-label="Отменить" title="Отменить, Ctrl+Z">↶</button>
        <button type="button" data-tool="redo" aria-label="Повторить" title="Повторить, Ctrl+Shift+Z">↷</button>
      </span>
      <span class="tool-group">
        <button type="button" data-tool="add-text">+ Текст</button>
        <button type="button" data-tool="add-plate">+ Плашка</button>
        <button type="button" data-tool="add-image">+ Картинка</button>
        <input type="file" id="pitch-image" accept="image/png,image/jpeg,image/webp" hidden>
      </span>
      <span class="tool-group">
      <button type="button" data-tool="bold" title="Жирный"><b>Ж</b><span class="visually-hidden">Жирный</span></button>
      <button type="button" data-tool="accent"><i class="tool-dot"></i>Цвет</button>
      <button type="button" data-tool="list">• Список</button>
      <span class="tool-sizes"><button type="button" data-tool="smaller" aria-label="Уменьшить текст">A−</button><output aria-label="Размер текста"></output><button type="button" data-tool="bigger" aria-label="Увеличить текст">A+</button></span>
      <button type="button" data-tool="align" title="Выравнивание текста">Слева</button>
      </span>
      <button type="button" data-tool="center" hidden title="Поставить по центру слайда">В центр</button>
      <button type="button" data-tool="auto" hidden>Авторазмер</button>
      <button type="button" data-tool="tone" hidden></button>
      <button type="button" data-tool="home" hidden>Вернуть на место</button>
      <button type="button" data-tool="remove" hidden>Убрать</button>
      <button type="button" data-tool="reset" hidden></button>
    </div>
    <div class="pitch-preview"></div>
    <p class="small pitch-note"></p>
    <p class="pitch-status" id="pitch-fit" role="status"></p>
    <button type="button" class="text-btn" id="pitch-relayout" hidden>Вернуть раскладку слайда как в шаблоне</button>
    <section class="pitch-block" aria-label="Содержимое слайда"></section>
    <section class="pitch-chart" aria-label="График"></section>
    <details class="pitch-texts"><summary>Все тексты слайда списком</summary><div class="pitch-fields"></div></details>
  </div>
</div>
<section class="pitch-ready" id="pitch-ready" aria-labelledby="pitch-ready-title" tabindex="-1">
  <h2 id="pitch-ready-title"></h2>
  <p class="small" id="pitch-ready-about"></p>
  <ul class="ready-list"></ul>
</section>
<dialog class="pitch-show" aria-label="Показ презентации">
  <div class="show-slide"></div>
  <div class="show-bar"><button type="button" class="btn-compact" data-show="prev">Назад</button><span id="show-count" role="status"></span><button type="button" class="btn-compact" data-show="next">Дальше</button><button type="button" class="btn-compact" data-show="close">Закрыть</button></div>
</dialog>
<div class="pitch-foot">
  <div><p id="pitch-summary" role="status"></p><p class="small"><span id="pitch-saved"></span> <button type="button" class="text-btn" id="pitch-gaps" hidden>Что дописать</button></p></div>
  <button type="button" class="secondary" id="pitch-play">Показать</button>
  <button type="button" class="primary" id="download-pitch">Скачать .pptx</button>
  <p class="hint" id="pitch-message" role="status"></p>
</div>`;
  const find = selector => root.querySelector(selector);

  const slideNow = () => state.template.slides.find(({ id }) => id === state.slide) ?? state.template.slides[0];
  // Ровный ответ сам становится блоком (core/auto-block.mjs). auto в блоке автора: текст факта, из которого блок вырос.
  const autoOf = slide => (slide?.area && draft[slide.id]?.block && !state.edits[slide.id] ? draft[slide.id].block : null);
  const blockOf = slide => state.blocks[slide.id] ?? autoOf(slide) ?? undefined;
  const isStale = slide => slide.area && isText(state.blocks[slide.id]?.auto) && state.blocks[slide.id].auto !== draft[slide.id]?.text;
  // Что стоит в поле, пока автор его не трогал: ответ целиком или то, что не вошло в блок.
  function baseOf(key) {
    const fact = draft[key];
    if (!fact) return "";
    const slide = state.template.slides.find(({ id }) => id === key);
    const block = state.blocks[key];
    const inBlock = slide?.area && fact.block && (block ? isText(block.auto) && block.type !== "text" : !state.edits[key] || state.edits[key].base === fact.rest);
    return inBlock ? fact.rest : fact.text;
  }
  const textOf = key => state.edits[key]?.text ?? baseOf(key);
  const compact = matchMedia("(max-width: 700px)");
  let active = null;    // { id, node }: текст, в котором стоит курсор
  const texts = () => ({ ...Object.fromEntries(Object.keys(draft).map(key => [key, baseOf(key)])), ...Object.fromEntries(Object.entries(state.edits).map(([key, { text }]) => [key, text])) });
  const dataOf = () => ({ texts: texts(), blocks: { ...Object.fromEntries(state.template.slides.map(slide => [slide.id, autoOf(slide)]).filter(([, block]) => block)), ...state.blocks }, sizes: state.sizes, layout: state.layout });
  const chartOf = slide => (slide.area && blockOf(slide)?.type === "chart" ? readChart(blockOf(slide).chart).data : null);
  const placeOf = (part, slide = slideNow()) => placeKey(state.base, slide, part);
  const extrasOf = slide => state.layout.extras[placeKey(state.base, slide)] ?? [];
  const isHidden = (slide, part) => Boolean(state.layout.hidden[placeOf(part, slide)]);
  const applyOrder = () => {
    state.template = arrangeSlides(state.base, state.orders[state.base.id]);
    if (!state.template.slides.some(({ id }) => id === state.slide)) state.slide = state.template.slides[0].id;
  };
  const mainFields = slide => slide.fields.filter(({ role }) => !role);
  const hasBlock = slide => Boolean(slide.area && readyBlock(slide, blockOf(slide)));
  // Готовые карточки, таблица или график закрывают слайд и без отдельного текста.
  const isGap = (field, slide) => !isHidden(slide, "field:" + field.key) && !extrasOf(slide).length && (!plain(textOf(field.key)).trim() ? !hasBlock(slide) : !state.edits[field.key] && Boolean(draft[field.key]?.thin) && !hasBlock(slide));
  const scene = () => sceneOf(state.template, slideNow(), dataOf(), { edit: true });

  /* Отмена: снимок черновика до каждой правки. Подряд идущие буквы и шаги стрелкой считаются одной правкой. */
  let past = [];
  let future = [];
  let last = null;      // { data, slide }
  let run = { tag: "", at: 0 };
  const snapshot = () => ({ slide: state.slide, data: JSON.stringify({ base: state.base.id, edits: state.edits, blocks: state.blocks, sizes: state.sizes, layout: state.layout, orders: state.orders }) });

  function record(tag = "") {
    const now = snapshot();
    if (last && now.data !== last.data) {
      if (!tag || tag !== run.tag || Date.now() - run.at > 1500) past.push(last);
      if (past.length > 60) past.shift();
      future = [];
    }
    run = { tag, at: Date.now() };
    last = now;
  }
  function travel(from, to) {
    if (!from.length) return;
    if (find(".pitch-main").contains(document.activeElement)) document.activeElement.blur();
    const left = last;
    to.push(left);
    last = from.pop();
    const { base, ...data } = JSON.parse(last.data);
    // Показываем слайд, где была правка. Если менялся сам список слайдов, то слайд из того состояния, куда вернулись.
    const isOrder = JSON.stringify(data.orders) !== JSON.stringify(JSON.parse(left.data).orders);
    const slide = to === future && !isOrder ? left.slide : last.slide;
    Object.assign(state, data, { base: pitchTemplates.find(({ id }) => id === base), slide });
    run = { tag: "", at: 0 };
    applyOrder();
    store();
    render();
  }

  function save(tag) {
    record(tag);
    store();
  }

  function store() {
    const name = source().facts.name ?? "";
    if (!name.trim() || !canStore()) {
      find("#pitch-saved").textContent = canStore() ? "Впишите название проекта на «Сверке», и черновик сохранится в этом браузере." : "Это пример, его черновик не сохраняется.";
      return;
    }
    const drafts = readStore();
    drafts[storeKey(name)] = { template: state.base.id, edits: Object.fromEntries(Object.entries(state.edits).filter(([key]) => !privateKeys.has(key))), blocks: state.blocks, sizes: state.sizes, layout: state.layout, orders: state.orders };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(drafts));
      find("#pitch-saved").textContent = "Черновик сохранён в этом браузере.";
    } catch {
      find("#pitch-saved").textContent = "Черновик не поместился в хранилище браузера или оно запрещено. Правки живут, пока открыта вкладка.";
    }
  }

  function editText(key, text, base) {
    if (text === base) delete state.edits[key];
    else state.edits[key] = { text, base };
  }

  // Блок появляется, как только автор начал писать в заготовке.
  function ownBlock(type) {
    const slide = slideNow();
    const auto = autoOf(slide);
    const block = state.blocks[slide.id] ??= auto ? { ...structuredClone(auto), auto: draft[slide.id].text } : { type };
    if (type === "cards") block.cards ??= startCards(slide);
    if (type === "table") block.table ??= startTable(slide);
    if (type === "chart") block.chart ??= emptyChart();
    return block;
  }

  function write(item, text) {
    const [kind, index, part] = item.id.split(":");
    if (kind === "own") extrasOf(slideNow()).find(({ id }) => id === index).text = text;
    else if (kind === "card") ownBlock("cards").cards.items[index][part] = text;
    else if (kind === "cell") ownBlock("table").table.rows[index][part] = text;
    // Пустой заголовок или подпись возвращаются к тексту шаблона.
    else if (kind === "field") {
      const base = baseOf(item.key);
      // Правят строку рядом с автоблоком: закрепляем и сам блок, иначе он исчезнет.
      if (autoOf(slideNow()) && item.key === slideNow().id) ownBlock();
      editText(item.key, text, base);
    }
    else editText(item.key, text || item.hint, item.hint);
    refresh("text:" + item.id);
  }

  function refresh(tag) {
    find("#pitch-message").textContent = "";
    save(tag);
    const now = scene();
    moveSlide(find(".pitch-preview .slide"), now);
    renderList();
    renderNotes(now);
    renderTools(now);
    renderSummary();
  }

  function renderTemplates() {
    find(".pitch-templates").replaceChildren(...pitchTemplates.map(template => button("", "pitch-template", () => switchTo(template), { "aria-pressed": String(template === state.base) })));
    [...find(".pitch-templates").children].forEach((card, index) => {
      const template = pitchTemplates[index];
      const cover = slideNode(template, template.slides[0], dataOf());
      cover.setAttribute("aria-hidden", "true");
      card.append(cover, el("span", { className: "pitch-template-text" },
        el("b", {}, template.title), el("span", {}, template.about),
        el("span", { className: "small" }, plural(template.slides.length, "слайд", "слайда", "слайдов") + ": " + template.slides.map(({ title }) => title.charAt(0).toLowerCase() + title.slice(1)).join(", "))));
    });
  }

  // Поля и слайды с общим ключом видны в обоих шаблонах. Остальное лежит в черновике и вернётся вместе со своим шаблоном.
  function switchTo(template) {
    if (template === state.base) return;
    const from = state.template;
    // Заголовки и подписи у каждого шаблона свои, их ключи начинаются с его имени.
    const keysOf = ({ slides }) => new Set(slides.flatMap(slide => slide.fields.map(({ key }) => key)));
    const [before, after] = [keysOf(from), keysOf(template)];
    const edited = Object.keys(state.edits).filter(key => before.has(key));
    const moved = edited.filter(key => after.has(key));
    const kept = edited.filter(key => !after.has(key)).map(labelledIn(from));
    const keptBlocks = from.slides.filter(slide => slide.area && state.blocks[slide.id] && !template.slides.some(({ id, area }) => id === slide.id && area))
      .map(slide => blockTypes[state.blocks[slide.id].type].toLowerCase() + " «" + slide.title + "»");
    const wanted = slideNow().id;
    state.base = template;
    state.template = arrangeSlides(template, state.orders[template.id]);
    template = state.template;
    state.slide = template.slides.some(({ id }) => id === wanted) ? wanted : template.slides[0].id;
    const parts = [];
    if (moved.length) parts.push("Перенесли правки: " + moved.map(labelledIn(template)).join(", ") + ".");
    if (kept.length || keptBlocks.length) parts.push("Здесь нет такого места, осталось в «" + from.title + "»: " + [...kept, ...keptBlocks].join(", ") + ".");
    save();
    render();
    find("#pitch-switch").textContent = parts.join(" ");
    find('.pitch-template[aria-pressed="true"]').focus({ preventScroll: true });
  }
  const labelledIn = template => key => {
    const slide = template.slides.find(({ fields }) => fields.some(field => field.key === key));
    return "«" + (slide && (mainFields(slide)[0].key === key && mainFields(slide).length === 1) ? slide.title : labelOf(key)) + "»";
  };

  function renderList() {
    const focused = find(".pitch-list").contains(document.activeElement);
    const current = slideNow();
    find(".pitch-list").replaceChildren(...state.template.slides.map((slide, index) => {
      const fields = mainFields(slide);
      const gaps = fields.filter(field => isGap(field, slide)).length;
      const block = hasBlock(slide) ? blockTypes[blockOf(slide).type].toLowerCase() : "";
      const status = fields.length && fields.every(({ key }) => !textOf(key).trim()) && gaps ? "Пусто" : gaps ? "Дописать" : "";
      const item = button("", "pitch-item", () => { state.slide = slide.id; render(); });
      if (slide === current) item.setAttribute("aria-current", "true");
      item.draggable = !compact.matches;
      item.addEventListener("dragstart", event => { event.dataTransfer.setData("text/slide", slide.id); event.dataTransfer.effectAllowed = "move"; });
      item.addEventListener("dragover", event => { if (event.dataTransfer.types.includes("text/slide")) { event.preventDefault(); item.classList.add("is-target"); } });
      item.addEventListener("dragleave", () => item.classList.remove("is-target"));
      item.addEventListener("drop", event => { event.preventDefault(); moveSlideTo(event.dataTransfer.getData("text/slide"), index); });
      item.append(el("span", { className: "pitch-number" }, String(index + 1)), el("span", {}, slide.id.startsWith("own-") ? plain(textOf(state.base.id + ":" + slide.id)).trim() || slide.title : slide.title),
        el("span", { className: "pitch-item-status" }, [status, block].filter(Boolean).join(", ")));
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
    const onPage = !compact.matches;
    const node = slideNode(state.template, slide, dataOf(), { edit: true, onPage });
    node.setAttribute("role", "group");
    node.setAttribute("aria-label", "Слайд «" + slide.title + "»");
    if (onPage) for (const box of node.querySelectorAll("[data-id]")) editable(box.querySelector(".slide-words"), box.dataset.id);
    const onFrame = Boolean(document.activeElement?.closest(".slide-frame"));
    find(".pitch-preview").replaceChildren(node);
    active = null;
    canvas.draw();
    if (onFrame && canvas.selected) canvas.select(canvas.selected, { focus: true });
    const now = scene();
    renderNotes(now);
    renderTools(now);
  }

  function renderNotes(now) {
    const hasHints = now.some(item => item.id && !item.text);
    find(".pitch-note").textContent = (compact.matches ? "Нажмите на часть слайда, чтобы двигать и растягивать её. Второе нажатие открывает текст." : "Нажмите на текст и пишите. Чтобы двигать, тяните мышкой, размер меняется за точки рамки.") + (hasHints ? " Бледным показаны подсказки, в показе их не видно." : "");
    const long = now.filter(({ fits }) => fits === false).map(({ label }) => label);
    find("#pitch-relayout").hidden = !["moves", "hidden", "aligns"].some(kind => Object.keys(state.layout[kind]).some(key => key.startsWith(placeOf("") + "/")));
    find("#pitch-fit").textContent = long.length ? "Не помещается, сократите или уменьшите: " + [...new Set(long)].join(", ") + "." : "";
  }

  /* Правка текста: одинаковая на слайде и в списке под ним */

  function focusEnd(node) {
    if (!node) return;
    node.focus();
    getSelection().selectAllChildren(node);
    getSelection().collapseToEnd();
  }

  const itemOf = id => scene().find(item => item.id === id);

  function editable(node, id) {
    let isDirty = false;
    node.addEventListener("focus", () => {
      active = { id, node };
      if (find(".pitch-preview").contains(node)) canvas.select(unitOf({ id: id.startsWith("cell:") ? "table" : id }));
      document.execCommand("defaultParagraphSeparator", false, "p");
      renderTools(scene());
    });
    node.addEventListener("input", () => {
      isDirty = true;
      const item = itemOf(id);
      const text = readRich(node, item.style);
      node.classList.toggle("is-empty", !plain(text).trim());
      write(item, text);
    });
    node.addEventListener("paste", event => {
      event.preventDefault();
      document.execCommand("insertText", false, event.clipboardData.getData("text/plain").replace(/\r\n?/gu, "\n").trimEnd());
    });
    node.addEventListener("drop", event => event.preventDefault());
    node.addEventListener("keydown", event => {
      if (event.key === "Escape") { node.blur(); if (canvas.selected) canvas.select(canvas.selected, { focus: true }); return; }
      if (event.key !== "Enter" || event.isComposing) return;
      const line = lineOf(node);
      const bullet = line && /^\s*([•✓])\s*(.*)$/u.exec(line.textContent);
      if (!bullet) return;
      event.preventDefault();
      if (bullet[2].trim()) {
        document.execCommand("insertParagraph");
        document.execCommand("insertText", false, bullet[1] + " ");
      } else {
        getSelection().selectAllChildren(line);
        document.execCommand("delete");
      }
    });
    node.addEventListener("blur", event => {
      if (event.relatedTarget?.closest?.(".pitch-tools")) return;
      if (active?.node === node) active = null;
      renderTools(scene());
      if (!isDirty) return;
      isDirty = false;
      // Перерисовываем, когда курсор уже встал на новое место, и возвращаем его туда же.
      setTimeout(() => {
        if (!node.isConnected || canvas.isDragging) return;
        const now = scene();
        const item = now.find(item => item.id === id);
        if (item?.text && moveSlide(find(".pitch-preview .slide"), now)) {
          // Состав слайда прежний: обновляем только этот текст, чтобы не мешать новому курсору.
          for (const [copy, gap] of [[find('.pitch-preview [data-id="' + id + '"] .slide-words'), item.gap], [find('.pitch-fields [data-id="' + id + '"] .rich'), 0]]) {
            if (copy && copy !== document.activeElement) writeRich(copy, item.text, { ...item, gap });
          }
          return;
        }
        const next = active && { id: active.id, onSlide: find(".pitch-preview").contains(active.node), at: caretOf(active.node) };
        renderPreview();
        renderFields();
        if (next) setCaret(find((next.onSlide ? '.pitch-preview [data-id="' + next.id + '"] .slide-words' : '.pitch-fields [data-id="' + next.id + '"] .rich')), next.at);
      });
    });
  }

  // Абзац, в котором стоит курсор.
  function lineOf(node) {
    let at = getSelection().anchorNode;
    if (!node.contains(at)) return null;
    while (at !== node && at.parentNode !== node) at = at.parentNode;
    return at === node ? node.firstElementChild ?? node : at;
  }
  function caretOf(node) {
    const selection = getSelection();
    if (!selection.rangeCount || !node.contains(selection.anchorNode)) return 0;
    const range = document.createRange();
    range.selectNodeContents(node);
    range.setEnd(selection.anchorNode, selection.anchorOffset);
    return range.toString().length;
  }
  function setCaret(node, at) {
    if (!node) return;
    node.focus({ preventScroll: true });
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let last = null;
    while (walker.nextNode()) {
      last = walker.currentNode;
      if (at <= last.length) { getSelection().collapse(last, at); return; }
      at -= last.length;
    }
    if (last) getSelection().collapse(last, last.length);
  }

  /* Холст: двигать, растягивать, добавлять и убирать */

  const canvas = mountCanvas(find(".pitch-preview"), {
    getScene: scene,
    isCompact: () => compact.matches,
    nameOf: unit => scene().find(item => unitOf(item) === unit && item.label)?.label ?? { table: "Таблица", chart: "График", image: "Картинка" }[unit] ?? "Картинка",
    onSelect: () => renderTools(scene()),
    onMove(unit, box) {
      const rounded = box.map(value => Math.round(value * 10) / 10);
      if (unit.startsWith("own:")) extrasOf(slideNow()).find(({ id }) => "own:" + id === unit).box = rounded;
      else state.layout.moves[placeOf(unit)] = rounded;
      moveSlide(find(".pitch-preview .slide"), scene());
    },
    onDone(tag) {
      save(tag);
      renderPreview();
      renderSummary();
    },
    onEdit(unit, id, point) {
      const texts = scene().filter(item => item.id && unitOf(item) === unit);
      const target = id ?? texts[0]?.id;
      if (!target) return;
      if (compact.matches) {
        find(".pitch-texts").open = true;
        focusEnd(find('.pitch-fields [data-id="' + target + '"] .rich'));
        return;
      }
      const words = find('.pitch-preview [data-id="' + target + '"] .slide-words');
      focusEnd(words);
      const at = point && caretAt(point);
      if (at && words.contains(at[0])) getSelection().collapse(...at);
    },
    onRemove: removePart
  });
  function caretAt([x, y]) {
    if (document.caretPositionFromPoint) {
      const at = document.caretPositionFromPoint(x, y);
      return at && [at.offsetNode, at.offset];
    }
    const range = document.caretRangeFromPoint?.(x, y);
    return range && [range.startContainer, range.startOffset];
  }

  function forget(unit) {
    for (const kind of ["moves", "aligns"]) for (const key of Object.keys(state.layout[kind])) {
      if (key === placeOf(unit) || key.startsWith(placeOf(unit) + ":")) delete state.layout[kind][key];
    }
  }
  function removePart(unit) {
    const slide = slideNow();
    const [kind, index] = unit.split(":");
    changeBlock(() => {
      if (kind === "own") state.layout.extras[placeOf("")] = extrasOf(slide).filter(({ id }) => id !== index);
      else if (kind === "card" && ownBlock("cards").cards.items.length > 1) {
        const { cards } = ownBlock("cards");
        cards.items.splice(Number(index), 1);
        if (cards.accent === Number(index)) cards.accent = -1;
        else if (cards.accent > Number(index)) cards.accent--;
        // Номера карточек сдвинулись, прежние места к ним уже не относятся.
        for (let i = 0; i < MAX_CARDS; i++) forget("card:" + i);
      } else if (["card", "table", "chart", "image"].includes(kind)) ownBlock("text").type = "text";
      else state.layout.hidden[placeOf(unit)] = true;
    });
  }

  const newId = () => Math.random().toString(36).slice(2, 9);
  function addExtra(item) {
    const list = state.layout.extras[placeOf("")] ??= [];
    if (list.length >= MAX_EXTRAS) { find("#pitch-message").textContent = "На слайде уже " + MAX_EXTRAS + " своих элементов."; return; }
    // Каждый следующий чуть ниже и правее, чтобы не закрыть предыдущий.
    const shift = (list.length % 6) * 14;
    const [x, y, w, h] = item.box;
    const extra = { id: newId(), ...item, box: [x + shift, y + shift, w, h] };
    changeBlock(() => list.push(extra));
    canvas.select("own:" + extra.id, { focus: true });
    if (item.type !== "image" && !compact.matches) focusEnd(find('.pitch-preview [data-id="own:' + extra.id + '"] .slide-words'));
  }
  find("#pitch-image").addEventListener("change", async event => {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    try {
      const image = await readImage(file);
      const scale = Math.min(320 / image.width, 200 / image.height);
      addExtra({ type: "image", ...image, box: [320, 190, Math.round(image.width * scale), Math.round(image.height * scale)] });
    } catch (error) {
      console.error(error);
      find("#pitch-message").textContent = "Не удалось открыть картинку. Подойдут PNG, JPG и WebP.";
    }
  });
  find("#pitch-relayout").addEventListener("click", () => changeBlock(() => {
    for (const kind of ["moves", "hidden", "aligns"]) for (const key of Object.keys(state.layout[kind])) if (key.startsWith(placeOf("") + "/")) delete state.layout[kind][key];
  }));

  /* Порядок слайдов */

  const orderNow = () => state.template.slides.map(({ id }) => id);
  function setOrder(order, slide = state.slide) {
    last = { ...last, slide: state.slide };
    state.orders[state.base.id] = order;
    state.slide = slide;
    applyOrder();
    save();
    render();
  }
  function moveSlideTo(id, index) {
    const order = orderNow();
    if (!order.includes(id)) return;
    order.splice(order.indexOf(id), 1);
    order.splice(index, 0, id);
    setOrder(order, id);
  }
  find(".pitch-order").addEventListener("click", event => {
    const act = event.target.closest("[data-slide]")?.dataset.slide;
    const order = orderNow();
    const at = order.indexOf(slideNow().id);
    if (act === "up" || act === "down") moveSlideTo(order[at], at + (act === "up" ? -1 : 1));
    if (act === "add") { const id = "own-" + newId(); setOrder([...order.slice(0, at + 1), id, ...order.slice(at + 1)], id); }
    if (act === "copy") copySlide();
    if (act === "remove") { setOrder(order.filter((_, i) => i !== at), order[at + 1] ?? order[at - 1]); find("#pitch-message").textContent = "Слайд убран. Вернуть его можно кнопкой ↶."; }
    if (act === "restore") {
      const all = state.base.slides.map(({ id }) => id);
      const missing = all.filter(id => !order.includes(id));
      // Каждый возвращается за своего соседа по шаблону.
      for (const id of missing) order.splice(1 + Math.max(-1, ...all.slice(0, all.indexOf(id)).map(other => order.indexOf(other))), 0, id);
      setOrder(order, missing[0]);
    }
  });
  // Копия строится на пустом слайде шаблона: заголовок, тексты, блок, размеры и свои элементы переезжают вместе.
  function copySlide() {
    const slide = slideNow();
    const id = "own-" + newId();
    const order = orderNow();
    const keyOf = role => id + "-" + (role ?? "text");
    const put = (key, text, base = "") => { if (text && text !== base) state.edits[key] = { text, base }; };
    if (slide.heading) put(state.base.id + ":" + id, textOf(state.base.id + ":" + slide.id) || slide.heading.text, state.base.blank.heading.text);
    for (const role of ["lead", "note"]) put(keyOf(role), slide.fields.filter(field => field.role === role).map(({ key }) => textOf(key)).join("\n"));
    put(keyOf(), mainFields(slide).map(({ key }) => textOf(key)).filter(Boolean).join("\n"));
    const block = blockOf(slide);
    if (block) { state.blocks[id] = structuredClone(block); delete state.blocks[id].auto; }
    const from = placeOf("", slide);
    const main = mainFields(slide)[0]?.key;
    const rename = key => slide.fields.reduce((text, field) => (text.endsWith("/field:" + field.key) ? text.slice(0, -field.key.length) + (field.role || field.key === main ? keyOf(field.role) : "none") : text), key.replace(from, state.base.id + "/" + id));
    const { moves, hidden, aligns, extras } = state.layout;
    for (const list of [state.sizes, moves, hidden, aligns]) for (const key of Object.keys(list)) if (key.startsWith(from + "/")) list[rename(key)] = structuredClone(list[key]);
    if (extras[from]) extras[state.base.id + "/" + id] = extras[from].map(item => structuredClone(item));
    setOrder([...order.slice(0, order.indexOf(slide.id) + 1), id, ...order.slice(order.indexOf(slide.id) + 1)], id);
  }
  function skipSlides(ids) {
    const order = orderNow().filter(id => !ids.includes(id));
    if (!order.length) return;
    setOrder(order, order.includes(state.slide) ? state.slide : order[0]);
    find("#pitch-message").textContent = plural(ids.length, "слайд пропущен", "слайда пропущены", "слайдов пропущены") + ". Вернуть можно кнопкой ↶ или «Вернуть убранные».";
  }
  function renderOrder() {
    const order = orderNow();
    const at = order.indexOf(slideNow().id);
    const act = name => find('[data-slide="' + name + '"]');
    act("up").disabled = at === 0;
    act("down").disabled = at === order.length - 1;
    act("copy").disabled = !slideNow().area;
    act("remove").disabled = order.length === 1;
    act("restore").hidden = state.base.slides.every(({ id }) => order.includes(id));
  }

  root.addEventListener("keydown", event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || !["KeyZ", "KeyY"].includes(event.code) || event.target.matches("input, select")) return;
    event.preventDefault();
    if (event.code === "KeyY" || event.shiftKey) travel(future, past);
    else travel(past, future);
  });

  /* Панель оформления */

  const toolItem = now => (active ? now.find(({ id }) => id === active.id) : now.find(node => node.id && unitOf(node) === canvas.selected));

  function renderTools(now) {
    const unit = canvas.selected;
    // Без курсора размер и выравнивание меняются у выбранной части.
    const item = toolItem(now);
    const tool = name => find('[data-tool="' + name + '"]');
    for (const name of ["smaller", "bigger"]) tool(name).disabled = !item;
    for (const name of ["bold", "accent", "list"]) tool(name).disabled = !item || !active;
    tool("undo").disabled = !past.length;
    tool("redo").disabled = !future.length;
    tool("remove").hidden = !unit;
    tool("center").hidden = !unit;
    tool("home").hidden = !unit || !state.layout.moves[placeOf(unit)];
    const plate = unit?.startsWith("own:") && extrasOf(slideNow()).find(({ id, type }) => type === "plate" && unit === "own:" + id);
    tool("tone").hidden = !plate;
    if (plate) tool("tone").textContent = tones[plate.tone];
    tool("align").disabled = !item || item.isCell;
    tool("align").textContent = { ctr: "По центру", r: "Справа" }[item?.align] ?? "Слева";
    find(".pitch-tools output").textContent = item ? String(item.size) : "";
    find(".tool-dot").style.background = item?.style.accent ? "#" + item.style.accent : "";
    tool("auto").hidden = !item || !state.sizes[sizeKey(state.template, slideNow(), item.id)];
    const own = item?.key && state.edits[item.key];
    tool("reset").hidden = !own || !own.base;
    tool("reset").textContent = item?.id.startsWith("field:") ? "Вернуть текст из фактов" : "Вернуть текст шаблона";
    if (!item || !active) return;
    tool("bold").disabled = Boolean(item.style.bold);
    tool("list").disabled = item.ph === "title" || item.isCell;
  }

  function useTool(name) {
    if (name === "undo") { travel(past, future); return; }
    if (name === "redo") { travel(future, past); return; }
    if (name === "add-text") { addExtra({ type: "text", text: "", box: [330, 230, 300, 60] }); return; }
    if (name === "add-plate") { addExtra({ type: "plate", tone: "light", text: "", box: [330, 210, 300, 110] }); return; }
    if (name === "add-image") { find("#pitch-image").click(); return; }
    const unit = canvas.selected;
    if (name === "remove" && unit) { removePart(unit); return; }
    if (name === "home" && unit) { changeBlock(() => { delete state.layout.moves[placeOf(unit)]; }); return; }
    if (name === "center" && unit) {
      const box = unitBox(scene(), unit);
      changeBlock(() => {
        const moved = [Math.round((960 - box[2]) / 2), ...box.slice(1)];
        if (unit.startsWith("own:")) extrasOf(slideNow()).find(({ id }) => "own:" + id === unit).box = moved;
        else state.layout.moves[placeOf(unit)] = moved;
      });
      return;
    }
    if (name === "tone") {
      const plate = extrasOf(slideNow()).find(({ id }) => unit === "own:" + id);
      const names = Object.keys(tones);
      changeBlock(() => { plate.tone = names[(names.indexOf(plate.tone) + 1) % names.length]; });
      return;
    }
    const item = toolItem(scene());
    if (!item) return;
    const { id } = item;
    if (name === "align") {
      const key = placeOf(id);
      const next = { undefined: "ctr", ctr: "r" }[state.layout.aligns[key]];
      if (next) state.layout.aligns[key] = next;
      else delete state.layout.aligns[key];
      refresh();
    }
    const node = active?.node;
    if (node && document.activeElement !== node) node.focus();
    if (["bold", "accent", "list"].includes(name) && !node) return;
    // Без выделения оформляем весь текст, а не будущие буквы: так понятнее.
    if (["bold", "accent"].includes(name) && getSelection().isCollapsed) getSelection().selectAllChildren(node);
    if (name === "bold") document.execCommand("bold");
    if (name === "accent") {
      const isOn = /\uE002/u.test(selectedRich(item.style));
      document.execCommand("styleWithCSS", false, true);
      document.execCommand("foreColor", false, "#" + (isOn ? item.style.color : item.style.accent));
      document.execCommand("styleWithCSS", false, false);
    }
    if (name === "list") toggleList(node, item);
    const key = sizeKey(state.template, slideNow(), id);
    if (name === "smaller" || name === "bigger") {
      const step = item.size >= 20 ? 2 : 1;
      state.sizes[key] = Math.min(72, Math.max(8, item.size + (name === "bigger" ? step : -step)));
      refresh();
    }
    if (name === "auto") { delete state.sizes[key]; refresh(); }
    if (name === "reset") {
      delete state.edits[item.key];
      save();
      render();
    }
  }
  function selectedRich(style) {
    const range = getSelection().getRangeAt(0);
    const parent = range.commonAncestorContainer.nodeType === Node.TEXT_NODE ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
    const probe = document.createElement("div");
    probe.append(range.cloneContents());
    // Копия стоит рядом с оригиналом, чтобы унаследовать его цвет.
    probe.hidden = true;
    parent.append(probe);
    const text = readRich(probe, style);
    probe.remove();
    return text;
  }
  function toggleList(node, item) {
    const lines = readRich(node, item.style).split("\n");
    const selection = getSelection();
    const rows = [...node.children].filter(({ nodeName }) => /^(?:P|DIV)$/u.test(nodeName));
    // Меняем выбранные строки, а если курсор просто стоит в тексте, то весь текст.
    const chosen = lines.map((_, i) => selection.isCollapsed || rows.length !== lines.length || selection.containsNode(rows[i], true));
    const isOn = lines.every((line, i) => !chosen[i] || !plain(line).trim() || /^[\uE001\uE002]*[•✓]/u.test(line));
    const at = caretOf(node);
    const text = lines.map((line, i) => (!chosen[i] || !plain(line).trim() ? line : isOn ? line.replace(/^([\uE001\uE002]*)[•✓]\s*/u, "$1") : /^[\uE001\uE002]*[•✓]/u.test(line) ? line : "• " + line)).join("\n") || "• ";
    writeRich(node, text, item);
    write(item, text);
    setCaret(node, at + (isOn ? 0 : 2));
  }
  find(".pitch-tools").addEventListener("pointerdown", event => { if (event.target.closest("button")) event.preventDefault(); });
  find(".pitch-tools").addEventListener("mousedown", event => event.preventDefault());
  find(".pitch-tools").addEventListener("click", event => {
    const tool = event.target.closest("[data-tool]");
    if (tool) useTool(tool.dataset.tool);
  });
  compact.addEventListener("change", () => { if (state) render(); });

  // Список тех же текстов: удобно на телефоне и с клавиатуры.
  function renderFields() {
    const now = scene();
    find(".pitch-fields").replaceChildren(...now.filter(({ id }) => id).map(item => {
      const area = el("div", { className: "rich", contentEditable: "true", role: "textbox", ariaMultiLine: "true", ariaLabel: item.label });
      // Цвета те же, что на слайде: светлый текст на тёмном, тёмный на белом.
      const isLight = parseInt(item.style.color.slice(0, 2), 16) > 160;
      Object.assign(area.style, { color: "#" + item.style.color, background: isLight ? "#010f53" : "#fff" });
      area.dataset.hint = item.hint ?? "Текст";
      writeRich(area, item.text, { ...item, gap: 0 });
      const row = el("div", { className: "pitch-row" }, el("div", { className: "pitch-row-head" }, el("span", { className: "pitch-label" }, item.label)));
      const stale = item.key && state.edits[item.key] && draft[item.key] && state.edits[item.key].base !== baseOf(item.key);
      const note = (stale ? "Факт на «Сверке» изменился после вашей правки. " : "") + (draft[item.key]?.note || "");
      if (note) row.append(el("p", { className: "small" }, note));
      row.append(area);
      row.dataset.id = item.id;
      editable(area, item.id);
      return row;
    }));
  }

  /* Блок слайда */

  const isBlankBlock = (type, block) => type === "chart" ? !block?.chart || block.chart.rows.every(({ label, values }) => !label.trim() && values.every(value => !value.trim())) : !readyBlock(slideNow(), { ...block, type });

  function changeBlock(change) {
    change();
    save();
    render();
  }

  function renderBlock() {
    const slide = slideNow();
    const box = find(".pitch-block");
    box.hidden = !slide.area;
    if (!slide.area) return;
    const block = blockOf(slide);
    const shown = block?.type ?? editBlock(slide, undefined, mainFields(slide).some(({ key }) => textOf(key).trim()))?.type ?? "text";
    const types = el("fieldset", { className: "segments recipient" }, el("legend", {}, "Что на слайде"), ...Object.entries(blockTypes).filter(([type]) => type !== "chart" || !slide.noChart || shown === "chart").map(([type, name]) => {
      const radio = el("input", { type: "radio", name: "block-type", value: type, checked: shown === type });
      // Данные других видов остаются в черновике, к ним можно вернуться.
      radio.addEventListener("change", () => { changeBlock(() => { ownBlock(type).type = type; ownBlock(type); }); find('[name="block-type"]:checked').focus({ preventScroll: true }); });
      return el("label", {}, radio, " " + name);
    }));
    const actions = el("div", { className: "chart-actions" });
    box.replaceChildren(types, actions);
    const choose = (id, label, names, value, change) => {
      const select = el("select", { id }, el("option", { value: "-1" }, "не выделять"), ...names.map((name, i) => el("option", { value: String(i) }, name)));
      select.value = String(value);
      select.addEventListener("change", () => { changeBlock(() => change(Number(select.value))); find("#" + id).focus({ preventScroll: true }); });
      return el("label", { className: "block-choice" }, label, select);
    };
    const removal = (label, isFilled, change, disabled) => {
      const node = button(label, "text-btn", () => { if (!isFilled || confirmed(node, "Точно убрать? Текст пропадёт")) changeBlock(change); }, { disabled });
      return node;
    };
    if (shown === "cards") {
      const { items, accent } = block?.cards ?? startCards(slide);
      const last = items.at(-1);
      actions.append(
        button("Добавить карточку", "btn-compact", () => changeBlock(() => ownBlock("cards").cards.items.push(newCard())), { disabled: items.length >= MAX_CARDS }),
        choose("card-accent", "Тёмная", items.map((_, i) => i + 1 + "-я"), accent, value => { ownBlock("cards").cards.accent = value; }),
        removal("Убрать последнюю", Boolean(last.value.trim() || last.text.trim()), () => { ownBlock("cards").cards.items.pop(); }, items.length <= 1));
    }
    if (shown === "table") {
      const { rows, accent } = block?.table ?? startTable(slide);
      const table = () => ownBlock("table").table;
      actions.append(
        button("Добавить строку", "btn-compact", () => changeBlock(() => table().rows.push(rows[0].map(() => ""))), { disabled: rows.length >= MAX_TABLE.rows }),
        button("Добавить столбец", "btn-compact", () => changeBlock(() => table().rows.forEach(row => row.push(""))), { disabled: rows[0].length >= MAX_TABLE.columns }),
        choose("table-accent", "Выделить столбец", rows[0].map((name, i) => plain(name).trim() || i + 1 + "-й"), accent, value => { table().accent = value; }),
        removal("Убрать строку", rows.at(-1).some(cell => cell.trim()), () => { table().rows.pop(); }, rows.length <= 2),
        removal("Убрать столбец", rows.some(row => row.at(-1).trim()), () => { table().rows.forEach(row => row.pop()); }, rows[0].length <= 2));
    }
    if (shown === "image") {
      const input = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", id: "block-image", className: "visually-hidden" });
      const message = el("p", { className: "hint", role: "status" });
      input.addEventListener("change", async () => {
        const [file] = input.files;
        if (!file) return;
        try {
          const image = await readImage(file);
          if (block?.image && !confirm("Заменить картинку на слайде?")) return;
          changeBlock(() => { ownBlock("image").image = image; });
        } catch (error) {
          console.error(error);
          message.textContent = "Не удалось открыть картинку. Подойдут PNG, JPG и WebP.";
        }
      });
      actions.append(input, el("label", { htmlFor: "block-image", className: "btn-compact block-file" }, block?.image ? "Заменить картинку" : "Выбрать картинку"),
        ...(block?.image ? [removal("Убрать картинку", true, () => { delete ownBlock("image").image; })] : []),
        el("p", { className: "small" }, "Скриншот или фото. Остаётся в этом браузере и в вашем файле, никуда не отправляется."), message);
    }
  }

  // Большие фото уменьшаем: экран не увидит разницы, а файл останется лёгким.
  async function readImage(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = el("canvas", { width: Math.max(1, Math.round(bitmap.width * scale)), height: Math.max(1, Math.round(bitmap.height * scale)) });
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { src: canvas.toDataURL("image/jpeg", 0.86), width: canvas.width, height: canvas.height };
  }

  /* График */

  function changeChart(change, rebuild = false) {
    change(ownBlock("chart").chart);
    find("#pitch-message").textContent = "";
    save();
    renderPreview();
    renderList();
    renderSummary();
    if (rebuild) renderChart();
    else renderChartStatus();
  }

  function renderChartStatus() {
    const { chart } = blockOf(slideNow());
    const { data, problem } = readChart(chart);
    // Отмечаем и то значение, которое выделилось само.
    const main = chart.accent ?? data?.accent;
    document.getElementsByName("chart-accent").forEach((radio, r) => { radio.checked = r === main; });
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
    box.hidden = !slide.area || blockOf(slide)?.type !== "chart";
    if (box.hidden) { box.replaceChildren(); return; }
    const chart = blockOf(slide).chart ?? ownBlock("chart").chart;
    const title = el("h3", {}, "Данные графика");
    const field = (id, label, value, placeholder, change) => {
      const input = el("input", { type: "text", id, value, placeholder, autocomplete: "off" });
      input.addEventListener("input", () => changeChart(chart => change(chart, input.value)));
      return el("label", { className: "chart-field" }, label, input);
    };
    const types = el("fieldset", { className: "chart-types" }, el("legend", {}, "Вид графика"), ...Object.entries(chartTypes).map(([type, name]) => {
      const radio = el("input", { type: "radio", name: "chart-type", value: type, checked: chart.type === type });
      radio.addEventListener("change", () => { changeChart(chart => { chart.type = type; }, true); find('[name="chart-type"]:checked').focus({ preventScroll: true }); });
      const label = el("label", { className: "chart-type" }, radio);
      label.insertAdjacentHTML("beforeend", chartIcons[type]);
      label.append(el("b", {}, name), el("span", {}, chartHints[type]));
      return label;
    }));
    const paste = event => {
      const table = parseTable(event.clipboardData.getData("text/plain"));
      if (!table) return;
      event.preventDefault();
      if (!isBlank && !confirm("Заменить числа в таблице вставленными?")) return;
      const { lost, title, unit, ...cells } = table;
      changeChart(chart => {
        delete chart.accent;
        Object.assign(chart, cells, { calc: null });
        while (chart.rows.length < 2) chart.rows.push({ label: "", values: chart.series.map(() => "") });
        if (!chart.title.trim()) chart.title = title;
        if (!chart.unit.trim()) chart.unit = unit;
      }, true);
      find("#chart-calc-note").textContent = "Вставлено строк: " + cells.rows.length + "." + (lost ? " Лишнее не поместилось: до " + MAX_ROWS + " строк и " + MAX_SERIES + " столбцов чисел." : "");
    };
    const cell = (label, value, placeholder, change, numeric = false) => {
      const input = el("input", { type: "text", value, placeholder, autocomplete: "off", "aria-label": label });
      if (numeric) input.inputMode = "decimal";
      input.addEventListener("input", () => changeChart(chart => { change(chart, input.value); chart.calc = null; }));
      input.addEventListener("paste", paste);
      return el("td", {}, input);
    };
    const single = chart.series.length === 1;
    const canAccent = single && !["stack", "pie", "funnel"].includes(chart.type);
    const accented = r => {
      const radio = el("input", { type: "radio", name: "chart-accent", checked: chart.accent === r, "aria-label": "Выделить цветом строку " + (r + 1) });
      radio.addEventListener("change", () => changeChart(chart => { chart.accent = r; }));
      return el("td", { className: "chart-accent" }, radio);
    };
    const table = el("table", { className: "chart-table" },
      el("caption", {}, "Числа пишите без единиц: 1 200,5. Диапазон из Excel или Google Таблиц можно вставить в любую ячейку"),
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Подпись"),
        ...chart.series.map((name, s) => {
          if (single) return el("th", { scope: "col" }, "Число");
          const input = el("input", { type: "text", value: name, placeholder: "Что в столбце", autocomplete: "off", "aria-label": "Название столбца " + (s + 1) });
          input.addEventListener("input", () => changeChart(chart => { chart.series[s] = input.value; }));
          return el("th", { scope: "col" }, input);
        }), ...(canAccent ? [el("th", { scope: "col", className: "chart-accent" }, "Главное")] : []), el("th", {}, el("span", { className: "visually-hidden" }, "Действия")))),
      el("tbody", {}, ...chart.rows.map((row, r) => el("tr", {},
        cell("Подпись, строка " + (r + 1), row.label, r ? "" : "Октябрь", (chart, value) => { chart.rows[r].label = value; }),
        ...row.values.map((value, s) => cell("Число, строка " + (r + 1) + (single ? "" : ", столбец " + (s + 1)), value, "", (chart, value) => { chart.rows[r].values[s] = value; }, true)),
        ...(canAccent ? [accented(r)] : []),
        el("td", {}, button("×", "chart-remove", () => changeChart(chart => { chart.rows.splice(r, 1); chart.calc = null; if (chart.accent === r) delete chart.accent; else if (chart.accent > r) chart.accent--; }, true), { "aria-label": "Убрать строку " + (r + 1), disabled: chart.rows.length <= 2 }))))));

    const places = state.template.slides.filter(item => item.area && (item === slide || !item.noChart && isBlankBlock("chart", blockOf(item))));
    const select = el("select", { id: "chart-slide" }, ...places.map(item => el("option", { value: item.id }, (state.template.slides.indexOf(item) + 1) + ". " + item.title)));
    select.value = slide.id;
    select.addEventListener("change", () => {
      state.blocks[select.value] = { ...state.blocks[select.value], type: "chart", chart };
      delete ownBlock("text").chart;
      state.blocks[slide.id].type = "text";
      state.slide = select.value;
      save();
      render();
      find("#chart-slide").focus({ preventScroll: true });
    });
    const isBlank = chart.rows.every(({ label, values }) => !label.trim() && values.every(value => !value.trim()));
    const number = value => String(Math.round(value * 100) / 100).replace(".", ",").replace("-", "−");
    const rows = list => list.map(([label, value]) => ({ label, values: [number(value)] }));
    const fromCalculator = (text, id, chartFrom, isReady) => {
      const node = button(text, "btn-compact", () => {
        if (!isBlank && !confirmed(node, "Заменить числа в таблице?")) return;
        changeChart(chart => {
          delete chart.accent;
          Object.assign(chart, { series: [""], calc: JSON.stringify(calc), axisX: "", axisY: "" }, chartFrom());
        }, true);
      }, { id, disabled: !isReady });
      return node;
    };
    const fromCalc = fromCalculator("Взять цифры из калькулятора", "chart-calc", () => ({ type: "hbar", title: "Выручка и расходы за месяц, прогноз", unit: "₽", rows: rows([["Выручка", calc.revenue], ["Расходы до налогов", calc.expenses]]) }), calc);
    const funnelCalc = fromCalculator("Воронка", "chart-funnel", () => ({ type: "funnel", title: "Воронка за месяц, прогноз", unit: "человек",
      rows: rows(calc.funnel.map(([label, value], i, all) => [i && all[i - 1][1] ? label + ", " + (value / all[i - 1][1]).toLocaleString("ru-RU", { style: "percent", maximumFractionDigits: 1 }).replace(/\s/gu, "") : label, value])) }), calc?.funnel?.[0][1]);
    const scenarioCalc = fromCalculator("Три сценария", "chart-scenarios", () => ({ type: "bar", title: "Выручка и прибыль по сценариям, прогноз", unit: "₽", series: ["Выручка", "Прибыль после налогов"],
      rows: calc.scenarios.map(({ title, revenue, profit }) => ({ label: title, values: [number(revenue), number(profit)] })) }), calc?.scenarios);
    const remove = button("Убрать график", "text-btn", () => {
      if (!isBlank && !confirmed(remove, "Точно убрать график?")) return;
      changeBlock(() => { delete ownBlock("text").chart; state.blocks[slide.id].type = "text"; });
      find('[name="block-type"]:checked').focus({ preventScroll: true });
    });

    box.replaceChildren(types, title,
      el("div", { className: "chart-fields" },
        field("chart-title", "Название", chart.title, "Выручка по месяцам", (chart, value) => { chart.title = value; }),
        field("chart-unit", "Единицы", chart.unit, "тыс. ₽", (chart, value) => { chart.unit = value; }),
        ...(hasAxes(chart.type) ? [
          field("chart-axis-x", "Подпись оси снизу", chart.axisX ?? "", "Можно не заполнять", (chart, value) => { chart.axisX = value; }),
          field("chart-axis-y", "Подпись оси слева", chart.axisY ?? "", "Можно не заполнять", (chart, value) => { chart.axisY = value; })] : []),
        el("label", { className: "chart-field" }, "На каком слайде", select)),
      el("div", { className: "chart-scroll" }, table),
      el("div", { className: "chart-actions" },
        button("Добавить строку", "btn-compact", () => changeChart(chart => chart.rows.push({ label: "", values: chart.series.map(() => "") }), true), { disabled: chart.rows.length >= MAX_ROWS }),
        button("Добавить столбец", "btn-compact", () => changeChart(chart => { chart.series.push(""); chart.rows.forEach(row => row.values.push("")); chart.calc = null; }, true), { disabled: chart.series.length >= MAX_SERIES }),
        ...(single ? [] : [button("Убрать последний столбец", "text-btn", event => {
          const last = chart.series.length - 1;
          if (chart.rows.some(row => row.values[last].trim()) && !confirmed(event.currentTarget, "Точно убрать столбец?")) return;
          changeChart(chart => { chart.series.pop(); chart.rows.forEach(row => row.values.pop()); chart.calc = null; }, true);
        })]), remove),
      el("div", { className: "chart-actions" }, el("span", { className: "small" }, "Из калькулятора:"), fromCalc, funnelCalc, scenarioCalc),
      ...(calc ? [] : [el("p", { className: "small" }, "Калькулятор: впишите свои цифры и нажмите «Добавить расчёт». ", button("Открыть калькулятор", "text-btn", openEconomy))]),
      el("p", { className: "small", id: "chart-calc-note" }), el("p", { className: "chart-status", id: "chart-status", role: "status" }));
    renderChartStatus();
  }

  /* Итог и выгрузка */

  // Графики, которые автор начал, но они ещё не готовы.
  const brokenCharts = () => state.template.slides.filter(slide => slide.area && blockOf(slide)?.type === "chart" && !chartOf(slide));

  const gapsOf = slide => mainFields(slide).filter(field => isGap(field, slide));

  function renderReady() {
    const { slides } = state.template;
    const empty = slides.filter(slide => gapsOf(slide).length);
    const stale = slides.filter(isStale);
    const skipped = state.base.slides.filter(({ id }) => !slides.some(slide => slide.id === id));
    find("#pitch-ready").hidden = !empty.length && !stale.length && !skipped.length;
    find("#pitch-ready-title").textContent = empty.length ? "Чего не хватает" : stale.length ? "Проверьте свои правки" : "Пропущенные слайды";
    find("#pitch-ready-about").textContent = empty.length ? "Допишите, пропустите слайд или оставьте как есть: в PowerPoint на пустом месте будет подсказка, в показе её не видно."
      : stale.length ? "Ваши правки важнее и остались на месте." : "Их не будет в файле.";
    const go = slide => { state.slide = slide.id; render(); find(".pitch-tools").scrollIntoView({ block: "start" }); };
    const row = (title, about, ...actions) => el("li", {}, el("div", {}, el("b", {}, title), el("p", { className: "small" }, about)), el("div", { className: "ready-actions" }, ...actions));
    const official = state.base.official ? " Слайд есть в шаблоне акселератора: если его нет в файле, уточните у организаторов, можно ли так." : "";
    find(".ready-list").replaceChildren(
      ...empty.map(slide => row(slide.title, gapsOf(slide).map(({ label, hint }) => (mainFields(slide).length > 1 ? label + ": " : "") + hint).join(" "),
        button("Дописать", "btn-compact", () => {
          go(slide);
          const item = scene().find(({ key }) => key === gapsOf(slide)[0]?.key) ?? scene().find(({ id }) => id?.startsWith("card:"));
          if (compact.matches) find(".pitch-texts").open = true;
          focusEnd(find((compact.matches ? '.pitch-fields [data-id="' + item?.id + '"] .rich' : '.pitch-preview [data-id="' + item?.id + '"] .slide-words')));
        }),
        ...(slides.length > 1 ? [button("Пропустить", "text-btn", () => skipSlides([slide.id]), { "aria-label": "Пропустить слайд «" + slide.title + "»" })] : []))),
      ...(empty.length > 1 && empty.length < slides.length ? [row("Пропустить все пустые", "В файле останется слайдов: " + (slides.length - empty.length) + "." + official, button("Пропустить все", "btn-compact", () => skipSlides(empty.map(({ id }) => id)), { id: "skip-empty" }))] : []),
      ...stale.map(slide => row(slide.title, "Факт на «Сверке» изменился после того, как вы правили этот слайд.", button("Проверить", "btn-compact", () => go(slide)),
        button("Взять из фактов", "text-btn", () => changeBlock(() => { delete state.blocks[slide.id]; delete state.edits[slide.id]; })))),
      ...(skipped.length ? [row("Пропущено: " + skipped.map(({ title }) => title).join(", "), "Их можно вернуть в любой момент." + official, button("Вернуть", "btn-compact", () => find('[data-slide="restore"]').click()))] : []));
  }
  find("#pitch-gaps").addEventListener("click", () => { find("#pitch-ready").scrollIntoView({ block: "center" }); find("#pitch-ready").focus({ preventScroll: true }); });

  /* Показ на весь экран: без подсказок, ровно то, что уйдёт в файл */

  let shown = 0;
  function renderShow() {
    const { slides } = state.template;
    shown = Math.min(slides.length - 1, Math.max(0, shown));
    find(".show-slide").replaceChildren(slideNode(state.template, slides[shown], dataOf()));
    find("#show-count").textContent = shown + 1 + " из " + slides.length;
    find('[data-show="prev"]').disabled = shown === 0;
    find('[data-show="next"]').disabled = shown === slides.length - 1;
  }
  function openShow() {
    shown = state.template.slides.indexOf(slideNow());
    renderShow();
    const dialog = find(".pitch-show");
    dialog.showModal();
    // Во встроенных браузерах полного экрана может не быть, окно всё равно занимает всю страницу.
    dialog.requestFullscreen?.().catch(() => {});
  }
  find("#pitch-play").addEventListener("click", openShow);
  const turnShow = step => { shown += step; renderShow(); };
  find(".pitch-show").addEventListener("click", event => {
    const act = event.target.closest("[data-show]")?.dataset.show;
    if (act === "close") find(".pitch-show").close();
    else if (act) turnShow(act === "next" ? 1 : -1);
  });
  find(".pitch-show").addEventListener("keydown", event => {
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[event.key];
    if (step) { event.preventDefault(); turnShow(step); }
  });
  find(".pitch-show").addEventListener("close", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    state.slide = state.template.slides[shown].id;
    render();
    find("#pitch-play").focus({ preventScroll: true });
  });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && find(".pitch-show").open) find(".pitch-show").close(); });

  function renderSummary() {
    const { slides } = state.template;
    renderReady();
    const gaps = slides.filter(slide => gapsOf(slide).length).length;
    find("#pitch-gaps").hidden = !gaps;
    const data = dataOf();
    const long = slides.filter(slide => sceneOf(state.template, slide, data).some(({ fits }) => fits === false)).map(({ title }) => "«" + title + "»");
    const parts = [gaps ? "Готово " + (slides.length - gaps) + " из " + plural(slides.length, "слайда", "слайдов", "слайдов") + ", пустые места останутся с подсказкой." : "Все слайды заполнены, проверьте тексты."];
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
      const file = new Blob([buildPitch(template, dataOf(), { images })], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
      const name = (canStore() ? "" : "Демо, ") + plain(textOf("name")).replace(/[\\/:*?"<>|\s]+/gu, " ").trim().slice(0, 80) || "Проект";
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
    renderOrder();
    renderList();
    renderPreview();
    renderBlock();
    renderChart();
    renderFields();
    renderSummary();
  }

  return {
    // Факты могли измениться на «Сверке»: неправленые поля берут новое, правки остаются.
    open() {
      const { facts, economy, extra = {} } = source();
      draft = draftPitch(facts, { economy });
      for (const [key, text] of Object.entries(extra)) draft[key] = { text, note: "", block: autoBlock(text)?.block ?? null, rest: "" };
      const name = facts.name ?? "";
      if (!state) {
        const saved = canStore() ? readDraft(name) : null;
        state = { base: pitchTemplates[0], edits: {}, blocks: {}, sizes: {}, layout: emptyLayout(), orders: {}, ...saved };
        applyOrder();
        past = [];
        future = [];
        find(".pitch-texts").open = compact.matches;
        find("#pitch-saved").textContent = saved ? "Открыт черновик из этого браузера." : canStore() ? "" : "Это пример, его черновик не сохраняется.";
      }
      // Старые черновики могли унаследовать название вместо ответа.
      for (const [key, { text }] of Object.entries(state.edits)) {
        if (key !== "name" && key !== "about" && draft[key] && name && sameTitle(text, name)) delete state.edits[key];
      }
      // Отменять можно только свои правки, а не то, с чем черновик открылся.
      last = snapshot();
      render();
    },
    reset() { state = null; }
  };
}
