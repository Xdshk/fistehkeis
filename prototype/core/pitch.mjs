// Презентация из подтверждённых фактов. Что и где стоит на слайдах, описано в pitch-templates/.
// Файл собирается в браузере. На слайды попадает только то, что подтвердил или вписал автор.
import { sheetIntro } from "./outputs.mjs?v=20261225p";
import { autoBlock } from "./auto-block.mjs?v=20261225p";
import { sameTitle } from "./application.mjs?v=20261225p";
import { zip, escapeXml, relations, XML_HEAD } from "./zip.mjs?v=20261225p";
import { chartXml, chartWorkbook } from "./chart.mjs?v=20261225p";
import { buildScene } from "./scene.mjs?v=20261225p";
import { richRuns, splitBullet, plain } from "./text-fit.mjs?v=20261225p";

const titled = (title, text) => title + ":" + (text.includes("\n") ? "\n" : " ") + text;

/** Строка, в которой только название проекта, ничего не говорит о рынке, команде или стадии. */
export function withoutName(facts) {
  const name = (facts.name ?? "").trim();
  return Object.fromEntries(Object.entries(facts).map(([key, text]) => [key,
    key === "name" || !name ? (text ?? "").trim() : (text ?? "").split("\n").filter(line => !sameTitle(line, name)).join("\n").trim()]));
}

/**
 * facts: подтверждённые поля. economy: строки краткого итога, если автор добавил расчёт.
 * Возвращает { ключ поля: { text, note, block, rest } }. text: ответ целиком. block: тот же ответ карточками, таблицей или графиком,
 * rest: что рядом с блоком остаётся текстом. note объясняет, чего не хватает. Поля, которых здесь нет, у автора пустые.
 */
export function draftPitch(source, { economy = null } = {}) {
  const facts = withoutName(source);
  const value = key => facts[key] ?? "";
  // main становится блоком, tail: [подпись, ответ] идут под ним строками.
  const slide = (main, tail = [], { note = "", ...options } = {}) => {
    const rest = tail.filter(([, text]) => text).map(([title, text]) => (title ? titled(title, text) : text));
    const auto = main ? autoBlock(main, options) : null;
    return { text: [main, ...rest].filter(Boolean).join("\n"), note, block: auto?.block ?? null, rest: auto ? [auto.rest, ...rest].filter(Boolean).join("\n") : "" };
  };
  const { problem, solution, audience } = Object.fromEntries(["problem", "solution", "audience"].map(key => [key, value(key)]));

  return {
    name: slide(value("name")),
    about: { ...slide(value("about") || sheetIntro({ problem: solution || problem }).intro), block: null },
    problem: {
      // Подпись «Для кого» стоит последней: при повторной загрузке файла она не отрывает текст от заголовка.
      ...slide(problem, [["Для кого", audience]], { note: !problem && audience ? "Есть только аудитория. Допишите саму проблему." : "" }),
      thin: !problem
    },
    solution: slide(solution, [], { note: problem && !solution ? "Решение на «Сверке» пустое. Если оно записано вместе с проблемой, перенесите его в поле «Решение»." : "" }),
    product: slide(value("product")),
    technology: slide(value("technology")),
    market: slide(value("market"), [], { accent: 2 }),
    business: slide(value("business"), [["Каналы привлечения", value("channels")]], { accent: 0 }),
    competitors: slide(value("competitors"), [["Преимущества", value("advantages")]]),
    finance: slide(value("finance"), [["", (economy ?? []).join("\n")]], { chart: true, note: economy ? "" : "Можно вписать вручную или добавить расчёт на вкладке «Лист»: «Рассчитать экономику»." }),
    roadmap: slide(value("roadmap"), [["Запрос", value("ask")]], { accent: 0 }),
    team: slide(value("team")),
    // Имена для титула берём, только если команда записана ровно: «Имя — роль».
    authors: { ...slide((autoBlock(value("team"))?.block.cards?.items ?? []).map(item => item.value).join("\n")), block: null },
    progress: slide(value("results"), [["Стадия", value("stage")]], { accent: 0 }),
    contacts: { ...slide(value("contacts")), block: null }
  };
}

/* XML частей файла. Размеры в пунктах, слайд 960×540. */

const EMU = 12700;
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';

const emu = points => Math.round(points * EMU);
const place = ([x, y, width, height]) => `<a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(width)}" cy="${emu(height)}"/>`;
const frame = (box, rotate = 0) => `<a:xfrm${rotate ? ` rot="${rotate * 60000}"` : ""}>${place(box)}</a:xfrm>`;

const font = ({ font: face, color, bold = false }, size) =>
  `lang="ru-RU" sz="${Math.round(size * 100)}" b="${bold ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="${face}"/><a:cs typeface="${face}"/>`;

function paragraphs(text, style, size, gap = 0, align = "l") {
  return text.split("\n").map((source, index) => {
    const { bullet, line } = splitBullet(source.trim());
    const indent = bullet ? emu(size * 1.05) : 0;
    const runs = richRuns(line).map(run => `<a:r><a:rPr ${font({ ...style, bold: style.bold || run.bold, color: run.accent && style.accent ? style.accent : style.color }, size)}</a:rPr><a:t>${escapeXml(run.text)}</a:t></a:r>`).join("");
    return `<a:p><a:pPr marL="${indent}" indent="${-indent}" algn="${align}"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="${index ? Math.round(gap * size * 100) : 0}"/></a:spcBef>` +
      (bullet ? `<a:buFont typeface="${bullet === "✓" ? "Segoe UI Symbol" : "Arial"}"/><a:buChar char="${bullet}"/>` : "<a:buNone/>") + "</a:pPr>" +
      (runs || `<a:endParaRPr ${font(style, size)}</a:endParaRPr>`) + "</a:p>";
  }).join("");
}

// ph: разметка заполнителя. Пустой заполнитель показывает подсказку шаблона только в режиме правки.
function shape(id, name, ph, box, anchor, content) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${escapeXml(name)}"/><p:cNvSpPr${ph ? "><a:spLocks noGrp=\"1\"/></p:cNvSpPr>" : " txBox=\"1\"/>"}<p:nvPr>${ph}</p:nvPr></p:nvSpPr>` +
    `<p:spPr>${box ? frame(box) : ""}${ph ? "" : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/>'}</p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${content || "<a:p><a:endParaRPr lang=\"ru-RU\"/></a:p>"}</p:txBody></p:sp>`;
}

const solid = color => `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`;
const textBox = (id, { text, box, style, anchor = "t" }) => shape(id, text.replace(/\n/gu, " "), "", box, anchor, paragraphs(text, style, style.size));
const decorShape = (id, item) => item.text ? textBox(id, item)
  : `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Фон ${id}"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr>${frame(item.box, item.rotate)}<a:prstGeom prst="${item.type}"><a:avLst/></a:prstGeom>${item.fill ? solid(item.fill) : "<a:noFill/>"}<a:ln${item.line ? ` w="12700">${solid(item.line)}` : "><a:noFill/>"}</a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ru-RU"/></a:p></p:txBody></p:sp>`;

const tree = shapes => `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree>`;

const titlePh = '<p:ph type="title"/>';
const bodyPh = (index, isPrompt = false) => `<p:ph type="body" idx="${index}"${isPrompt ? ' hasCustomPrompt="1"' : ""}/>`;

const background = slide => `<p:bg><p:bgPr>${slide.image
  ? '<a:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></a:blipFill>' : solid(slide.fill)}<a:effectLst/></p:bgPr></p:bg>`;

function layoutXml(slide) {
  let id = 2;
  const { heading } = slide;
  return XML_HEAD + `<p:sldLayout ${NS} preserve="1" userDrawn="1"><p:cSld name="${escapeXml(slide.title)}">${background(slide)}` + tree(
    (slide.decor ?? []).map(item => decorShape(id++, item)).join("") +
    (heading ? shape(id++, "Заголовок", titlePh, heading.box, heading.anchor, paragraphs(heading.text, heading.style, heading.style.size)) : "") +
    slide.fields.map((field, index) => shape(id++, field.label, field.heading ? titlePh : bodyPh(index + 1, true), field.box, field.anchor ?? "t",
      paragraphs(field.heading ? field.label : field.hint, field.style, field.sizes[0]))).join("")
  ) + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>";
}

const panel = (id, { box: [x, y, w, h], fill, radius }) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Карточка ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${frame([x, y, w, h])}<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.round(radius / Math.min(w, h) * 100000)}"/></a:avLst></a:prstGeom>${solid(fill)}<a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ru-RU"/></a:p></p:txBody></p:sp>`;

const graphic = (id, name, box, uri, content, descr = "") => `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="${name}" descr="${escapeXml(descr)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm>${place(box)}</p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/${uri}">${content}</a:graphicData></a:graphic></p:graphicFrame>`;

function tableXml(id, { box, widths, rowHeights, rows, size }, rule) {
  const edge = (side, color) => `<a:${side} w="${color ? 9525 : 0}">${color ? solid(color) : "<a:noFill/>"}</a:${side}>`;
  return graphic(id, "Таблица", box, "table", `<a:tbl><a:tblPr firstRow="1" firstCol="1"/><a:tblGrid>${widths.map(width => `<a:gridCol w="${emu(width)}"/>`).join("")}</a:tblGrid>` +
    rows.map((row, r) => `<a:tr h="${emu(rowHeights[r])}">` + row.map(cell => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${paragraphs(cell.text, cell.style, size, 0, cell.left ? "l" : "ctr")}</a:txBody><a:tcPr anchor="ctr" marT="25400" marB="25400">${edge("lnL")}${edge("lnR")}${edge("lnT")}${edge("lnB", rule)}${cell.fill ? solid(cell.fill) : "<a:noFill/>"}</a:tcPr></a:tc>`).join("") + "</a:tr>").join("") + "</a:tbl>");
}

/** Картинка вписывается в место целиком, без обрезки. */
export function containBox([x, y, w, h], width, height) {
  const scale = Math.min(w / width, h / height);
  return [x + (w - width * scale) / 2, y + (h - height * scale) / 2, width * scale, height * scale];
}

// Связи слайда: rId1 макет, потом график, если он есть, и картинки по порядку.
function slideXml(nodes, template) {
  let id = 2;
  let picture = nodes.some(({ type }) => type === "chart") ? 3 : 2;
  const shapes = nodes.map(node => {
    if (node.type === "rect") return panel(id++, node);
    if (node.type === "table") return tableXml(id++, node, template.chartStyle.grid);
    if (node.type === "chart") return graphic(id++, "График", node.box, "chart", '<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId2"/>', node.data.title);
    if (node.type === "image") return `<p:pic><p:nvPicPr><p:cNvPr id="${id++}" name="Картинка"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId${picture++}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${frame(containBox(node.box, node.width, node.height))}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
    const ph = node.ph === "title" ? titlePh : node.ph ? bodyPh(node.ph) : "";
    return shape(id++, node.label, ph, node.box, node.anchor, node.text ? paragraphs(node.text, node.style, node.size, node.gap, node.align) : "");
  }).join("");
  return XML_HEAD + `<p:sld ${NS}><p:cSld>${tree(shapes)}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

const levels = (tag, size, bold) => `<p:${tag}><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${size}" b="${bold}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:${tag}>`;

function masterXml(count, ink) {
  const style = { font: "Arial", color: ink };
  return XML_HEAD + `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr>${solid("FFFFFF")}<a:effectLst/></p:bgPr></p:bg>` + tree(
    shape(2, "Заголовок", titlePh, [65.5, 76, 800, 56], "b", paragraphs("Заголовок", { ...style, bold: true }, 40)) +
    shape(3, "Текст", bodyPh(1), [65.5, 138, 704, 304], "t", paragraphs("Текст", style, 18))
  ) + '</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst>' +
    Array.from({ length: count }, (_, i) => `<p:sldLayoutId id="${2147483649 + i}" r:id="rId${i + 1}"/>`).join("") +
    `</p:sldLayoutIdLst><p:txStyles>${levels("titleStyle", 4000, 1)}${levels("bodyStyle", 1800, 0)}${levels("otherStyle", 1800, 0)}</p:txStyles></p:sldMaster>`;
}

const plainFill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
function themeXml({ title, chartStyle: { colors: [first, second, third], ink, grid } }) {
  const scheme = { dk1: ink, lt1: "FFFFFF", dk2: ink, lt2: "F0F1F4", accent1: first, accent2: second, accent3: third, accent4: grid, accent5: ink, accent6: "A9B0BF", hlink: first, folHlink: third };
  const name = escapeXml(title);
  return XML_HEAD + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${name}"><a:themeElements><a:clrScheme name="${name}">` +
    Object.entries(scheme).map(([tag, rgb]) => `<a:${tag}><a:srgbClr val="${rgb}"/></a:${tag}>`).join("") +
    `</a:clrScheme><a:fontScheme name="${name}"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office">` +
    `<a:fillStyleLst>${plainFill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${plainFill}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${plainFill.repeat(3)}</a:bgFillStyleLst>` +
    "</a:fmtScheme></a:themeElements></a:theme>";
}

const bytesOf = dataUrl => Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), char => char.charCodeAt(0));

/**
 * draft: { texts, blocks, sizes, layout } — то же, что показывает редактор. images: { ключ картинки шаблона: JPEG в Uint8Array }.
 * Возвращает готовый .pptx.
 */
export function buildPitch(template, draft, { images = {}, savedAt = new Date() } = {}) {
  const { texts = {} } = draft;
  const slides = template.slides.map(slide => {
    const nodes = buildScene(template, slide, draft);
    return { nodes, image: slide.image, chart: nodes.find(({ type }) => type === "chart"), pictures: nodes.filter(({ type }) => type === "image") };
  });
  const numbers = slides.map((_, index) => index + 1);
  const withChart = slides.filter(slide => slide.chart);
  const pictures = slides.flatMap(slide => slide.pictures);
  const chartNumber = slide => withChart.indexOf(slide) + 1;
  const type = (path, kind) => `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`;
  const stamp = savedAt.toISOString().replace(/\.\d+Z$/u, "Z");
  const title = plain(texts.name ?? "").replace(/\s+/gu, " ").trim();

  return zip([
    ["[Content_Types].xml", XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="xlsx" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>' +
      type("ppt/presentation.xml", "presentationml.presentation.main") + type("ppt/slideMasters/slideMaster1.xml", "presentationml.slideMaster") +
      numbers.map(n => type(`ppt/slideLayouts/slideLayout${n}.xml`, "presentationml.slideLayout") + type(`ppt/slides/slide${n}.xml`, "presentationml.slide")).join("") +
      withChart.map((_, index) => type(`ppt/charts/chart${index + 1}.xml`, "drawingml.chart")).join("") +
      type("ppt/theme/theme1.xml", "theme") + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ["_rels/.rels", relations([["officeDocument", "ppt/presentation.xml"], ["http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"]])],
    ["docProps/core.xml", XML_HEAD + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`],
    ["ppt/presentation.xml", XML_HEAD + `<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>` +
      numbers.map(n => `<p:sldId id="${255 + n}" r:id="rId${n + 1}"/>`).join("") + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'],
    ["ppt/_rels/presentation.xml.rels", relations([["slideMaster", "slideMasters/slideMaster1.xml"], ...numbers.map(n => ["slide", `slides/slide${n}.xml`]), ["theme", "theme/theme1.xml"]])],
    ["ppt/theme/theme1.xml", themeXml(template)],
    ["ppt/slideMasters/slideMaster1.xml", masterXml(slides.length, template.chartStyle.ink)],
    ["ppt/slideMasters/_rels/slideMaster1.xml.rels", relations([...numbers.map(n => ["slideLayout", `../slideLayouts/slideLayout${n}.xml`]), ["theme", "../theme/theme1.xml"]])],
    ...Object.keys(template.images).map(key => [`ppt/media/${key}.jpg`, images[key]]),
    ...pictures.map((picture, index) => [`ppt/media/picture${index + 1}.jpg`, bytesOf(picture.src)]),
    ...withChart.flatMap((slide, index) => [
      [`ppt/charts/chart${index + 1}.xml`, chartXml(slide.chart.data, template.chartStyle, slide.chart.box.slice(2))],
      [`ppt/charts/_rels/chart${index + 1}.xml.rels`, relations([["package", `../embeddings/chart${index + 1}.xlsx`]])],
      [`ppt/embeddings/chart${index + 1}.xlsx`, chartWorkbook(slide.chart.data)]
    ]),
    ...slides.flatMap((slide, index) => [
      [`ppt/slideLayouts/slideLayout${index + 1}.xml`, layoutXml(template.slides[index])],
      [`ppt/slideLayouts/_rels/slideLayout${index + 1}.xml.rels`, relations([["slideMaster", "../slideMasters/slideMaster1.xml"], ...(slide.image ? [["image", `../media/${slide.image}.jpg`]] : [])])],
      [`ppt/slides/slide${index + 1}.xml`, slideXml(slide.nodes, template)],
      [`ppt/slides/_rels/slide${index + 1}.xml.rels`, relations([["slideLayout", `../slideLayouts/slideLayout${index + 1}.xml`], ...(slide.chart ? [["chart", `../charts/chart${chartNumber(slide)}.xml`]] : []), ...slide.pictures.map(picture => ["image", `../media/picture${pictures.indexOf(picture) + 1}.jpg`])])]
    ])
  ]);
}
