// Ровный ответ сам становится блоком слайда: строки «Имя — роль» карточками, «А | Б | В» таблицей, «Октябрь — 80 тыс. ₽» графиком.
// Слова и числа дословные. Если хоть одна строка выбивается из ряда, ответ остаётся текстом.
import { parseNumber } from "./chart.mjs?v=20261226b";

const partsOf = line => line.split(/\s+[—–]\s+/u).map(part => part.trim());

function tableOf(lines) {
  const rows = lines.map(line => line.split("|").map(cell => cell.trim()));
  const width = rows[0].length;
  if (rows.length < 2 || rows.length > 7 || width < 2 || width > 5 || rows.some(row => row.length !== width)) return null;
  return { type: "table", table: { accent: width > 2 ? 1 : -1, rows } };
}

function cardsOf(lines, accent) {
  if (lines.length < 2 || lines.length > 4) return null;
  const items = lines.map(line => {
    const parts = partsOf(line.replace(/^[•✓]\s*/u, ""));
    if (parts.length < 2 || parts.length > 3 || parts.some(part => !part) || parts[0].length > 44) return null;
    return parts.length === 3 ? { label: parts[0], value: parts[1], text: parts[2] } : { label: "", value: parts[0], text: parts[1] };
  });
  return items.every(Boolean) ? { type: "cards", cards: { accent: accent < items.length ? accent : -1, items } } : null;
}

// «Октябрь — 80 тыс. ₽»: подпись, число и одна и та же единица минимум в трёх строках подряд.
function pointOf(line) {
  const parts = partsOf(line);
  const match = parts.length === 2 && /^([−–-]?\d[\d\s]*(?:,\d+)?)\s*(\D.*)$/u.exec(parts[1]);
  return match && parseNumber(match[1]) !== null ? { label: parts[0], value: match[1].trim(), unit: match[2].trim() } : null;
}

function chartOf(lines) {
  const points = lines.map(pointOf);
  const start = points.findIndex((point, i) => point && [1, 2].every(step => points[i + step]?.unit === point.unit));
  if (start < 0) return null;
  let end = start;
  while (points[end + 1]?.unit === points[start].unit && end - start < 11) end += 1;
  const hasTitle = start > 0 && !points[start - 1] && !/\d/u.test(lines[start - 1]);
  const shown = points.slice(start, end + 1);
  return {
    block: { type: "chart", chart: { type: "bar", title: hasTitle ? lines[start - 1] : "", unit: shown[0].unit, series: [""], rows: shown.map(({ label, value }) => ({ label, values: [value] })), calc: null } },
    rest: [...lines.slice(0, hasTitle ? start - 1 : start), ...lines.slice(end + 1)].join("\n")
  };
}

/** { block, rest }: блок и строки, которые в него не вошли. null: ответ лучше оставить текстом. */
export function autoBlock(text, { accent = -1, chart = false } = {}) {
  const lines = (text ?? "").split("\n").map(line => line.trim()).filter(Boolean);
  if (!lines.length) return null;
  const found = chart && chartOf(lines);
  if (found) return found;
  const block = lines.every(line => line.includes("|")) ? tableOf(lines) : cardsOf(lines, accent);
  return block && { block, rest: "" };
}
