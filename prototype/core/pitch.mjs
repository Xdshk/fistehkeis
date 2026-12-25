// Презентация по шаблону «Физтех.Идея 2026»: 13 слайдов, порядок, заголовки и места текста как в шаблоне.
// Файл собирается в браузере. На слайды попадает только то, что подтвердил или вписал автор.
import { sheetIntro } from "./outputs.mjs";

export const pitchSlides = [
  { key: "name", title: "Название проекта", hint: "Как проект называется сейчас." },
  { key: "about", title: "Краткое описание", hint: "Понятное описание проекта в 1–2 строчки. Стоит на титульном слайде под названием." },
  { key: "problem", title: "ПРОБЛЕМА", hint: "Конкретный пользователь, его боль и последствия: деньги, время, риски. Подтвердите статистикой или исследованием." },
  { key: "solution", title: "РЕШЕНИЕ", hint: "Что именно вы делаете, как это решает проблему и в чём выигрыш." },
  { key: "product", title: "ОПИСАНИЕ ПРОДУКТА", hint: "Что за продукт, технология или услуга. Фото, скриншоты и QR-коды добавьте в PowerPoint." },
  { key: "technology", title: "Технология", hint: "Как работает система, ключевые технологические элементы и что сложно повторить." },
  { key: "market", title: "АНАЛИЗ РЫНКА", hint: "На какой рынок ориентируетесь, его объём и темпы роста. Укажите источник цифр." },
  { key: "business", title: "БИЗНЕС-МОДЕЛЬ", hint: "Обязательно покажите, как планируете зарабатывать: кто платит, за что, через какие каналы." },
  { key: "competitors", title: "АНАЛИЗ КОНКУРЕНТОВ", hint: "Прямые и косвенные конкуренты, по каким показателям вы лучше." },
  { key: "finance", title: "ФИНАНСОВЫЕ ПОКАЗАТЕЛИ", hint: "Доходы и расходы, прибыль, точка безубыточности, юнит-экономика." },
  { key: "roadmap", title: "Дорожная карта", hint: "Цели, ближайшие шаги и контрольные точки, что уже достигнуто." },
  { key: "team", title: "Команда проекта", hint: "Кто сейчас в команде, роль и опыт каждого. Кого не хватает и как закроете потребность." },
  { key: "progress", title: "Динамика за акселератор", hint: "Результаты проверки гипотез, разработки и тестов: только то, что уже получено." },
  { key: "contacts", title: "СПАСИБО ЗА ВНИМАНИЕ", label: "Контакты", hint: "Контакты для связи: телеграм, почта или телефон. Попадут только в скачанный файл." }
];

const value = (facts, key) => (facts[key] ?? "").trim();
const titled = (title, text) => title + ":" + (text.includes("\n") ? "\n" : " ") + text;

// Куда относится кусок ответа, решает подпись, под которой он стоял в документе.
const places = {
  problem: [
    ["solution", /^(?:решение|наше решение|наш продукт|что мы делаем|как мы решаем|ценностное)/u],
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
 * Возвращает { ключ слайда: { text, note } }. note объясняет, чего не хватает; пустой слайд остаётся пустым.
 */
export function draftPitch(facts, { parts = {}, economy = null } = {}) {
  const found = { problem: [], solution: [], product: [], audience: [], market: [], business: [] };
  for (const key of ["problem", "audience"]) {
    if (!value(facts, key)) continue;
    const list = parts[key]?.length ? parts[key] : [{ title: "", value: value(facts, key) }];
    for (const { title = "", value: text } of list) {
      const place = places[key].find(([, pattern]) => pattern.test(title ?? ""))?.[0] ?? key;
      found[place].push(text);
    }
  }
  const join = key => found[key].join("\n");
  const problem = join("problem");
  const audience = join("audience");
  // Общее поле «Проблема и решение» не делим сами: угадать границу нельзя.
  const isShared = problem && !found.solution.length;
  const about = sheetIntro(facts).intro;

  const slides = {
    name: { text: value(facts, "name") },
    about: { text: about },
    problem: {
      text: [audience && titled("Для кого", audience), problem].filter(Boolean).join("\n"),
      note: problem ? "" : "Есть только аудитория. Допишите саму проблему."
    },
    solution: { text: join("solution"), note: isShared ? "В листе проблема и решение записаны вместе, текст стоит на слайде «Проблема». Перенесите сюда часть о решении." : "" },
    product: { text: join("product") },
    technology: { text: "" },
    market: { text: join("market") },
    business: { text: join("business") },
    competitors: { text: "" },
    finance: { text: (economy ?? []).join("\n"), note: economy ? "" : "Можно вписать вручную или добавить расчёт на листе: «Рассчитать экономику»." },
    roadmap: { text: value(facts, "ask") },
    team: { text: value(facts, "team") },
    progress: { text: value(facts, "stage") },
    contacts: { text: "" }
  };
  if (!problem && !audience) slides.problem.note = "";
  for (const slide of Object.values(slides)) slide.note ??= "";
  slides.problem.thin = !problem;
  return slides;
}

/* Размер текста: считаем строки по средней ширине букв Arial, чтобы текст не вылез за поле слайда. */

const LETTER = 0.55;
function linesOf(text, size, width) {
  return text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length * size * LETTER / width)), 0);
}

const boxes = {
  about: { width: 600, height: 72, sizes: [18, 16, 14, 12], gap: 0 },
  body: { width: 690, height: 296, sizes: [18, 16, 14, 12], gap: 0.55 }
};

const bodyBox = key => (key === "about" || key === "contacts" ? boxes.about : boxes.body);

export function fitText(key, text) {
  const { width, height, sizes, gap } = bodyBox(key);
  const paragraphs = text.split("\n").length;
  const size = sizes.find(size => linesOf(text, size, width) * size * 1.12 + (paragraphs - 1) * size * gap <= height);
  return { size: size ?? sizes.at(-1), fits: size !== undefined };
}

function nameSize(name) {
  const width = 640;
  return [60, 54, 48, 40, 36, 32, 28, 24, 20].find(size => {
    const longest = Math.max(...name.split(/\s+/u).map(word => word.length));
    return linesOf(name, size * 1.03, width) * size <= 82 && longest * size * 0.63 <= width;
  }) ?? 18;
}

/* XML частей файла. Размеры в пунктах, как в шаблоне 960×540. */

const EMU = 12700;
const BLUE = "010F53";
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const escapeXml = text => text
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu, "")
  .toWellFormed()
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const frame = ([x, y, width, height]) =>
  `<a:xfrm><a:off x="${x * EMU}" y="${y * EMU}"/><a:ext cx="${width * EMU}" cy="${height * EMU}"/></a:xfrm>`;

const font = (face, size, color, bold = false) =>
  `lang="ru-RU" sz="${size * 100}" b="${bold ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="${face}"/><a:cs typeface="${face}"/>`;

function paragraphs(text, style, gap = 0) {
  return text.split("\n").map((line, index) =>
    `<a:p><a:pPr marL="0" indent="0"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="${index ? Math.round(gap * 100) : 0}"/></a:spcBef><a:buNone/></a:pPr>` +
    (line.trim() ? `<a:r><a:rPr ${style}</a:rPr><a:t>${escapeXml(line.trim())}</a:t></a:r>` : `<a:endParaRPr ${style}</a:endParaRPr>`) + "</a:p>").join("");
}

// ph: разметка заполнителя. Пустой заполнитель показывает подсказку шаблона только в режиме правки.
function shape(id, name, ph, box, anchor, content) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${escapeXml(name)}"/><p:cNvSpPr${ph ? "><a:spLocks noGrp=\"1\"/></p:cNvSpPr>" : " txBox=\"1\"/>"}<p:nvPr>${ph}</p:nvPr></p:nvSpPr>` +
    `<p:spPr>${box ? frame(box) : ""}${ph ? "" : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/>'}</p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${content || "<a:p><a:endParaRPr lang=\"ru-RU\"/></a:p>"}</p:txBody></p:sp>`;
}

const tree = shapes => `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree>`;
const picture = '<p:bg><p:bgPr><a:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>';
const relations = list => HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  list.map(([type, target], index) => `<Relationship Id="rId${index + 1}" Type="${type.startsWith("http") ? type : REL + "/" + type}" Target="${target}"/>`).join("") + "</Relationships>";

const TITLE = [65.5, 76, 800, 56];
const BODY = [65.5, 138, 704, 304];
const COVER_LABEL = [41, 318, 400, 40];
const COVER_NAME = [41, 350, 660, 88];
const COVER_ABOUT = [41, 438, 620, 80];
const END_TITLE = [41, 290, 640, 150];

const titlePh = '<p:ph type="title"/>';
const bodyPh = '<p:ph type="body" idx="1"/>';
const promptPh = '<p:ph type="body" idx="1" hasCustomPrompt="1"/>';

// Титул и слайд с контактами синие, остальные светлые.
function slideParts(texts) {
  const cover = {
    title: "Титул", blue: true, prompt: pitchSlides[1].hint, titleBox: COVER_NAME, bodyBox: COVER_ABOUT,
    heading: texts.name, headingStyle: font("Times New Roman", nameSize(texts.name || " "), "FFFFFF", true),
    bodyKey: "about", label: true
  };
  const end = {
    title: "СПАСИБО ЗА ВНИМАНИЕ", blue: true, prompt: "Обязательно оставьте контакты для связи (тг/почта/телефон)", titleBox: END_TITLE, bodyBox: COVER_ABOUT,
    heading: "СПАСИБО ЗА\nВНИМАНИЕ", headingStyle: font("Times New Roman", 60, "FFFFFF", true), bodyKey: "contacts"
  };
  const inner = pitchSlides.slice(2, -1).map(({ key, title, hint }) => ({
    title, prompt: hint, titleBox: TITLE, bodyBox: BODY, heading: title, headingStyle: font("Arial", 44, BLUE, true), bodyKey: key
  }));
  return [cover, ...inner, end];
}

function layoutXml({ title, blue, prompt, titleBox, bodyBox, headingStyle }) {
  const color = blue ? "FFFFFF" : BLUE;
  return HEAD + `<p:sldLayout ${NS} preserve="1" userDrawn="1"><p:cSld name="${escapeXml(title)}">${picture}` + tree(
    shape(2, "Заголовок", titlePh, titleBox, blue ? "ctr" : "b", paragraphs(blue ? "Название проекта" : title, headingStyle)) +
    shape(3, "Текст", promptPh, bodyBox, "t", paragraphs(prompt, font("Arial", 18, color)))
  ) + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>";
}

function slideXml({ blue, heading, headingStyle, bodyKey, label }, text) {
  const { size } = fitText(bodyKey, text);
  const gap = bodyBox(bodyKey).gap * size;
  return HEAD + `<p:sld ${NS}><p:cSld>` + tree(
    shape(2, "Заголовок", titlePh, null, blue ? "ctr" : "b", heading ? paragraphs(heading, headingStyle) : "") +
    shape(3, "Текст", bodyPh, null, "t", text ? paragraphs(text, font("Arial", size, blue ? "FFFFFF" : BLUE), gap) : "") +
    (label ? shape(4, "Подпись", "", COVER_LABEL, "b", paragraphs("ПРОЕКТ", font("Arial", 28, "FFFFFF"))) : "")
  ) + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>";
}

const levels = (tag, size, bold) => `<p:${tag}><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${size}" b="${bold}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:${tag}>`;

function masterXml(count) {
  return HEAD + `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` + tree(
    shape(2, "Заголовок", titlePh, TITLE, "b", paragraphs("Заголовок", font("Arial", 44, BLUE, true))) +
    shape(3, "Текст", bodyPh, BODY, "t", paragraphs("Текст", font("Arial", 18, BLUE)))
  ) + '</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst>' +
    Array.from({ length: count }, (_, i) => `<p:sldLayoutId id="${2147483649 + i}" r:id="rId${i + 1}"/>`).join("") +
    `</p:sldLayoutIdLst><p:txStyles>${levels("titleStyle", 4400, 1)}${levels("bodyStyle", 1800, 0)}${levels("otherStyle", 1800, 0)}</p:txStyles></p:sldMaster>`;
}

const color = (tag, rgb) => `<a:${tag}><a:srgbClr val="${rgb}"/></a:${tag}>`;
const plainFill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const themeXml = HEAD + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Физтех.Идея"><a:themeElements><a:clrScheme name="Физтех.Идея">' +
  [["dk1", BLUE], ["lt1", "FFFFFF"], ["dk2", BLUE], ["lt2", "EEF2FA"], ["accent1", "0A4BD6"], ["accent2", "2FA8F5"], ["accent3", "6F7BA8"], ["accent4", "8FD6FF"], ["accent5", "1D2F87"], ["accent6", "A9B4D6"], ["hlink", "0A4BD6"], ["folHlink", "6F7BA8"]].map(pair => color(...pair)).join("") +
  '</a:clrScheme><a:fontScheme name="Физтех.Идея"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office">' +
  `<a:fillStyleLst>${plainFill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${plainFill}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${plainFill.repeat(3)}</a:bgFillStyleLst>` +
  "</a:fmtScheme></a:themeElements></a:theme>";

/* ZIP без сжатия: картинки уже сжаты, остальное весит мало. */

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = bytes => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

function zip(files) {
  const encoder = new TextEncoder();
  const local = [];
  const central = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path);
    const data = typeof content === "string" ? encoder.encode(content) : content;
    // Общая часть обоих заголовков: версия, флаг UTF-8, без сжатия, дата 1 января 1980, контрольная сумма, размеры.
    const common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true);
    common.setUint16(2, 0x800, true);
    common.setUint16(8, 33, true);
    common.setUint32(10, crc32(data), true);
    common.setUint32(14, data.length, true);
    common.setUint32(18, data.length, true);
    common.setUint16(22, name.length, true);
    const shared = new Uint8Array(common.buffer);
    local.push(new Uint8Array([0x50, 0x4b, 3, 4]), shared, name, data);
    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, offset, true);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), shared, new Uint8Array(tail.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const parts = [...local, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(offset + size + 22);
  let cursor = 0;
  for (const part of parts) { out.set(part, cursor); cursor += part.length; }
  return out;
}

/** texts: { ключ: строка }, images: { cover, slide } — JPEG в Uint8Array. Возвращает готовый .pptx. */
export function buildPitch(texts, images, savedAt = new Date()) {
  const clean = Object.fromEntries(pitchSlides.map(({ key }) => [key, (texts[key] ?? "").replace(/\r\n?/gu, "\n").trim()]));
  clean.name = clean.name.replace(/\s+/gu, " ");
  const parts = slideParts(clean);
  const numbers = parts.map((_, index) => index + 1);
  const type = (path, kind) => `<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.${kind}+xml"/>`;
  const stamp = savedAt.toISOString().replace(/\.\d+Z$/u, "Z");

  return zip([
    ["[Content_Types].xml", HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      type("ppt/presentation.xml", "presentation.main") + type("ppt/slideMasters/slideMaster1.xml", "slideMaster") +
      numbers.map(n => type(`ppt/slideLayouts/slideLayout${n}.xml`, "slideLayout") + type(`ppt/slides/slide${n}.xml`, "slide")).join("") +
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ["_rels/.rels", relations([["officeDocument", "ppt/presentation.xml"], ["http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"]])],
    ["docProps/core.xml", HEAD + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(clean.name)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`],
    ["ppt/presentation.xml", HEAD + `<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>` +
      numbers.map(n => `<p:sldId id="${255 + n}" r:id="rId${n + 1}"/>`).join("") + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'],
    ["ppt/_rels/presentation.xml.rels", relations([["slideMaster", "slideMasters/slideMaster1.xml"], ...numbers.map(n => ["slide", `slides/slide${n}.xml`]), ["theme", "theme/theme1.xml"]])],
    ["ppt/theme/theme1.xml", themeXml],
    ["ppt/slideMasters/slideMaster1.xml", masterXml(parts.length)],
    ["ppt/slideMasters/_rels/slideMaster1.xml.rels", relations([...numbers.map(n => ["slideLayout", `../slideLayouts/slideLayout${n}.xml`]), ["theme", "../theme/theme1.xml"]])],
    ["ppt/media/cover.jpg", images.cover],
    ["ppt/media/slide.jpg", images.slide],
    ...parts.flatMap((part, index) => [
      [`ppt/slideLayouts/slideLayout${index + 1}.xml`, layoutXml(part)],
      [`ppt/slideLayouts/_rels/slideLayout${index + 1}.xml.rels`, relations([["slideMaster", "../slideMasters/slideMaster1.xml"], ["image", `../media/${part.blue ? "cover" : "slide"}.jpg`]])],
      [`ppt/slides/slide${index + 1}.xml`, slideXml(part, clean[part.bodyKey])],
      [`ppt/slides/_rels/slide${index + 1}.xml.rels`, relations([["slideLayout", `../slideLayouts/slideLayout${index + 1}.xml`]])]
    ])
  ]);
}
