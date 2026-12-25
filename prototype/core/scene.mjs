// Слайд как список готовых элементов: из него строятся и превью, и файл PowerPoint. Размеры в пунктах, слайд 960×540.
import { readChart } from "./chart.mjs?v=20261225m";

/* Текст с выделением. Служебные знаки включают и выключают жирный и акцентный цвет, автор их не видит. */
export const BOLD = "\uE001";
export const ACCENT = "\uE002";
export const plain = text => text.replace(/[\uE001\uE002]/gu, "");

/** Куски одной строки: [{ text, bold, accent }]. */
export function richRuns(line) {
  const runs = [];
  let bold = false;
  let accent = false;
  for (const part of line.split(/([\uE001\uE002])/u)) {
    if (part === BOLD) bold = !bold;
    else if (part === ACCENT) accent = !accent;
    else if (part) runs.push({ text: part, bold, accent });
  }
  return runs;
}
export const joinRuns = runs => runs.map(({ text, bold, accent }) => (bold ? BOLD : "") + (accent ? ACCENT : "") + text + (accent ? ACCENT : "") + (bold ? BOLD : "")).join("");

/** «• пункт» и «✓ пункт» в начале строки: маркер отдельно, текст отдельно. */
export function splitBullet(line) {
  const match = /^([\uE001\uE002]*)([•✓])\s*/u.exec(line);
  return match ? { bullet: match[2], line: match[1] + line.slice(match[0].length) } : { bullet: "", line };
}

/* Размер текста: считаем строки по средней ширине букв Arial, чтобы текст не вылез за своё место. */
const linesOf = (text, size, width, bold) => text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length * size * (bold ? 0.58 : 0.54) / width)), 0);
const heightOf = (text, size, width, gap = 0, bold = false) => linesOf(text, size, width, bold) * size * 1.17 + (text.split("\n").length - 1) * size * gap + 7.2;

export function fitText({ sizes, gap = 0, heading, style = {} }, [, , boxWidth, height], raw) {
  const text = plain(raw);
  const width = boxWidth - 15;
  const longest = Math.max(...text.split(/\s+/u).map(word => word.length)) * (style.bold ? 0.63 : 0.56);
  const size = sizes.find(size => heightOf(text, size, width, gap, style.bold) <= height + 1 && (longest * size <= width || (!heading && size === sizes.at(-1))));
  return { size: size ?? sizes.at(-1), fits: size !== undefined };
}

/* Блок слайда: карточки, таблица, график или картинка. Автор может переключать вид, данные других видов остаются в черновике. */

export const blockTypes = { text: "Текст", cards: "Карточки", table: "Таблица", chart: "График", image: "Картинка" };
export const MAX_CARDS = 4;
export const MAX_TABLE = { rows: 7, columns: 5 };
export const newCard = () => ({ label: "", value: "", text: "" });
const clean = text => (text ?? "").replace(/\r\n?/gu, "\n").trim();
const isEmpty = text => !plain(clean(text)).trim();

/** Заготовка шаблона: подписи уже стоят, ответы пустые. */
export function startCards(slide) {
  const start = slide.start?.cards;
  return start ? { accent: start.accent ?? -1, items: start.items.map(({ label = "" }) => ({ ...newCard(), label })) } : { accent: 0, items: [newCard(), newCard(), newCard()] };
}
export function startTable(slide) {
  const start = slide.start?.table;
  return start ? { accent: start.accent ?? -1, rows: start.rows.map(row => [...row]) } : { accent: 1, rows: [["", "", ""], ["", "", ""], ["", "", ""]] };
}

/** То, что попадёт в файл. Пустые карточки и строки, а также нетронутая заготовка отбрасываются. */
export function readyBlock(slide, block) {
  if (block?.type === "cards" && block.cards) {
    const labels = slide.start?.cards?.items ?? [];
    const items = block.cards.items.map((item, index) => ({ ...item, index }))
      .filter(({ label, value, text, index }) => !isEmpty(value) || !isEmpty(text) || (!isEmpty(label) && plain(clean(label)) !== (labels[index]?.label ?? "")));
    return items.length ? { type: "cards", items, accent: items.findIndex(({ index }) => index === block.cards.accent) } : null;
  }
  if (block?.type === "table" && block.table) {
    const [head, ...rows] = block.table.rows;
    const filled = rows.filter(row => row.slice(1).some(cell => !isEmpty(cell)));
    return filled.length ? { type: "table", rows: [head, ...filled], accent: block.table.accent } : null;
  }
  if (block?.type === "chart") {
    const { data } = readChart(block.chart);
    return data ? { type: "chart", data } : null;
  }
  if (block?.type === "image" && block.image) return { type: "image", ...block.image };
  return null;
}

/** Что показать в редакторе: блок целиком вместе с пустыми местами. На пустом слайде видна заготовка шаблона. */
export function editBlock(slide, block, hasText) {
  if (!slide.area) return null;
  if (!block) {
    if (hasText || !slide.start) return null;
    const type = Object.keys(slide.start)[0];
    return editBlock(slide, { type, cards: startCards(slide), table: startTable(slide) });
  }
  if (block.type === "cards") return { type: "cards", items: block.cards.items.map((item, index) => ({ ...item, index })), accent: block.cards.accent };
  if (block.type === "table") return { type: "table", rows: block.table.rows, accent: block.table.accent };
  return readyBlock(slide, block) ?? (block.type === "text" ? null : { type: "blank", text: block.type === "chart" ? "Заполните таблицу под слайдом, график появится здесь" : "Выберите картинку под слайдом" });
}

export const headingKey = (template, slide) => template.id + ":" + slide.id;
export const labelKey = (template, slide, index) => template.id + ":" + slide.id + ":" + index;
export const sizeKey = (template, slide, id) => template.id + "/" + slide.id + "/" + id.replace(/^card:\d+:/u, "card:").replace(/^cell:.*/u, "cell");

/**
 * data: { texts, blocks, sizes }. edit: показать подсказки в пустых местах.
 * Элементы: { type: "text" | "rect" | "table" | "chart" | "image" | "blank", box, … }. У текста автора есть id.
 */
export function buildScene(template, slide, { texts = {}, blocks = {}, sizes = {} }, { edit = false } = {}) {
  const nodes = [];
  const look = template.cards;
  const textOf = key => clean(texts[key]);
  const add = (id, node) => {
    const own = sizes[sizeKey(template, slide, id)];
    const shown = node.text || (edit ? node.hint : "") || "";
    const fit = shown ? fitText(own ? { ...node, sizes: [own] } : node, node.box, shown) : { size: own ?? node.sizes[0], fits: true };
    nodes.push({ type: "text", id, anchor: "t", gap: 0, ...node, ...fit, fits: node.text ? fit.fits : true });
  };

  if (slide.heading) add("heading", { key: headingKey(template, slide), label: "Заголовок", hint: slide.heading.text, text: textOf(headingKey(template, slide)) || slide.heading.text, box: slide.heading.box, style: slide.heading.style, sizes: [slide.heading.style.size, 38, 32, 28, 24].filter(size => size <= slide.heading.style.size), anchor: slide.heading.anchor, ph: "title" });

  const of = role => slide.fields.find(field => field.role === role);
  const body = slide.fields.filter(field => !field.role);
  const field = (item, box = item.box, extra = {}) => add("field:" + item.key, { ...item, text: item.heading ? textOf(item.key).replace(/\s+/gu, " ") : textOf(item.key), box, ph: item.heading ? "title" : slide.fields.indexOf(item) + 1, ...extra });
  const labels = (slide.labels ?? []).map((label, index) => ({ ...label, index }));
  const label = item => add("label:" + item.index, { key: labelKey(template, slide, item.index), label: "Подпись", hint: item.text, text: textOf(labelKey(template, slide, item.index)) || item.text, box: item.box, style: item.style, sizes: [item.style.size], anchor: item.anchor });
  // Подпись стоит в файле перед своим полем: так слайд читается по порядку и вслух, и при повторной загрузке.
  const labelled = item => {
    const at = labels.findIndex(({ before }) => before === item.key);
    if (at >= 0) label(labels.splice(at, 1)[0]);
    field(item);
  };

  const hasText = body.some(({ key }) => textOf(key));
  const block = slide.area ? (edit ? editBlock(slide, blocks[slide.id], hasText) : readyBlock(slide, blocks[slide.id])) : null;
  if (!slide.area) body.forEach(labelled);
  else {
    const lead = of("lead");
    const note = of("note");
    let [x, y, w, h] = slide.area;
    if (lead && (textOf(lead.key) || edit)) field(lead);
    else if (lead) { y -= slide.lift; h += slide.lift; }
    if (note && !textOf(note.key) && !edit) h += slide.drop;
    const written = body.filter(({ key }) => textOf(key));

    if (!block) body.forEach(item => (body.length === 1 ? field(item, [x, y, slide.textWidth ?? w, h]) : labelled(item)));
    else if (written.length && ["chart", "image", "blank"].includes(block.type)) {
      const part = h / written.length;
      written.forEach((item, index) => field(item, [x, y + index * part, slide.side, part]));
      addBlock(block, [x + slide.side + 14, y, w - slide.side - 14, h]);
    } else {
      // Под карточками и таблицей текст идёт колонками: сначала ему нужное место, остальное блоку.
      const shown = written.length ? written : edit && blocks[slide.id] ? body.slice(0, 1) : [];
      const column = shown.length ? (w - 18 * (shown.length - 1)) / shown.length : w;
      const small = item => ({ ...item, sizes: item.sizes.filter(size => size <= 14) });
      const need = written.length ? Math.min(h * 0.42, Math.max(...written.map(item => heightOf(plain(textOf(item.key)), 14, column - 15, item.gap)))) : shown.length ? 26 : 0;
      const used = addBlock(block, [x, y, w, h - (need ? need + 10 : 0)]);
      shown.forEach((item, index) => field(small(item), [x + index * (column + 18), y + used + 10, column, need], written.length ? {} : { hint: "Вывод одной строкой, если нужен" }));
    }
    if (note && (textOf(note.key) || edit)) field(note);
  }
  labels.forEach(label);
  return nodes;

  function addBlock(block, box) {
    if (block.type === "cards") return addCards(block, box);
    if (block.type === "table") return addTable(block, box);
    nodes.push({ ...block, box });
    return box[3];
  }

  function addCards({ items, accent }, [x, y, w, h]) {
    const hints = slide.start?.cards?.items ?? [];
    const has = part => edit || items.some(item => clean(item[part]));
    const hintOf = ({ index }, part) => (part === "label" ? "Подпись" : hints[index]?.[part] ?? (part === "value" ? "Цифра или суть" : "Пояснение"));
    const styles = isDark => ({
      label: { font: look.font, color: isDark ? look.mutedOnDark : look.muted, accent: isDark ? look.accentOnDark : look.accent, bold: true },
      value: { font: look.font, color: isDark ? look.onDark : look.ink, accent: isDark ? look.accentOnDark : look.accent, bold: true },
      text: { font: look.font, color: isDark ? look.onDark : look.ink, accent: isDark ? look.accentOnDark : look.accent }
    });
    const names = { label: "Подпись карточки", value: "Главное в карточке", text: "Текст карточки" };
    const put = (item, part, box, style, options, anchor = "t") => add("card:" + item.index + ":" + part, { label: names[part] + " " + (item.index + 1), hint: hintOf(item, part), text: clean(item[part]), box, style, sizes: options, anchor, gap: part === "text" ? 0.35 : 0 });

    if (items.length === 1) {
      // Одна карточка становится широкой плашкой: слева главное, справа пояснение.
      const [item] = items;
      const isDark = accent === 0;
      const height = Math.min(h, 112);
      const style = styles(isDark);
      nodes.push({ type: "rect", box: [x, y, w, height], fill: isDark ? look.dark : look.fill, radius: 9 });
      const left = has("value") ? w * 0.42 : 0;
      const top = has("label") ? 24 : 0;
      if (top) put(item, "label", [x + left + 14, y + 10, w - left - 32, 24], style.label, [11, 10, 9], "ctr");
      if (left) put(item, "value", [x + 18, y + 8, left - 18, height - 16], style.value, [44, 36, 30, 26, 22, 18, 15], "ctr");
      if (has("text")) put(item, "text", [x + left + 14, y + 10 + top, w - left - 32, height - 20 - top], style.text, [16, 14, 13, 12, 11], top ? "t" : "ctr");
      return height;
    }

    const gap = 18;
    const width = (w - gap * (items.length - 1)) / items.length;
    const inner = width - 22;
    // Размер общий на ряд, иначе карточки пляшут.
    const common = (part, options, height) => Math.min(...items.map(item => fitText({ sizes: options, heading: part === "value", style: { bold: part !== "text" } }, [0, 0, inner, height], clean(item[part]) || (edit ? hintOf(item, part) : "")).size));
    const own = part => sizes[sizeKey(template, slide, "card:0:" + part)];
    const shown = part => items.map(item => plain(clean(item[part]) || (edit ? hintOf(item, part) : "")));
    const valueSize = own("value") ?? common("value", [30, 26, 22, 19, 17, 15], 46);
    const labelHeight = has("label") ? 24 : 0;
    const valueHeight = has("value") ? Math.max(...shown("value").map(text => heightOf(text, valueSize, inner - 15, 0, true))) + 4 : 0;
    const room = h - 22 - labelHeight - valueHeight;
    const textSize = own("text") ?? common("text", [15, 14, 13, 12, 11, 10], room);
    const textHeight = has("text") ? Math.max(...shown("text").map(text => heightOf(text, textSize, inner - 15, 0.35))) + 4 : 0;
    const height = Math.min(h, Math.max(150, 22 + labelHeight + valueHeight + textHeight));
    items.forEach((item, index) => {
      const isDark = index === accent;
      const style = styles(isDark);
      const left = x + index * (width + gap);
      nodes.push({ type: "rect", box: [left, y, width, height], fill: isDark ? look.dark : look.fill, radius: 9 });
      let top = y + 10;
      if (labelHeight) put(item, "label", [left + 11, top, inner, labelHeight], style.label, [11, 10, 9], "ctr");
      top += labelHeight;
      if (valueHeight) put(item, "value", [left + 11, top, inner, valueHeight], style.value, [valueSize]);
      top += valueHeight;
      if (has("text")) put(item, "text", [left + 11, top, inner, y + height - 10 - top], style.text, [textSize]);
    });
    return height;
  }

  function addTable({ rows, accent }, [x, y, w, h]) {
    const columns = rows[0].length;
    const first = columns > 2 ? 1.35 : 1;
    const unit = w / (first + columns - 1);
    const widths = rows[0].map((_, index) => (index ? unit : unit * first));
    const own = sizes[sizeKey(template, slide, "cell:0:0")];
    const heights = size => rows.map(row => Math.max(22, ...row.map((cell, index) => heightOf(plain(clean(cell)), size, widths[index] - 15, 0, true) + 5)));
    const total = size => heights(size).reduce((sum, height) => sum + height, 0);
    const size = own ?? [14, 13, 12, 11, 10, 9].find(size => total(size) <= h) ?? 9;
    const natural = heights(size);
    // Строки немного дышат, если место есть, но не растягиваются на весь слайд.
    const stretch = Math.min(1.7, Math.max(1, h / total(size)));
    const rowHeights = natural.map(height => height * stretch);
    const height = rowHeights.reduce((sum, value) => sum + value, 0);
    const hints = slide.start?.table?.hints ?? [];
    nodes.push({ type: "table", box: [x, y, w, height], widths, rowHeights, size, fits: height <= h + 1,
      rows: rows.map((row, r) => row.map((cell, c) => {
        const isDark = c === accent;
        return { id: "cell:" + r + ":" + c, label: "Строка " + (r + 1) + ", столбец " + (c + 1), text: clean(cell), hint: hints[r ? 1 : 0]?.[c ? 1 : 0] ?? "…",
          fill: isDark ? look.dark : r ? "" : look.fill, left: c === 0,
          style: { font: look.font, bold: r === 0 || c === 0 || isDark, color: isDark ? look.onDark : r === 0 || c === 0 ? look.ink : look.muted, accent: isDark ? look.accentOnDark : look.accent } };
      })) });
    return height;
  }
}
