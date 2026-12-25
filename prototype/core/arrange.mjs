// Правки раскладки поверх шаблона: что автор подвинул, убрал и добавил, и порядок слайдов. Размеры в пунктах, слайд 960×540.
import { plain, fitText, tableHeights, TABLE_SIZES } from "./text-fit.mjs?v=20261226a";

/*
  layout: {
    moves:  { место: [x, y, ширина, высота] },
    hidden: { место: true },
    aligns: { место текста: "ctr" | "r" },
    extras: { "шаблон/слайд": [{ id, type: "text" | "plate" | "image", box, text?, tone?, src?, width?, height? }] }
  }
  Место: "шаблон/слайд/часть". Часть двигается целиком: "heading", "field:ключ", "label:0", "card:1", "table", "chart", "image", "own:…".
*/
export const emptyLayout = () => ({ moves: {}, hidden: {}, aligns: {}, extras: {} });
export const tones = { light: "Светлая", dark: "Тёмная", accent: "Яркая" };
export const MAX_EXTRAS = 12;

export const unitOf = node => node.unit ?? (node.id ? node.id.replace(/^(card:\d+):.*/u, "$1") : node.type);
export const placeKey = (template, slide, part = "") => template.id + "/" + slide.id + (part && "/" + part);

/** Рамка вокруг всех узлов части. */
export function unitBox(nodes, unit) {
  const boxes = nodes.filter(node => unitOf(node) === unit).map(({ box }) => box);
  if (!boxes.length) return null;
  const [left, top] = [Math.min(...boxes.map(([x]) => x)), Math.min(...boxes.map(([, y]) => y))];
  return [left, top, Math.max(...boxes.map(([x, , w]) => x + w)) - left, Math.max(...boxes.map(([, y, , h]) => y + h)) - top];
}

const fit = (node, box, own, edit) => {
  const shown = node.text || (edit ? node.hint : "") || "";
  // Место стало меньше шаблонного: разрешаем буквы мельче, но не нечитаемые.
  const options = own ? [own] : [...new Set([...node.sizes, 14, 12, 11, 10, 9, 8].filter(size => size <= node.sizes[0]))];
  const result = shown ? fitText({ ...node, sizes: options }, box, shown) : { size: options[0], fits: true };
  return { ...node, box, size: result.size, fits: node.text ? result.fits : true };
};

function movePart(nodes, [x, y, w, h], ownSize, edit) {
  const old = unitBox(nodes, unitOf(nodes[0]));
  const [sx, sy] = [w / old[2], h / old[3]];
  const scaled = ([a, b, c, d]) => [x + (a - old[0]) * sx, y + (b - old[1]) * sy, c * sx, d * sy];
  const plate = nodes.find(({ type }) => type === "rect");
  return nodes.map(node => {
    if (node.type === "table") {
      const widths = node.widths.map(width => width * sx);
      const rows = node.rows.map(row => row.map(({ text }) => text));
      const total = size => tableHeights(rows, widths, size).reduce((sum, height) => sum + height, 0);
      const size = ownSize("cell:0:0") ?? TABLE_SIZES.find(size => total(size) <= h) ?? TABLE_SIZES.at(-1);
      const need = total(size);
      return { ...node, box: [x, y, w, h], widths, size, fits: need <= h + 1, rowHeights: tableHeights(rows, widths, size).map(height => height * h / need) };
    }
    if (node.type !== "text") return { ...node, box: node === plate ? [x, y, w, h] : scaled(node.box) };
    if (!plate || plate.isWide) return fit(node, scaled(node.box), ownSize(node.id), edit);
    // В карточке отступы и строка подписи прежние, а свободное место забирает текст.
    const top = y + node.box[1] - old[1];
    const isLast = node === nodes.at(-1);
    return fit(node, [x + 11, top, Math.max(20, w - 22), Math.max(12, isLast ? y + h - 10 - top : node.box[3])], ownSize(node.id), edit);
  });
}

function extraNodes(template, slide, item, own, edit) {
  const unit = "own:" + item.id;
  if (item.type === "image") return [{ type: "image", unit, box: item.box, src: item.src, width: item.width, height: item.height }];
  const look = template.cards;
  const [x, y, w, h] = item.box;
  const node = { type: "text", id: unit, text: (item.text ?? "").trim(), hint: "Напишите текст", anchor: "t", gap: 0.35, sizes: [18, 16, 14, 13, 12, 11, 10, 9] };
  if (item.type === "text") return [fit({ ...node, label: "Свой текст", style: { ...(slide.fields.find(({ role }) => !role) ?? slide.fields[0]).style, bold: false } }, item.box, own, edit)];
  const [fill, color, accent] = { light: [look.fill, look.ink, look.accent], dark: [look.dark, look.onDark, look.accentOnDark], accent: [template.chartStyle.colors[0], "FFFFFF", "FFFFFF"] }[item.tone] ?? [look.fill, look.ink, look.accent];
  return [{ type: "rect", unit, box: item.box, fill, radius: Math.min(9, w / 2, h / 2) },
    fit({ ...node, label: "Текст плашки", anchor: "ctr", style: { font: look.font, color, accent } }, [x + 8, y + 4, Math.max(16, w - 16), Math.max(12, h - 8)], own, edit)];
}

export function applyLayout(template, slide, nodes, { layout: { moves = {}, hidden = {}, aligns = {}, extras = {} }, sizes, edit }) {
  const key = part => placeKey(template, slide, part);
  const ownSize = id => sizes[key(id.replace(/^card:\d+:/u, "card:").replace(/^cell:.*/u, "cell"))];
  const parts = new Map();
  for (const node of nodes) {
    const unit = unitOf(node);
    if (hidden[key(unit)]) continue;
    parts.set(unit, [...(parts.get(unit) ?? []), node]);
  }
  const placed = [...parts].flatMap(([unit, list]) => (moves[key(unit)] ? movePart(list, moves[key(unit)], ownSize, edit) : list));
  const own = (extras[key()] ?? []).map(item => extraNodes(template, slide, item, ownSize("own:" + item.id), edit))
    // Пустой свой текст в файл не попадает, цветная плашка без слов остаётся.
    .map(list => (edit ? list : list.filter(node => node.type !== "text" || plain(node.text).trim())));
  return [...placed, ...own.flat()].map(node => (node.type === "text" && aligns[key(node.id)] ? { ...node, align: aligns[key(node.id)] } : node));
}

/** Слайды в порядке автора. Свои слайды начинаются с «own-» и строятся по template.blank. */
export function arrangeSlides(template, order) {
  if (!order) return template;
  const slides = order.map(id => template.slides.find(slide => slide.id === id) ?? (/^own-\w+$/u.test(id) ? blankSlide(template, id) : null)).filter(Boolean);
  return slides.length ? { ...template, slides } : template;
}
const blankSlide = ({ blank }, id) => ({ ...blank, id, fields: blank.fields.map(field => ({ ...field, key: id + "-" + (field.role ?? "text") })) });
