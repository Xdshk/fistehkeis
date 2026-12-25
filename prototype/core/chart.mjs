// График по таблице автора. В файл уходит настоящий график PowerPoint и книга Excel с теми же числами.
import { zip, escapeXml, relations, XML_HEAD } from "./zip.mjs?v=20261225l";

export const chartTypes = { bar: "Столбцы, сравнить", line: "Линия, показать динамику" };
export const MAX_ROWS = 12;
export const MAX_SERIES = 3;

// Числа храним так, как их ввёл автор: «1 200,5».
export const emptyChart = () => ({ type: "bar", title: "", unit: "", series: [""], rows: [0, 1, 2].map(() => ({ label: "", values: [""] })), calc: null });

export function parseNumber(text) {
  const plain = text.replace(/\s/gu, "").replace(/^[−–]/u, "-").replace(",", ".");
  if (!/^-?\d+(?:\.\d+)?$/u.test(plain)) return null;
  const number = Number(plain);
  return Math.abs(number) <= 1e13 ? number : null;
}

/** Готовые данные или причина, почему графика ещё нет. Пустая таблица не ошибка: графика просто нет. */
export function readChart(chart) {
  if (!chart) return { data: null, problem: "" };
  const rows = chart.rows.filter(({ label, values }) => label.trim() || values.some(value => value.trim()));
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
  const title = chart.title.trim();
  return {
    problem: "",
    data: {
      type: chart.type, unit: chart.unit.trim(),
      title: title ? title + ", " + chart.unit.trim() : chart.unit.trim(),
      labels: rows.map(({ label }) => label.trim()),
      series: chart.series.map((name, column) => ({ name: name.trim() || title || "Значение", values: rows.map(({ values }) => parseNumber(values[column])) }))
    }
  };
}

const decimals = data => Math.max(...data.series.flatMap(({ values }) => values).map(value => (String(value).split(".")[1] ?? "").length));

export const formatValues = data => {
  const digits = decimals(data);
  return value => value.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−");
};

/* Файлы для .pptx */

const letter = column => String.fromCharCode(65 + column);

export function chartWorkbook(data) {
  const text = (ref, value) => `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
  const rows = [
    '<row r="1">' + text("A1", "Подпись") + data.series.map(({ name }, i) => text(letter(i + 1) + "1", name)).join("") + "</row>",
    ...data.labels.map((label, r) => `<row r="${r + 2}">` + text("A" + (r + 2), label) + data.series.map(({ values }, i) => `<c r="${letter(i + 1)}${r + 2}"><v>${values[r]}</v></c>`).join("") + "</row>")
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

// style: { colors: [], ink, grid, font }
export function chartXml(data, style) {
  const digits = decimals(data);
  const format = "#,##0" + (digits ? "." + "0".repeat(digits) : "");
  const last = data.labels.length + 1;
  const fill = color => `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`;
  const font = (tag, size, bold = 0) => `<c:${tag}><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size * 100}" b="${bold}">${fill(style.ink)}<a:latin typeface="${style.font}"/><a:cs typeface="${style.font}"/></a:defRPr></a:pPr><a:endParaRPr lang="ru-RU"/></a:p></c:${tag}>`;
  const points = values => `<c:ptCount val="${values.length}"/>` + values.map((value, i) => `<c:pt idx="${i}"><c:v>${typeof value === "string" ? escapeXml(value) : value}</c:v></c:pt>`).join("");
  const isLine = data.type === "line";
  const series = data.series.map(({ name, values }, i) => {
    const color = style.colors[i];
    const column = letter(i + 1);
    const look = isLine
      ? `<c:spPr><a:ln w="31750" cap="rnd">${fill(color)}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="8"/><c:spPr>${fill(color)}</c:spPr></c:marker>`
      : `<c:spPr>${fill(color)}</c:spPr><c:invertIfNegative val="0"/>`;
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>Sheet1!$${column}$1</c:f><c:strCache>${points([name])}</c:strCache></c:strRef></c:tx>${look}` +
      `<c:dLbls><c:numFmt formatCode="${format}" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${font("txPr", 12)}<c:dLblPos val="${isLine ? "t" : "outEnd"}"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>` +
      `<c:cat><c:strRef><c:f>Sheet1!$A$2:$A$${last}</c:f><c:strCache>${points(data.labels)}</c:strCache></c:strRef></c:cat>` +
      `<c:val><c:numRef><c:f>Sheet1!$${column}$2:$${column}$${last}</c:f><c:numCache><c:formatCode>General</c:formatCode>${points(values)}</c:numCache></c:numRef></c:val>` +
      (isLine ? '<c:smooth val="0"/>' : "") + "</c:ser>";
  }).join("");
  const axes = '<c:axId val="111111111"/><c:axId val="222222222"/>';
  const plot = isLine
    ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${series}<c:marker val="1"/>${axes}</c:lineChart>`
    : `<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series}<c:gapWidth val="70"/>${axes}</c:barChart>`;
  // Столбцы сравнивают длину, поэтому шкала начинается с нуля.
  const fromZero = !isLine && data.series.every(({ values }) => values.every(value => value >= 0));
  const line = color => `<c:spPr><a:ln w="9525">${fill(color)}</a:ln></c:spPr>`;
  return XML_HEAD + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:date1904 val="0"/><c:roundedCorners val="0"/><c:chart>' +
    `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1400" b="1"/></a:pPr><a:r><a:rPr lang="ru-RU" sz="1400" b="1">${fill(style.ink)}<a:latin typeface="${style.font}"/><a:cs typeface="${style.font}"/></a:rPr><a:t>${escapeXml(data.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>` +
    `<c:plotArea><c:layout/>${plot}` +
    `<c:catAx><c:axId val="111111111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${line(style.grid)}${font("txPr", 12)}<c:crossAx val="222222222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="1"/></c:catAx>` +
    `<c:valAx><c:axId val="222222222"/><c:scaling><c:orientation val="minMax"/>${fromZero ? '<c:min val="0"/>' : ""}</c:scaling><c:delete val="${isLine ? 0 : 1}"/><c:axPos val="l"/>${isLine ? `<c:majorGridlines>${line(style.grid)}</c:majorGridlines>` : ""}<c:numFmt formatCode="${format}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${font("txPr", 11)}<c:crossAx val="111111111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea>` +
    (data.series.length > 1 ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${font("txPr", 12)}</c:legend>` : "") +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>';
}
