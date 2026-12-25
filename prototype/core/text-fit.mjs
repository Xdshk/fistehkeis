// Текст слайда: выделение внутри строки и подбор размера под место.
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
export const heightOf = (text, size, width, gap = 0, bold = false) => linesOf(text, size, width, bold) * size * 1.17 + (text.split("\n").length - 1) * size * gap + 7.2;

export function fitText({ sizes, gap = 0, heading, style = {} }, [, , boxWidth, height], raw) {
  const text = plain(raw);
  const width = boxWidth - 15;
  const longest = Math.max(...text.split(/\s+/u).map(word => word.length)) * (style.bold ? 0.63 : 0.56);
  const size = sizes.find(size => heightOf(text, size, width, gap, style.bold) <= height + 1 && (longest * size <= width || (!heading && size === sizes.at(-1))));
  return { size: size ?? sizes.at(-1), fits: size !== undefined };
}

/** Высоты строк таблицы при таком размере букв. */
export const tableHeights = (rows, widths, size) => rows.map(row => Math.max(22, ...row.map((cell, index) => heightOf(plain(cell.trim()), size, widths[index] - 15, 0, true) + 5)));
export const TABLE_SIZES = [14, 13, 12, 11, 10, 9];
