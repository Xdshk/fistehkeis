// Презентация из подтверждённых фактов. Что и где стоит на слайдах, описано в pitch-templates/.
// Файл собирается в браузере. На слайды попадает только то, что подтвердил или вписал автор.
import { sheetIntro } from "./outputs.mjs?v=20261225l";
import { sameTitle } from "./application.mjs?v=20261225l";
import { zip, escapeXml, relations, XML_HEAD } from "./zip.mjs?v=20261225l";
import { chartXml, chartWorkbook } from "./chart.mjs?v=20261225l";

const titled = (title, text) => title + ":" + (text.includes("\n") ? "\n" : " ") + text;

/** Строка, в которой только название проекта, ничего не говорит о рынке, команде или стадии. */
export function withoutName(facts) {
  const name = (facts.name ?? "").trim();
  return Object.fromEntries(Object.entries(facts).map(([key, text]) => [key,
    key === "name" || !name ? (text ?? "").trim() : (text ?? "").split("\n").filter(line => !sameTitle(line, name)).join("\n").trim()]));
}

// Куда относится кусок ответа, решает подпись, под которой он стоял в документе.
const places = {
  problem: [
    ["solution", /^(?:решение|наше решение|итоговое решение|наш продукт|что мы делаем|как мы решаем|ценностное)/u],
    ["product", /^(?:описание продукта|о продукте|продукт и решение|как это работает|как работает продукт)/u]
  ],
  audience: [
    ["market", /рын/u],
    ["business", /^(?:бизнес-модель|монетизация|за что платит)/u]
  ]
};

/**
 * facts: подтверждённые поля. parts: { problem, audience } — [{ title, value }] тех же ответов с подписями из документа.
 * economy: строки краткого итога, если автор добавил расчёт.
 * Возвращает { ключ поля: { text, note } }. note объясняет, чего не хватает. Остальные поля шаблонов пустые.
 */
export function draftPitch(source, { parts = {}, economy = null } = {}) {
  const facts = withoutName(source);
  const value = key => facts[key] ?? "";
  const found = { problem: [], solution: [], product: [], audience: [], market: [], business: [] };
  for (const key of ["problem", "audience"]) {
    if (!value(key)) continue;
    const list = parts[key]?.length ? parts[key] : [{ title: "", value: value(key) }];
    for (const { title = "", value: text } of list) {
      const place = places[key].find(([, pattern]) => pattern.test(title ?? ""))?.[0] ?? key;
      const cleaned = withoutName({ name: facts.name, text }).text;
      if (cleaned) found[place].push(cleaned);
    }
  }
  const join = key => found[key].join("\n");
  const problem = join("problem");
  const audience = join("audience");
  // Общее поле «Проблема и решение» не делим сами: угадать границу нельзя.
  const isShared = problem && !found.solution.length;
  const plain = text => ({ text, note: "" });

  return {
    name: plain(value("name")),
    about: plain(sheetIntro(facts).intro),
    problem: {
      // Подпись «Для кого» стоит последней: при повторной загрузке файла она не отрывает текст от заголовка.
      text: [problem, audience && titled("Для кого", audience)].filter(Boolean).join("\n"),
      note: !problem && audience ? "Есть только аудитория. Допишите саму проблему." : "",
      thin: !problem
    },
    solution: { text: join("solution"), note: isShared ? "В листе проблема и решение записаны вместе и стоят в «Проблеме» шаблона «Физтех.Идея». Впишите сюда часть о решении." : "" },
    product: plain(join("product")),
    market: plain(join("market")),
    business: plain(join("business")),
    finance: { text: (economy ?? []).join("\n"), note: economy ? "" : "Можно вписать вручную или добавить расчёт на вкладке «Лист»: «Рассчитать экономику»." },
    roadmap: plain(value("ask")),
    team: plain(value("team")),
    progress: plain(value("stage"))
  };
}

/* Размер текста: считаем строки по средней ширине букв Arial, чтобы текст не вылез за своё место. */

const LETTER = 0.55;
const linesOf = (text, size, width) => text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length * size * LETTER / width)), 0);

export function fitText({ sizes, gap = 0, heading }, [, , boxWidth, height], text) {
  const width = boxWidth - 15;
  const paragraphs = text.split("\n").length;
  const longest = heading ? Math.max(...text.split(/\s+/u).map(word => word.length)) : 0;
  const size = sizes.find(size => linesOf(text, size, width) * size * 1.15 + (paragraphs - 1) * size * gap <= height && longest * size * 0.63 <= width);
  return { size: size ?? sizes.at(-1), fits: size !== undefined };
}

/** Слайд с текстами автора: одно описание для превью и для файла. chart: готовые данные графика или null. */
export function layoutSlide(slide, texts, chart = null) {
  const textOf = key => (texts[key] ?? "").replace(/\r\n?/gu, "\n").trim();
  const hasChart = Boolean(chart && slide.chart);
  const hasText = slide.fields.some(field => !field.heading && textOf(field.key));
  const fields = slide.fields.map(field => {
    const text = field.heading ? textOf(field.key).replace(/\s+/gu, " ") : textOf(field.key);
    const box = hasChart ? slide.chart.fields[field.key] ?? field.box : field.box;
    return { ...field, text, box, moved: box !== field.box, hidden: hasChart && !text, ...(text ? fitText(field, box, text) : { size: field.sizes[0], fits: true }) };
  });
  return { ...slide, fields, chartBox: hasChart ? (hasText ? slide.chart.box : slide.chart.wide) : null };
}

/* XML частей файла. Размеры в пунктах, слайд 960×540. */

const EMU = 12700;
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';

const emu = points => Math.round(points * EMU);
const place = ([x, y, width, height]) => `<a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(width)}" cy="${emu(height)}"/>`;
const frame = (box, rotate = 0) => `<a:xfrm${rotate ? ` rot="${rotate * 60000}"` : ""}>${place(box)}</a:xfrm>`;

const font = ({ font: face, color, bold = false }, size) =>
  `lang="ru-RU" sz="${size * 100}" b="${bold ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="${face}"/><a:cs typeface="${face}"/>`;

function paragraphs(text, style, size, gap = 0) {
  const look = font(style, size);
  return text.split("\n").map((line, index) =>
    `<a:p><a:pPr marL="0" indent="0"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="${index ? Math.round(gap * size * 100) : 0}"/></a:spcBef><a:buNone/></a:pPr>` +
    (line.trim() ? `<a:r><a:rPr ${look}</a:rPr><a:t>${escapeXml(line.trim())}</a:t></a:r>` : `<a:endParaRPr ${look}</a:endParaRPr>`) + "</a:p>").join("");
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
const bodyPh = (index, isPrompt = false) => `<p:ph type="body" idx="${index + 1}"${isPrompt ? ' hasCustomPrompt="1"' : ""}/>`;

const background = slide => `<p:bg><p:bgPr>${slide.image
  ? '<a:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></a:blipFill>' : solid(slide.fill)}<a:effectLst/></p:bgPr></p:bg>`;

function layoutXml(slide) {
  let id = 2;
  const { heading } = slide;
  return XML_HEAD + `<p:sldLayout ${NS} preserve="1" userDrawn="1"><p:cSld name="${escapeXml(slide.title)}">${background(slide)}` + tree(
    (slide.decor ?? []).map(item => decorShape(id++, item)).join("") +
    (heading ? shape(id++, "Заголовок", titlePh, heading.box, heading.anchor, paragraphs(heading.text, heading.style, heading.style.size)) : "") +
    slide.fields.map((field, index) => shape(id++, field.label, field.heading ? titlePh : bodyPh(index, true), field.box, field.anchor ?? "t",
      paragraphs(field.heading ? field.label : field.hint, field.style, field.sizes[0]))).join("")
  ) + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>";
}

function slideXml(slide, chart) {
  let id = 2;
  const { heading } = slide;
  const labels = (slide.labels ?? []).map(label => ({ ...label, isLabel: true }));
  // Надпись стоит в файле перед своим полем: так текст читается по порядку и вслух, и при повторной загрузке.
  const before = field => {
    const index = labels.findIndex(label => label.text === field.label || (field.heading && label.text === "ПРОЕКТ"));
    return index < 0 ? "" : textBox(id++, labels.splice(index, 1)[0]);
  };
  const shapes = (heading ? shape(id++, "Заголовок", titlePh, null, heading.anchor, paragraphs(heading.text, heading.style, heading.style.size)) : "") +
    slide.fields.map((field, index) => before(field) + (field.hidden && !field.heading ? "" : shape(id++, field.label, field.heading ? titlePh : bodyPh(index), field.moved ? field.box : null, field.anchor ?? "t",
      field.text ? paragraphs(field.text, field.style, field.size, field.gap) : ""))).join("") +
    labels.map(label => textBox(id++, label)).join("") +
    (chart ? `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id++}" name="График" descr="${escapeXml(chart.title)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm>${place(slide.chartBox)}</p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId2"/></a:graphicData></a:graphic></p:graphicFrame>` : "");
  return XML_HEAD + `<p:sld ${NS}><p:cSld>${tree(shapes)}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

const levels = (tag, size, bold) => `<p:${tag}><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${size}" b="${bold}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:${tag}>`;

function masterXml(count, ink) {
  const style = { font: "Arial", color: ink };
  return XML_HEAD + `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr>${solid("FFFFFF")}<a:effectLst/></p:bgPr></p:bg>` + tree(
    shape(2, "Заголовок", titlePh, [65.5, 76, 800, 56], "b", paragraphs("Заголовок", { ...style, bold: true }, 40)) +
    shape(3, "Текст", bodyPh(0), [65.5, 138, 704, 304], "t", paragraphs("Текст", style, 18))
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

/**
 * texts: { ключ поля: строка }, charts: { id слайда: данные из readChart }, images: { ключ картинки шаблона: JPEG в Uint8Array }.
 * Возвращает готовый .pptx.
 */
export function buildPitch(template, texts, { images = {}, charts = {}, savedAt = new Date() } = {}) {
  const slides = template.slides.map(slide => layoutSlide(slide, texts, charts[slide.id]));
  const numbers = slides.map((_, index) => index + 1);
  const withChart = slides.filter(slide => slide.chartBox);
  const chartNumber = slide => withChart.indexOf(slide) + 1;
  const type = (path, kind) => `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`;
  const stamp = savedAt.toISOString().replace(/\.\d+Z$/u, "Z");
  const title = (texts.name ?? "").replace(/\s+/gu, " ").trim();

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
    ...withChart.flatMap((slide, index) => [
      [`ppt/charts/chart${index + 1}.xml`, chartXml(charts[slide.id], template.chartStyle)],
      [`ppt/charts/_rels/chart${index + 1}.xml.rels`, relations([["package", `../embeddings/chart${index + 1}.xlsx`]])],
      [`ppt/embeddings/chart${index + 1}.xlsx`, chartWorkbook(charts[slide.id])]
    ]),
    ...slides.flatMap((slide, index) => [
      [`ppt/slideLayouts/slideLayout${index + 1}.xml`, layoutXml(template.slides[index])],
      [`ppt/slideLayouts/_rels/slideLayout${index + 1}.xml.rels`, relations([["slideMaster", "../slideMasters/slideMaster1.xml"], ...(slide.image ? [["image", `../media/${slide.image}.jpg`]] : [])])],
      [`ppt/slides/slide${index + 1}.xml`, slideXml(slide, slide.chartBox ? charts[slide.id] : null)],
      [`ppt/slides/_rels/slide${index + 1}.xml.rels`, relations([["slideLayout", `../slideLayouts/slideLayout${index + 1}.xml`], ...(slide.chartBox ? [["chart", `../charts/chart${chartNumber(slide)}.xml`]] : [])])]
    ])
  ]);
}
