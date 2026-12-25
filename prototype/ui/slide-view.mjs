// Превью слайда: рисует ту же раскладку, что уходит в файл, и даёт писать прямо на слайде.
import { buildScene } from "../core/scene.mjs?v=20261226b";
import { richRuns, joinRuns, splitBullet, plain } from "../core/text-fit.mjs?v=20261226b";
import { unitOf } from "../core/arrange.mjs?v=20261226b";
import { containBox } from "../core/pitch.mjs?v=20261226b";
import { chartFrame, chartScale, formatValues, labelSide, partColors } from "../core/chart.mjs?v=20261226b";

const VERSION = "20261226b";
export const imageUrl = (template, key) => new URL("./pitch/" + template.images[key] + "?v=" + VERSION, import.meta.url).href;

const make = (tag, className = "") => Object.assign(document.createElement(tag), { className });
function placed(node, [x, y, width, height]) {
  Object.assign(node.style, { left: x / 9.6 + "%", top: y / 5.4 + "%", width: width / 9.6 + "%", height: height / 5.4 + "%" });
  return node;
}

/* Текст с выделением: из строки в абзацы и обратно */

export function writeRich(node, text, { style, gap = 0 }) {
  node.replaceChildren(...(text ? text.split("\n") : []).map((line, index) => {
    const row = make("p", splitBullet(line).bullet ? "has-bullet" : "");
    if (index && gap) row.style.marginTop = gap + "em";
    for (const run of richRuns(line)) {
      const part = make("span");
      part.textContent = run.text;
      if (run.bold) part.style.fontWeight = 700;
      if (run.accent && style.accent) part.style.color = "#" + style.accent;
      row.append(part);
    }
    if (!plain(line)) row.append(make("br"));
    return row;
  }));
  node.classList.toggle("is-empty", !text);
}

const rgb = hex => "rgb(" + [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16)).join(", ") + ")";

export function readRich(root, style) {
  const lines = [[]];
  let isPending = false;
  const next = () => { if (isPending) lines.push([]); isPending = false; };
  const walk = node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data.replace(/[\u200b\uE001\uE002]/gu, "").replace(/[\u00a0\n\t]/gu, " ");
      if (!text) return;
      next();
      const look = getComputedStyle(node.parentElement);
      const run = { text, bold: !style.bold && Number(look.fontWeight) >= 600, accent: Boolean(style.accent) && style.accent !== style.color && look.color === rgb(style.accent) };
      const last = lines.at(-1).at(-1);
      if (last && last.bold === run.bold && last.accent === run.accent) last.text += text;
      else lines.at(-1).push(run);
      return;
    }
    if (node.nodeName === "BR") {
      next();
      if (node.nextSibling) isPending = true;
      return;
    }
    const isBlock = node !== root && /^(?:P|DIV|LI|UL|OL|H\d)$/u.test(node.nodeName);
    if (isBlock) { if (lines.at(-1).length) isPending = true; next(); }
    node.childNodes.forEach(walk);
    if (isBlock) isPending = true;
  };
  walk(root);
  return lines.map(joinRuns).join("\n").replace(/\s+$/u, "");
}

/* График */

const SVG = "http://www.w3.org/2000/svg";
function svg(tag, props = {}, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}
let gradients = 0;

function chartNode({ data, box }, style) {
  const [, , width, height] = box;
  const view = chartFrame(data, width, height);
  const [left, top, w, h] = view.plot;
  const { min, max, step } = chartScale(data, h);
  const root = svg("svg", { viewBox: `0 0 ${width} ${height}`, class: "slide-chart", "font-family": style.font + ", sans-serif" });
  const say = formatValues(data);
  const color = name => "#" + name;
  const text = (x, y, value, props = {}) => root.append(svg("text", { x, y, "text-anchor": "middle", "font-size": 12, fill: color(style.muted), ...props }, value));
  const short = (label, room) => (label.length > room ? label.slice(0, Math.max(1, room - 1)) + "…" : label);
  const mark = (tag, props, label) => { const node = svg(tag, props); node.append(svg("title", {}, label)); root.append(node); };

  if (data.heading) text(8, 19, data.heading, { "text-anchor": "start", "font-size": 16, "font-weight": 700, fill: color(style.ink) });
  text(8, data.heading ? 35 : 16, data.unit, { "text-anchor": "start" });
  if (view.hasLegend) {
    let x = 12;
    data.series.forEach(({ name }, s) => {
      root.append(svg("rect", { x, y: view.legendTop + 6, width: 8, height: 8, fill: color(style.colors[s]) }));
      text(x + 13, view.legendTop + 14, name, { "text-anchor": "start", fill: color(style.ink) });
      x += name.length * 6.6 + 40;
    });
  }

  if (data.type === "pie") {
    const { values } = data.series[0];
    const total = values.reduce((sum, value) => sum + value, 0);
    const [cx, cy, radius] = [left + w / 2, top + h / 2, w / 2];
    const colors = partColors(style, values.length);
    let from = 0;
    values.forEach((value, i) => {
      const share = value / total;
      const at = (part, r) => [cx + r * Math.sin(2 * Math.PI * part), cy - r * Math.cos(2 * Math.PI * part)];
      const name = data.labels[i] + ": " + say(value) + " " + data.unit;
      if (share > 0.9999) mark("circle", { cx, cy, r: radius, fill: color(colors[i]) }, name);
      else if (share) mark("path", { d: `M${cx} ${cy}L${at(from, radius)}A${radius} ${radius} 0 ${share > 0.5 ? 1 : 0} 1 ${at(from + share, radius)}Z`, fill: color(colors[i]), stroke: "#fff", "stroke-width": 1.5 }, name);
      const [x, y] = at(from + share / 2, radius + 12);
      if (share) text(x, y + 4, data.labels[i] + ", " + Math.round(share * 100) + "%", { "text-anchor": Math.abs(x - cx) < 14 ? "middle" : x > cx ? "start" : "end", "font-size": 13, fill: color(style.ink) });
      from += share;
    });
    return placed(root, box);
  }

  const isFunnel = data.type === "funnel";
  const isFlat = data.type === "hbar" || isFunnel;
  const center = i => (isFlat ? top : left) + view.slot * (i + 0.5);
  if (isFlat) {
    const x = value => left + (value - min) / (max - min) * w;
    const many = data.series.length;
    data.series.forEach((series, s) => series.values.forEach((value, i) => {
      const y = center(i) + (s - many / 2) * view.bar;
      const isMain = i === data.accent;
      if (isFunnel) {
        const space = (Math.max(...series.values) - value) / 2;
        mark("rect", { x: x(space), y, width: Math.max(1, x(value) - x(0)), height: view.bar, fill: color(style.tint) }, data.labels[i] + ": " + say(value) + " " + data.unit);
        text(x(space + value / 2), y + view.bar / 2 + 5, say(value), { "font-size": 13, fill: color(style.ink) });
        return;
      }
      mark("rect", { x: Math.min(x(0), x(value)), y, width: Math.abs(x(value) - x(0)), height: view.bar - (many > 1 ? 1.5 : 0), fill: color(data.accent >= 0 && !isMain ? style.tint : style.colors[s]) }, data.labels[i] + ": " + say(value) + " " + data.unit);
      text(value < 0 ? x(value) - 6 : x(value) + 6, y + view.bar / 2 + 5, say(value), { "text-anchor": value < 0 ? "end" : "start", "font-size": isMain ? 16 : 13, "font-weight": isMain ? 700 : 400, fill: color(isMain || data.accent < 0 ? style.ink : style.muted) });
    }));
    data.labels.forEach((label, i) => text(left - 8, center(i) + 4.5, short(label, Math.floor(left / 6.6)), { "text-anchor": "end", "font-size": 13, fill: color(style.ink) }));
    return placed(root, box);
  }

  if (data.axisX) text(left + w / 2, top + h + 38, data.axisX);
  if (data.axisY) text(12, top + h / 2, data.axisY, { transform: `rotate(-90 12 ${top + h / 2})` });
  const y = value => top + h - (value - min) / (max - min) * h;
  if (view.showAxis) for (let value = min; value <= max + step / 2; value += step) {
    root.append(svg("line", { x1: left, x2: left + w, y1: y(value), y2: y(value), stroke: color(style.grid) }));
    text(left - 8, y(value) + 4, say(Math.round(value / step) * step), { "text-anchor": "end", "font-size": 11 });
  }
  if (data.type === "line") {
    if (data.series.length === 1 && min === 0) {
      const id = "wash" + ++gradients;
      const wash = svg("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 });
      wash.append(svg("stop", { offset: 0, "stop-color": color(style.colors[0]), "stop-opacity": 0.26 }), svg("stop", { offset: 1, "stop-color": color(style.colors[0]), "stop-opacity": 0 }));
      const { values } = data.series[0];
      root.append(wash, svg("polygon", { points: [center(0) + "," + y(0), ...values.map((value, i) => center(i) + "," + y(value)), center(values.length - 1) + "," + y(0)].join(" "), fill: `url(#${id})` }));
    }
    data.series.forEach(({ values }, s) => {
      const side = labelSide(data, s);
      const [dx, dy, align] = { t: [0, -12, "middle"], r: [11, 5, "start"], b: [0, 21, "middle"], l: [-11, 5, "end"] }[side];
      root.append(svg("polyline", { points: values.map((value, i) => center(i) + "," + y(value)).join(" "), fill: "none", stroke: color(style.colors[s]), "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      values.forEach((value, i) => {
        const isMain = i === data.accent;
        mark("circle", { cx: center(i), cy: y(value), r: isMain ? 6.5 : 4.5, fill: color(style.colors[s]), stroke: "#fff", "stroke-width": 2 }, data.labels[i] + ": " + say(value) + " " + data.unit);
        if (!view.labelled || view.labelled.has(i) || isMain) text(center(i) + dx, y(value) + dy, say(value), { "text-anchor": align, "font-size": isMain ? 16 : 13, "font-weight": isMain ? 700 : 400, fill: color(isMain || data.accent < 0 ? style.ink : style.muted) });
      });
    });
  } else {
    const isStack = data.type === "stack";
    const base = data.labels.map(() => 0);
    data.series.forEach(({ values }, s) => values.forEach((value, i) => {
      const isMain = i === data.accent;
      const x = center(i) + (isStack ? -0.5 : s - data.series.length / 2) * view.bar;
      const from = base[i];
      if (isStack) base[i] += value;
      const [a, b] = [y(from), y(from + value)];
      mark("rect", { x, y: Math.min(a, b), width: view.bar - (data.series.length > 1 && !isStack ? 1.5 : 0), height: Math.max(0, Math.abs(a - b) - (isStack ? 1.5 : 0)), fill: color(data.accent >= 0 && !isMain ? style.tint : style.colors[s]) }, data.labels[i] + ": " + say(value) + " " + data.unit);
      text(x + view.bar / 2, isStack ? (a + b) / 2 + 4 : value < 0 ? b + 15 : b - 6, say(value), { "font-size": isStack ? 12 : isMain ? 16 : 13, "font-weight": isStack || isMain ? 700 : 400, fill: isStack ? "#fff" : color(isMain || data.accent < 0 ? style.ink : style.muted) });
    }));
  }
  if (!view.showAxis) root.append(svg("line", { x1: left, x2: left + w, y1: y(0), y2: y(0), stroke: color(style.grid) }));
  data.labels.forEach((label, i) => text(center(i), top + h + 18, short(label, Math.max(3, Math.floor(view.slot / 6.6)))));
  return placed(root, box);
}

/* Слайд */

// Таблица в превью: те же ячейки, что в файле, каждая на своём месте.
function flatten(node) {
  if (node.type !== "table") return [node];
  const [x, y] = node.box;
  let top = y;
  return node.rows.flatMap((row, r) => {
    let left = x;
    const cells = row.map((cell, c) => {
      const item = { ...cell, type: "text", unit: "table", isCell: true, box: [left, top, node.widths[c], node.rowHeights[r]], size: node.size, fits: node.fits, anchor: "ctr" };
      left += node.widths[c];
      return item;
    });
    top += node.rowHeights[r];
    return cells;
  });
}

export const sceneOf = (template, slide, data, options) => buildScene(template, slide, data, options).flatMap(flatten);

const lookOf = ({ style, size }) => ({ fontFamily: style.font + ", sans-serif", fontWeight: style.bold ? 700 : 400, color: "#" + style.color, fontSize: size / 9.6 + "cqw" });

const alignOf = item => ({ ctr: "center", r: "right" })[item.align] ?? "";

function itemNode(item, template, options) {
  const node = drawItem(item, template, options);
  if (options.edit) node.dataset.unit = unitOf(item);
  return node;
}

function drawItem(item, template, { edit, onPage }) {
  if (item.type === "rect") {
    const node = placed(make("i"), item.box);
    Object.assign(node.style, { background: "#" + item.fill, borderRadius: item.radius / 9.6 + "cqw" });
    return node;
  }
  if (item.type === "chart") return chartNode(item, template.chartStyle);
  if (item.type === "image") return Object.assign(placed(make("img"), containBox(item.box, item.width, item.height)), { src: item.src, alt: "" });
  if (item.type === "blank") {
    const node = placed(make("div", "slide-blank"), item.box);
    node.textContent = item.text;
    Object.assign(node.style, { fontFamily: template.chartStyle.font, color: "#" + template.chartStyle.muted });
    return node;
  }
  const node = placed(make("div", "slide-text anchor-" + item.anchor + (item.isCell ? " slide-cell" : "") + (item.isCell && !item.left ? " is-center" : "")), item.box);
  Object.assign(node.style, lookOf(item), { textAlign: alignOf(item) });
  if (item.isCell) Object.assign(node.style, { background: item.fill ? "#" + item.fill : "", borderBottomColor: "#" + template.chartStyle.grid });
  const words = make("div", "slide-words");
  writeRich(words, item.text, item);
  node.append(words);
  if (!edit) return node;
  node.dataset.id = item.id;
  words.dataset.hint = item.hint ?? "Текст";
  if (onPage) Object.assign(words, { contentEditable: "true", spellcheck: true, role: "textbox", ariaMultiLine: "true", ariaLabel: item.label });
  return node;
}

/** edit: показать подсказки; onPage: дать писать прямо на слайде. */
export function slideNode(template, slide, data, { edit = false, onPage = false } = {}) {
  const node = make("div", "slide");
  if (slide.image) node.style.backgroundImage = `url("${imageUrl(template, slide.image)}")`;
  else node.style.backgroundColor = "#" + slide.fill;
  for (const item of slide.decor ?? []) {
    if (item.text) {
      const text = placed(make("div", "slide-text anchor-" + (item.anchor ?? "t")), item.box);
      Object.assign(text.style, lookOf({ ...item, size: item.style.size }));
      text.textContent = item.text;
      node.append(text);
      continue;
    }
    const figure = placed(make("i", "slide-" + item.type), item.box);
    Object.assign(figure.style, { backgroundColor: item.fill ? "#" + item.fill : "", borderColor: item.line ? "#" + item.line : "transparent", rotate: (item.rotate ?? 0) + "deg" });
    node.append(figure);
  }
  const layer = make("div", "slide-layer");
  layer.append(...sceneOf(template, slide, data, { edit }).map(item => itemNode(item, template, { edit, onPage })));
  node.append(layer);
  return node;
}

/** Подвинуть и пересчитать размеры, не трогая набираемый текст. false: состав слайда изменился, нужно рисовать заново. */
export function moveSlide(node, scene) {
  const items = [...node.querySelector(".slide-layer").children];
  if (items.length !== scene.length || scene.some((item, i) => (item.id ?? "") !== (items[i].dataset.id ?? ""))) return false;
  scene.forEach((item, i) => {
    placed(items[i], item.type === "image" ? containBox(item.box, item.width, item.height) : item.box);
    if (item.id) Object.assign(items[i].style, { fontSize: item.size / 9.6 + "cqw", textAlign: alignOf(item) });
  });
  return true;
}
