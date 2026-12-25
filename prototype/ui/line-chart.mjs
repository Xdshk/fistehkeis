// Линия одного показателя по датам. Нет данных: разрыв линии и пометка под осью, а не точка на нуле.
const HEIGHT = 280;
const PAD = { top: 34, right: 18, bottom: 34 };

/** Ровный верх шкалы: 1, 2, 2,5 или 5 на степень десяти. */
export function niceTop(max) {
  if (max <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map(step => step * power).find(step => step >= max);
}
const short = value => value >= 1e6 ? (value / 1e6).toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " млн" : value >= 1e4 ? (value / 1e3).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " тыс." : value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
const dayOf = date => new Date(date + "T12:00:00Z").toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" }).replace(".", "");

export function drawLine(holder, { points, label, say, onPoint }) {
  const width = Math.max(280, holder.clientWidth);
  const known = points.filter(({ value }) => value !== null);
  const isWhole = known.every(({ value }) => Number.isInteger(value));
  const raw = niceTop(Math.max(...known.map(({ value }) => value)));
  // Людей и клиентов дробных не бывает: при малых числах деления только целые.
  const parts = isWhole && raw < 4 ? raw : raw % 4 === 0 || raw >= 100 ? 4 : isWhole && raw % 5 === 0 ? 5 : isWhole && raw % 2 === 0 ? 2 : 4;
  const ticks = Array.from({ length: parts + 1 }, (_, index) => (raw / parts) * index);
  const left = 14 + Math.max(...ticks.map(tick => short(tick).length)) * 7;
  const time = points.map(({ date }) => Date.parse(date));
  const span = time.at(-1) - time[0];
  const inner = width - left - PAD.right - 24;
  const x = index => left + 12 + (span ? ((time[index] - time[0]) / span) * inner : inner / 2);
  const y = value => PAD.top + (HEIGHT - PAD.top - PAD.bottom) * (1 - value / raw);

  const lines = [];
  points.forEach(({ value }, index) => {
    if (value === null) { lines.push([]); return; }
    if (!lines.length) lines.push([]);
    lines.at(-1).push(x(index).toFixed(1) + " " + y(value).toFixed(1));
  });
  // Подписи дат не наезжают друг на друга; последняя видна всегда.
  const shown = [];
  for (let index = points.length - 1; index >= 0; index--) if (!shown.length || x(shown.at(-1)) - x(index) > 62) shown.push(index);
  const last = points.findLastIndex(({ value }) => value !== null);
  const anchorOf = place => (place > width - 60 ? "end" : place < left + 30 ? "start" : "middle");

  holder.innerHTML = '<svg width="' + width + '" height="' + HEIGHT + '" role="group">' +
    ticks.map(tick => '<line class="grid" x1="' + left + '" x2="' + width + '" y1="' + y(tick) + '" y2="' + y(tick) + '"/><text class="tick" x="' + (left - 8) + '" y="' + (y(tick) + 4) + '" text-anchor="end">' + short(tick) + "</text>").join("") +
    shown.map(index => '<text class="tick" x="' + x(index) + '" y="' + (HEIGHT - 10) + '" text-anchor="' + anchorOf(x(index)) + '">' + dayOf(points[index].date) + "</text>").join("") +
    lines.filter(line => line.length > 1).map(line => '<path class="line" d="M' + line.join("L") + '"/>').join("") +
    '<text class="last" x="' + x(last) + '" y="' + (y(points[last].value) - 14) + '" text-anchor="' + anchorOf(x(last)) + '">' + say(points[last].value) + "</text>" +
    points.map(({ date, value }, index) => '<g class="point' + (value === null ? " is-missing" : "") + '" tabindex="0" role="img" aria-label="' + dayOf(date) + ": " + say(value) + '" data-index="' + index + '">' +
      '<rect x="' + (x(index) - 14) + '" y="' + PAD.top + '" width="28" height="' + (HEIGHT - PAD.top - PAD.bottom) + '" fill="transparent"/>' +
      (value === null ? '<path class="gap" d="M' + (x(index) - 4) + " " + (y(0) - 4) + "l8 8m0 -8l-8 8" + '"/>' : '<circle cx="' + x(index) + '" cy="' + y(value) + '" r="4.5"/>') + "</g>").join("") + "</svg>";
  holder.firstChild.setAttribute("aria-label", label);
  for (const node of holder.querySelectorAll(".point")) {
    const point = points[Number(node.dataset.index)];
    for (const name of ["pointerenter", "focus", "click"]) node.addEventListener(name, () => onPoint(point));
    for (const name of ["pointerleave", "blur"]) node.addEventListener(name, () => onPoint(null));
  }
}
