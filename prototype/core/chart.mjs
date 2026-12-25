// График по таблице автора. В файл уходит настоящий график PowerPoint и книга Excel с теми же числами.
import { zip, escapeXml, relations, XML_HEAD } from "./zip.mjs?v=20261226b";

export const chartTypes = { bar: "Столбцы", hbar: "Полосы", line: "Линия", stack: "Доли в столбце", pie: "Круг", funnel: "Воронка" };
export const chartHints = { bar: "Сравнить несколько значений или месяцев.", hbar: "Рейтинг и длинные подписи.", line: "Показать, как менялось со временем.", stack: "Из чего складывается целое: нужны 2–3 столбца чисел.", pie: "Доли целого, до 6 частей.", funnel: "Сколько людей доходит до оплаты, этапы сверху вниз." };
export const MAX_ROWS = 12;
export const MAX_SERIES = 3;
const MAX_PARTS = 6;
// Подписи осей есть только там, где есть сами оси.
export const hasAxes = type => ["bar", "line", "stack"].includes(type);
const isSingle = type => type === "pie" || type === "funnel";

// Числа храним так, как их ввёл автор: «1 200,5».
export const emptyChart = () => ({ type: "bar", title: "", unit: "", series: [""], rows: [0, 1, 2].map(() => ({ label: "", values: [""] })), calc: null });

export function parseNumber(text) {
  const plain = text.replace(/\s/gu, "").replace(/^[−–]/u, "-").replace(",", ".");
  if (!/^-?\d+(?:\.\d+)?$/u.test(plain)) return null;
  const number = Number(plain);
  return Math.abs(number) <= 1e13 ? number : null;
}

/** Диапазон из Excel или Google Таблиц: первый столбец подписи, дальше числа. Строка заголовков становится названиями столбцов. null: это не таблица. */
export function parseTable(text) {
  const grid = text.replace(/\r\n?/gu, "\n").split("\n").filter(line => line.trim()).map(line => line.split("\t").map(cell => cell.trim()));
  const width = Math.max(0, ...grid.map(row => row.length));
  if (width < 2 || !grid.length) return null;
  const number = cell => cell.replace(/₽|руб\.?|%/giu, "").replace(/\u00a0/gu, " ").trim();
  const isHeader = grid.length > 1 && grid[0].slice(1).every(cell => parseNumber(number(cell)) === null);
  const count = Math.min(width - 1, MAX_SERIES);
  const body = isHeader ? grid.slice(1) : grid;
  const columns = Array.from({ length: count }, (_, i) => i + 1);
  return {
    series: columns.map(i => (count === 1 ? "" : isHeader ? grid[0][i] ?? "" : "")),
    title: count === 1 && isHeader ? grid[0][1] ?? "" : "",
    unit: body.every(row => /%\s*$/u.test(row[1] ?? "")) ? "%" : body.every(row => /(?:₽|руб\.?)\s*$/iu.test(row[1] ?? "")) ? "₽" : "",
    rows: body.slice(0, MAX_ROWS).map(row => ({ label: row[0] ?? "", values: columns.map(i => number(row[i] ?? "")) })),
    lost: Math.max(0, body.length - MAX_ROWS) + Math.max(0, width - 1 - MAX_SERIES)
  };
}

/** Готовые данные или причина, почему графика ещё нет. Пустая таблица не ошибка: графика просто нет. */
export function readChart(chart) {
  if (!chart) return { data: null, problem: "" };
  const rows = chart.rows.map((row, index) => ({ ...row, index })).filter(({ label, values }) => label.trim() || values.some(value => value.trim()));
  if (!rows.length) return { data: null, problem: "Заполните таблицу: подпись и число в каждой строке." };
  const fail = problem => ({ data: null, problem });
  for (const [index, { label, values }] of rows.entries()) {
    if (!label.trim()) return fail("Подпишите строку " + (index + 1) + ".");
    for (const [column, value] of values.entries()) {
      if (!value.trim()) return fail("Впишите число для «" + label.trim() + "»" + (values.length > 1 ? ", столбец " + (column + 1) : "") + ".");
      if (parseNumber(value) === null) return fail("«" + value.trim() + "» не число. Пишите цифрами, без единиц: 1 200,5.");
    }
  }
  if (rows.length < 2) return fail("Нужны хотя бы две строки.");
  if (!chart.unit.trim()) return fail("Укажите единицы: ₽, тыс. ₽, шт.");
  if (chart.series.length > 1 && chart.series.some(name => !name.trim())) return fail("Подпишите каждый столбец с числами.");
  if (chart.type === "stack" && chart.series.length < 2) return fail("Для долей добавьте второй столбец с числами.");
  if (chart.type === "stack" && rows.some(({ values }) => values.some(value => parseNumber(value) < 0))) return fail("Доли не бывают отрицательными.");
  if (isSingle(chart.type)) {
    const values = rows.map(({ values }) => parseNumber(values[0]));
    if (chart.series.length > 1) return fail("Для этого вида нужен один столбец с числами, остальные уберите.");
    if (values.some(value => value < 0) || !values.some(Boolean)) return fail("Нужны положительные числа.");
    if (chart.type === "pie" && rows.length > MAX_PARTS) return fail("В круге помещается до " + MAX_PARTS + " частей. Объедините мелкие в «Прочее».");
    const wrong = chart.type === "funnel" ? values.findIndex((value, i) => i && value > values[i - 1]) : -1;
    if (wrong > 0) return fail("В воронке «" + rows[wrong].label.trim() + "» больше предыдущего этапа. Проверьте числа или порядок строк.");
  }
  const title = chart.title.trim();
  const axis = text => (hasAxes(chart.type) ? (text ?? "").trim() : "");
  return {
    problem: "",
    data: {
      type: chart.type, unit: chart.unit.trim(), heading: title, accent: accentOf(chart, rows), axisX: axis(chart.axisX), axisY: axis(chart.axisY),
      title: title ? title + ", " + chart.unit.trim() : chart.unit.trim(),
      labels: rows.map(({ label }) => label.trim()),
      series: chart.series.map((name, column) => ({ name: name.trim() || title || "Значение", values: rows.map(({ values }) => parseNumber(values[column])) }))
    }
  };
}

// Одно значение выделяем цветом: выбранное автором, иначе последнее, а в рейтинге самое большое. −1: без выделения.
function accentOf(chart, rows) {
  if (chart.series.length > 1 || chart.type === "stack" || isSingle(chart.type)) return -1;
  if (Number.isInteger(chart.accent)) return rows.findIndex(({ index }) => index === chart.accent);
  if (chart.type !== "hbar") return rows.length - 1;
  const values = rows.map(({ values }) => parseNumber(values[0]));
  return values.indexOf(Math.max(...values));
}

const decimals = data => Math.max(...data.series.flatMap(({ values }) => values).map(value => (String(value).split(".")[1] ?? "").length));

export const formatValues = data => {
  const digits = decimals(data);
  return value => value.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−");
};

/** Разметка графика в пунктах, общая для превью и файла. Подписи значений стоят у самих столбцов и точек, поэтому шкала нужна только длинной линии. */
export function chartFrame(data, width, height) {
  const isMany = data.type === "line" && (data.labels.length > 6 || data.series.length > 1);
  const showAxis = isMany || Boolean(data.axisY);
  const isFlat = data.type === "hbar" || data.type === "funnel";
  const hasLegend = data.series.length > 1;
  const top = (data.heading ? 42 : 24) + (hasLegend ? 24 : 0);
  if (data.type === "pie") {
    const size = Math.max(40, Math.min(width * 0.5, height - top - 56));
    return { plot: [(width - size) / 2, top + 28, size, size], names: 0, hasLegend: false, legendTop: 0, gapWidth: 0, slot: 0, bar: 0, showAxis: false, labelled: null };
  }
  const names = isFlat ? Math.min(width * 0.36, Math.max(...data.labels.map(label => label.length)) * 7 + 14) : 0;
  const hasNegative = data.series.some(({ values }) => values.some(value => value < 0));
  const left = names || (showAxis ? 58 : 4) + (data.axisY ? 18 : 0);
  const plot = isFlat
    ? [left, top + 4, width - left - (data.type === "funnel" ? 8 : 64), height - top - 8]
    : [left, top + 20, width - left - 8, height - top - 20 - 28 - (hasNegative ? 14 : 0) - (data.axisX ? 18 : 0)];
  const slot = (isFlat ? plot[3] : plot[2]) / data.labels.length;
  const bars = data.type === "stack" ? 1 : data.series.length;
  const cap = data.type === "funnel" ? 46 : data.type === "hbar" ? 24 : bars > 1 ? 40 : 58;
  // Толщину ограничиваем: широкие плиты вместо столбцов выглядят грубо.
  const gapWidth = Math.round(Math.min(500, Math.max(data.type === "funnel" ? 12 : 45, (slot / cap - bars) * 100)));
  return { plot, names, hasLegend, legendTop: top - 22, gapWidth, slot, bar: slot / (bars + gapWidth / 100), showAxis, labelled: isMany ? labelledPoints(data) : null };
}

// На длинной линии подписываем крайние, максимум и минимум, остальное читается по шкале.
const labelledPoints = data => new Set(data.series.flatMap(({ values }) => data.series.length > 1 ? [values.length - 1] : [0, values.length - 1, values.indexOf(Math.max(...values)), values.indexOf(Math.min(...values))]));

/** Где стоит подпись точки: t сверху, r справа, b снизу, l слева. У нескольких линий подписи расходятся, даже если концы рядом. */
export function labelSide(data, s) {
  if (data.series.length === 1) return "t";
  const ends = data.series.map(({ values }) => values.at(-1));
  const rank = ends.map((_, i) => i).sort((a, b) => ends[b] - ends[a] || a - b).indexOf(s);
  if (rank < 2) return rank ? "r" : "t";
  // Внизу у самой оси стоят подписи месяцев.
  return ends[s] > Math.max(...data.series.flatMap(({ values }) => values)) * 0.2 ? "b" : "l";
}

/** Ровная шкала для превью. PowerPoint подбирает свою так же, поэтому в файл её не пишем: после правки чисел она пересчитается. */
export function chartScale(data, height = 160) {
  const values = data.type === "stack" ? data.labels.map((_, i) => data.series.reduce((sum, { values }) => sum + values[i], 0)) : data.series.flatMap(({ values }) => values);
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const rough = (high - low || 1) / Math.min(7, Math.max(2, Math.floor(height / 22) - 1));
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find(part => part * power >= rough) * power;
  return { min: low ? -Math.ceil(-low * 1.05 / step) * step : 0, max: high ? Math.ceil(high * 1.05 / step) * step : low ? 0 : 1, step };
}

/** Оттенки одного цвета для частей круга: части подписаны рядом, цвет только отделяет. */
export function partColors({ colors: [from], tint }, count) {
  const mix = share => [0, 2, 4].map(at => Math.round(parseInt(from.slice(at, at + 2), 16) * (1 - share) + parseInt(tint.slice(at, at + 2), 16) * share).toString(16).padStart(2, "0")).join("").toUpperCase();
  return Array.from({ length: count }, (_, i) => mix(count > 1 ? i / (count - 1) : 0));
}

/* Файлы для .pptx */

const spacer = ({ series: [{ values }] }) => values.map(value => (Math.max(...values) - value) / 2);
const letter = column => String.fromCharCode(65 + column);

export function chartWorkbook(data) {
  const text = (ref, value) => `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
  // Воронку центрирует невидимый отступ. Он записан формулой, поэтому после правки чисел в PowerPoint полосы встанут сами.
  const last = data.labels.length + 1;
  const space = r => data.type === "funnel" ? `<c r="C${r + 2}"><f>(MAX($B$2:$B$${last})-B${r + 2})/2</f><v>${spacer(data)[r]}</v></c>` : "";
  const rows = [
    '<row r="1">' + text("A1", "Подпись") + data.series.map(({ name }, i) => text(letter(i + 1) + "1", name)).join("") + (data.type === "funnel" ? text("C1", "Отступ") : "") + "</row>",
    ...data.labels.map((label, r) => `<row r="${r + 2}">` + text("A" + (r + 2), label) + data.series.map(({ values }, i) => `<c r="${letter(i + 1)}${r + 2}"><v>${values[r]}</v></c>`).join("") + space(r) + "</row>")
  ];
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  return zip([
    ["[Content_Types].xml", XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ["_rels/.rels", relations([["officeDocument", "xl/workbook.xml"]])],
    ["xl/workbook.xml", XML_HEAD + `<workbook xmlns="${main}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", relations([["worksheet", "worksheets/sheet1.xml"]])],
    ["xl/worksheets/sheet1.xml", XML_HEAD + `<worksheet xmlns="${main}"><sheetData>${rows.join("")}</sheetData></worksheet>`]
  ]);
}

// style: { colors: [], tint, ink, muted, grid, font }
export function chartXml(data, style, [width, height] = [530, 300]) {
  const view = chartFrame(data, width, height);
  const digits = decimals(data);
  const format = "#,##0" + (digits ? "." + "0".repeat(digits) : "");
  const last = data.labels.length + 1;
  const isLine = data.type === "line";
  const isStack = data.type === "stack";
  const isFunnel = data.type === "funnel";
  const isPie = data.type === "pie";
  const isHorizontal = data.type === "hbar" || isFunnel;
  const fill = (color, alpha) => `<a:solidFill><a:srgbClr val="${color}">${alpha ? `<a:alpha val="${alpha}"/>` : ""}</a:srgbClr></a:solidFill>`;
  const look = (size, color, bold = 0) => `sz="${size * 100}" b="${bold}">${fill(color)}<a:latin typeface="${style.font}"/><a:cs typeface="${style.font}"/>`;
  const font = (size, color = style.ink, bold = 0) => `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr ${look(size, color, bold)}</a:defRPr></a:pPr><a:endParaRPr lang="ru-RU"/></a:p></c:txPr>`;
  const points = values => `<c:ptCount val="${values.length}"/>` + values.map((value, i) => `<c:pt idx="${i}"><c:v>${typeof value === "string" ? escapeXml(value) : value}</c:v></c:pt>`).join("");
  const place = (x, y, w, h, inner = false) => `<c:layout><c:manualLayout>${inner ? '<c:layoutTarget val="inner"/>' : ""}<c:xMode val="edge"/><c:yMode val="edge"/><c:x val="${(x / width).toFixed(4)}"/><c:y val="${(y / height).toFixed(4)}"/>${w ? `<c:w val="${(w / width).toFixed(4)}"/><c:h val="${(h / height).toFixed(4)}"/>` : ""}</c:manualLayout></c:layout>`;
  const none = "<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>";
  const flags = '<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>';
  const position = s => `<c:dLblPos val="${isLine ? labelSide(data, s) : isStack || isFunnel ? "ctr" : "outEnd"}"/>`;
  const number = `<c:numFmt formatCode="${format}" sourceLinked="0"/>${none}`;
  const labels = s => {
    const accent = data.accent >= 0 ? `<c:dLbl><c:idx val="${data.accent}"/>${number}${font(16, style.ink, 1)}${position(s)}${flags}</c:dLbl>` : "";
    const hidden = view.labelled ? data.labels.map((_, i) => i).filter(i => !view.labelled.has(i) && i !== data.accent).map(i => [i, `<c:dLbl><c:idx val="${i}"/><c:delete val="1"/></c:dLbl>`]) : [];
    const list = [...hidden, ...(accent ? [[data.accent, accent]] : [])].sort(([a], [b]) => a - b).map(([, xml]) => xml).join("");
    return `<c:dLbls>${list}${number}${font(isStack ? 12 : 13, isStack ? "FFFFFF" : data.accent >= 0 ? style.muted : style.ink, isStack ? 1 : 0)}${position(s)}${flags}</c:dLbls>`;
  };
  const refs = ({ name, values }, i) => {
    const column = letter(i + 1);
    return {
      head: `<c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>Sheet1!$${column}$1</c:f><c:strCache>${points([name])}</c:strCache></c:strRef></c:tx>`,
      body: `<c:cat><c:strRef><c:f>Sheet1!$A$2:$A$${last}</c:f><c:strCache>${points(data.labels)}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>Sheet1!$${column}$2:$${column}$${last}</c:f><c:numCache><c:formatCode>General</c:formatCode>${points(values)}</c:numCache></c:numRef></c:val>`
    };
  };
  const ring = (color, size) => `<c:marker><c:symbol val="circle"/><c:size val="${size}"/><c:spPr>${fill(color)}<a:ln w="25400">${fill("FFFFFF")}</a:ln></c:spPr></c:marker>`;
  const series = data.series.map((item, i) => {
    const color = style.colors[i];
    const { head, body } = refs(item, i);
    if (isLine) return `<c:ser>${head}<c:spPr><a:ln w="31750" cap="rnd">${fill(color)}<a:round/></a:ln></c:spPr>${ring(color, 9)}` +
      (data.accent >= 0 ? `<c:dPt><c:idx val="${data.accent}"/>${ring(color, 13)}<c:bubble3D val="0"/></c:dPt>` : "") + labels(i) + body + '<c:smooth val="0"/></c:ser>';
    const base = data.accent >= 0 || isFunnel ? style.tint : color;
    return `<c:ser>${head}<c:spPr>${fill(base)}${isStack ? `<a:ln w="19050">${fill("FFFFFF")}</a:ln>` : ""}</c:spPr><c:invertIfNegative val="0"/>` +
      (data.accent >= 0 ? `<c:dPt><c:idx val="${data.accent}"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/><c:spPr>${fill(color)}</c:spPr></c:dPt>` : "") + labels(i) + body + "</c:ser>";
  }).join("");
  const hidden = () => {
    const { head, body } = refs({ name: "Отступ", values: spacer(data) }, 1);
    return `<c:ser>${head}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:invertIfNegative val="0"/><c:dLbls><c:delete val="1"/></c:dLbls>${body}</c:ser>`;
  };
  const parts = () => {
    const { head, body } = refs(data.series[0], 0);
    const colors = partColors(style, data.labels.length);
    return `<c:pieChart><c:varyColors val="1"/><c:ser>${head}` + colors.map((color, i) => `<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/><c:spPr>${fill(color)}<a:ln w="19050">${fill("FFFFFF")}</a:ln></c:spPr></c:dPt>`).join("") +
      `<c:dLbls><c:numFmt formatCode="0%" sourceLinked="0"/>${none}${font(13)}<c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="1"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showBubbleSize val="0"/><c:separator>, </c:separator><c:showLeaderLines val="0"/></c:dLbls>${body}</c:ser><c:firstSliceAng val="0"/></c:pieChart>`;
  };
  const axes = '<c:axId val="111111111"/><c:axId val="222222222"/>';
  // Одна линия получает мягкую заливку: это вторая, площадная отрисовка того же столбца Excel.
  const isFilled = isLine && data.series.length === 1 && data.series[0].values.every(value => value >= 0);
  const wash = () => {
    const { head, body } = refs(data.series[0], 0);
    const stop = (at, alpha) => `<a:gs pos="${at}"><a:srgbClr val="${style.colors[0]}"><a:alpha val="${alpha}"/></a:srgbClr></a:gs>`;
    return `<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/><c:ser>${head.replace('<c:idx val="0"/><c:order val="0"/>', '<c:idx val="1"/><c:order val="1"/>')}<c:spPr><a:gradFill rotWithShape="1"><a:gsLst>${stop(0, 26000)}${stop(100000, 0)}</a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill><a:ln><a:noFill/></a:ln></c:spPr>${body}</c:ser>${axes}</c:areaChart>`;
  };
  const plot = isPie ? parts() : isLine
    ? (isFilled ? wash() : "") + `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${series}<c:marker val="1"/>${axes}</c:lineChart>`
    : `<c:barChart><c:barDir val="${isHorizontal ? "bar" : "col"}"/><c:grouping val="${isStack || isFunnel ? "stacked" : "clustered"}"/><c:varyColors val="0"/>${isFunnel ? hidden() : ""}${series}<c:gapWidth val="${view.gapWidth}"/>${isStack || isFunnel ? '<c:overlap val="100"/>' : data.series.length > 1 ? '<c:overlap val="-6"/>' : ""}${axes}</c:barChart>`;
  // Шкала начинается с нуля: столбцы и заливка сравниваются по длине.
  const fromZero = data.series.every(({ values }) => values.every(value => value >= 0));
  const line = color => `<c:spPr><a:ln w="9525">${fill(color)}</a:ln></c:spPr>`;
  const titleLine = (text, size, color, bold) => `<a:p><a:pPr algn="l"><a:defRPr sz="${size * 100}" b="${bold}"/></a:pPr><a:r><a:rPr lang="ru-RU" ${look(size, color, bold)}</a:rPr><a:t>${escapeXml(text)}</a:t></a:r></a:p>`;
  const axisTitle = (text, x, y, turn = 0) => text ? `<c:title><c:tx><c:rich><a:bodyPr${turn ? ` rot="${turn * 60000}" vert="horz"` : ""}/><a:lstStyle/>${titleLine(text, 12, style.muted, 0)}</c:rich></c:tx>${place(x, y)}<c:overlay val="1"/></c:title>` : "";
  const [left, top, w, h] = view.plot;
  return XML_HEAD + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:date1904 val="0"/><c:roundedCorners val="0"/><c:chart>' +
    `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/>${data.heading ? titleLine(data.heading, 16, style.ink, 1) : ""}${titleLine(data.unit, 12, style.muted, 0)}</c:rich></c:tx>${place(1, 1)}<c:overlay val="1"/></c:title><c:autoTitleDeleted val="0"/>` +
    `<c:plotArea>${place(...view.plot, true)}${plot}` + (isPie ? "" :
    `<c:catAx><c:axId val="111111111"/><c:scaling><c:orientation val="${isHorizontal ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${isHorizontal ? "l" : "b"}"/>${axisTitle(data.axisX, left + w / 2 - data.axisX.length * 3.2, top + h + 26)}<c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${isHorizontal ? none : line(style.grid)}${font(isHorizontal ? 13 : 12, isHorizontal ? style.ink : style.muted)}<c:crossAx val="222222222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="1"/></c:catAx>` +
    `<c:valAx><c:axId val="222222222"/><c:scaling><c:orientation val="minMax"/>${fromZero ? '<c:min val="0"/>' : ""}</c:scaling><c:delete val="${view.showAxis ? 0 : 1}"/><c:axPos val="${isHorizontal ? "t" : "l"}"/>${view.showAxis ? `<c:majorGridlines>${line(style.grid)}</c:majorGridlines>` : ""}${axisTitle(data.axisY, 0, top + h / 2 - data.axisY.length * 3.2, -90)}<c:numFmt formatCode="${format}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${font(11, style.muted)}<c:crossAx val="111111111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`) + "</c:plotArea>" +
    (view.hasLegend ? `<c:legend><c:legendPos val="t"/>${place(0, view.legendTop, Math.min(width, data.series.reduce((sum, { name }) => sum + name.length * 7.4 + 40, 10)), 22)}<c:overlay val="1"/>${font(12)}</c:legend>` : "") +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>';
}
