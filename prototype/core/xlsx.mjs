// Настоящий .xlsx: листы, форматы чисел и графики Excel. Текст пишется строкой, поэтому «=формула» из поля проекта не выполнится.
import { zip, XML_HEAD, escapeXml, relations } from "./zip.mjs?v=20261225p";
import { chartXml } from "./chart.mjs?v=20261225p";

const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const column = index => (index >= 26 ? String.fromCharCode(64 + Math.floor(index / 26)) : "") + String.fromCharCode(65 + index % 26);
const looks = { colors: ["2F5D50", "B07A1E", "5A6B9A"], tint: "BFD0C9", ink: "1C1C1E", muted: "5F6068", grid: "DCDCE0", font: "Calibri" };
const cell = (row, col, value, style) => {
  const ref = column(col) + row;
  if (value === null || value === undefined || value === "") return style ? `<c r="${ref}" s="${style}"/>` : "";
  if (typeof value === "number") return `<c r="${ref}" s="${style || 2}"><v>${value}</v></c>`;
  return `<c r="${ref}" s="${style || 3}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value).slice(0, 32000))}</t></is></c>`;
};

/** sheets: [{ name, widths, rows: [{ cells: [], kind: "title"|"head"|"" }], charts: [{ data, row }], freeze }] */
export function buildXlsx(sheets) {
  const drawings = sheets.filter(({ charts }) => charts?.length);
  let chartNumber = 0;
  const files = [];
  sheets.forEach((sheet, index) => {
    const n = index + 1;
    const rows = sheet.rows.map(({ cells, kind }, r) => `<row r="${r + 1}">` + cells.map((value, c) => cell(r + 1, c, value, kind === "title" ? 4 : kind === "head" ? 1 : 0)).join("") + "</row>").join("");
    const pane = sheet.freeze ? `<sheetViews><sheetView workbookViewId="0"${n === 1 ? ' tabSelected="1"' : ""}><pane ySplit="${sheet.freeze}" topLeftCell="A${sheet.freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
    const filter = sheet.freeze ? `<autoFilter ref="A${sheet.freeze}:${column(sheet.rows[sheet.freeze - 1].cells.length - 1)}${sheet.rows.length}"/>` : "";
    const drawing = drawings.indexOf(sheet) + 1;
    files.push([`xl/worksheets/sheet${n}.xml`, XML_HEAD + `<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${pane}<cols>${sheet.widths.map((width, c) => `<col min="${c + 1}" max="${c + 1}" width="${width}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData>${filter}<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>${drawing ? '<drawing r:id="rId1"/>' : ""}</worksheet>`]);
    if (!drawing) return;
    files.push([`xl/worksheets/_rels/sheet${n}.xml.rels`, relations([["drawing", `../drawings/drawing${drawing}.xml`]])]);
    const own = sheet.charts.map(({ data, row, dataRow }) => {
      chartNumber += 1;
      // График ссылается на таблицу этого же листа: поправили число, график перерисовался.
      const quoted = "'" + sheet.name.replaceAll("'", "''") + "'!";
      const xml = chartXml(data, looks, [640, 300]).replace(/<c:externalData[^]*?<\/c:externalData>/u, "").replace(/Sheet1!\$([A-Z])\$(\d+)(?::\$[A-Z]\$(\d+))?/gu, (_, letter, from, to) => escapeXml(quoted) + "$" + letter + "$" + (Number(from) + dataRow - 1) + (to ? ":$" + letter + "$" + (Number(to) + dataRow - 1) : ""));
      files.push([`xl/charts/chart${chartNumber}.xml`, xml]);
      return { number: chartNumber, row, title: data.heading };
    });
    files.push([`xl/drawings/_rels/drawing${drawing}.xml.rels`, relations(own.map(({ number }) => ["chart", `../charts/chart${number}.xml`]))]);
    files.push([`xl/drawings/drawing${drawing}.xml`, XML_HEAD + `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` + own.map(({ row, title }, i) =>
      `<xdr:twoCellAnchor><xdr:from><xdr:col>4</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>13</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row + 16}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="${escapeXml(title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="${REL}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join("") + "</xdr:wsDr>"]);
  });
  const type = (path, kind) => `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`;
  return zip([
    ["[Content_Types].xml", XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + type("xl/workbook.xml", "spreadsheetml.sheet.main") + type("xl/styles.xml", "spreadsheetml.styles") +
      sheets.map((_, i) => type(`xl/worksheets/sheet${i + 1}.xml`, "spreadsheetml.worksheet")).join("") + drawings.map((_, i) => type(`xl/drawings/drawing${i + 1}.xml`, "drawing")).join("") + Array.from({ length: chartNumber }, (_, i) => type(`xl/charts/chart${i + 1}.xml`, "drawingml.chart")).join("") + "</Types>"],
    ["_rels/.rels", relations([["officeDocument", "xl/workbook.xml"]])],
    ["xl/workbook.xml", XML_HEAD + `<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${sheets.map(({ name }, i) => `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", relations([...sheets.map((_, i) => ["worksheet", `worksheets/sheet${i + 1}.xml`]), ["styles", "styles.xml"]])],
    ["xl/styles.xml", XML_HEAD + `<styleSheet xmlns="${MAIN}"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEBE4"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="3" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="2" applyFont="1"/></cellXfs></styleSheet>`],
    ...files
  ]);
}

/** Одна ячейка CSV. Текст, похожий на формулу, начинаем с апострофа: Excel покажет его как текст. */
export function csvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value).replace(".", ",");
  const safe = /^[\s]*[=+\-@\t\r]/u.test(value) ? "'" + value : value;
  return /[";\n\r]/u.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}
/** Точка с запятой и метка UTF-8: так русский Excel открывает файл без мастера импорта. */
export const buildCsv = rows => "\ufeff" + rows.map(row => row.map(csvCell).join(";")).join("\r\n") + "\r\n";
