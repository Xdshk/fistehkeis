// Достаёт текст из файла прямо в браузере. Файл никуда не отправляется.
const MAX_BYTES = 20 * 1024 * 1024;

export class FileProblem extends Error {}

function formatLine(tokens) {
  const nonEmpty = tokens.filter(token => token.str.trim());
  if (nonEmpty.length === 0) return "";
  let outOfOrder = false;
  let prevLeft = -Infinity;
  for (const token of nonEmpty) {
    if (token.left < prevLeft - 1) {
      outOfOrder = true;
      break;
    }
    prevLeft = token.left;
  }
  if (!outOfOrder) {
    let line = "";
    let right = null;
    for (const { str, left, width, height } of tokens) {
      if (str.trim()) {
        if (right !== null && left - right > Math.max(height, 4) * 1.5) line += "\t";
        right = left + width;
      }
      line += str;
    }
    return line.replace(/\s*\t\s*/gu, "\t").replace(/[^\S\t]+/gu, " ").trim();
  }
  // Фолбэк-глифы вроде «₽» иногда идут в конце потока PDF, хотя их X в середине строки.
  const ordered = [...nonEmpty].sort((a, b) => a.left - b.left);
  let line = "";
  let prev = null;
  for (const token of ordered) {
    const piece = token.str.trim();
    if (prev !== null) {
      const gap = token.left - prev.right;
      const step = Math.max(prev.height, token.height, 4);
      if (gap > step * 1.5) line += "\t";
      else if (gap > step * 0.15 || /\s$/u.test(prev.str) || /^\s/u.test(token.str)) line += " ";
    }
    line += piece;
    prev = token;
  }
  return line.replace(/\s*\t\s*/gu, "\t").replace(/[^\S\t]+/gu, " ").trim();
}

// pdf.js отдаёт куски текста. Модулю сверки нужны строки «Поле: значение»,
// поэтому новая строка начинается по признаку конца строки или при сдвиге по высоте.
export function itemsToText(items) {
  const lines = [];
  let tokens = [];
  let y = null;
  const flush = () => {
    const text = formatLine(tokens);
    if (text) lines.push(text);
    tokens = [];
    y = null;
  };
  for (const { str, transform, width = 0, height = 0, hasEOL } of items) {
    if (typeof str !== "string") continue;
    const left = transform?.[4] ?? 0;
    const top = transform?.[5] ?? 0;
    if (str.trim()) {
      if (y !== null && Math.abs(top - y) > Math.max(height, 4) * 0.6) flush();
      if (y === null) y = top;
    }
    tokens.push({ str, left, right: left + width, width, height });
    if (hasEOL) flush();
  }
  flush();
  return lines.join("\n");
}

// Дата PDF записана как D:20261210143000+03'00'. Часовой пояс учитываем:
// иначе файл, созданный ночью по Москве, получит вчерашний день.
export function pdfDay(value) {
  const match = /^D:(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2})?(?:Z|([+-]\d{2})'?(\d{2})?)?)?/u.exec(value ?? "");
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "00", zoneHour, zoneMinute = "00"] = match;
  const hasZone = zoneHour || match[0].endsWith("Z");
  if (!hour || !hasZone) return [year, month, day].join("-");
  const zone = zoneHour ? zoneHour + ":" + zoneMinute : "Z";
  const time = Date.parse(year + "-" + month + "-" + day + "T" + hour + ":" + minute + ":" + second + zone);
  return Number.isNaN(time) ? null : localDay(time);
}

function localDay(timestamp) {
  const date = new Date(timestamp);
  const pad = number => String(number).padStart(2, "0");
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

// Старый Блокнот сохраняет русский текст в Windows-1251, а не в UTF-8.
async function readText(file) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1251").decode(bytes);
  }
}

async function readPdf(file) {
  const pdfjs = await import("./vendor/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      pages.push(itemsToText((await page.getTextContent()).items));
    }
    const { info } = await pdf.getMetadata();
    return { pages, date: pdfDay(info?.ModDate) ?? pdfDay(info?.CreationDate) };
  } catch (error) {
    if (error?.name === "PasswordException") {
      throw new FileProblem("Файл защищён паролем. Сохраните копию без пароля и загрузите её.");
    }
    if (error?.name === "InvalidPDFException") {
      throw new FileProblem("Файл повреждён или это не PDF. Сохраните документ в PDF заново.");
    }
    throw error;
  } finally {
    await task.destroy();
  }
}

function decodeXmlEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/giu, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/gu, (_, num) => String.fromCodePoint(Number.parseInt(num, 10)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function slideXmlToText(xml) {
  const lines = [];
  for (const [, paragraph] of xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/gu)) {
    const parts = paragraph.split(/<a:br\b[^>]*\/>/gu);
    for (const part of parts) {
      let text = "";
      for (const [, run] of part.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/gu)) {
        text += decodeXmlEntities(run);
      }
      const cleaned = text.replace(/\s+/gu, " ").trim();
      if (cleaned) lines.push(cleaned);
    }
  }
  return lines.join("\n");
}

async function inflateRaw(bytes) {
  if (typeof DecompressionStream !== "function") {
    throw new FileProblem("Этот браузер не умеет открывать PPTX. Сохраните презентацию в PDF.");
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZipEntries(buffer, filter) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) {
    throw new FileProblem("Файл повреждён или это не презентация PPTX. Сохраните её заново или в PDF.");
  }
  const entryCount = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder("utf-8");
  const result = new Map();
  let offset = cdOffset;

  for (let i = 0; i < entryCount; i += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) break;
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    offset += 46 + nameLen + extraLen + commentLen;

    if (!filter(name)) continue;
    if (flags & 1) {
      throw new FileProblem("Презентация защищена паролем. Сохраните копию без пароля и загрузите её.");
    }
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new FileProblem("Файл PPTX повреждён. Сохраните презентацию заново или в PDF.");
    }
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const raw = bytes.subarray(dataStart, dataStart + compSize);
    if (method === 0) result.set(name, raw);
    else if (method === 8) result.set(name, await inflateRaw(raw));
    else throw new FileProblem("Не удалось распаковать PPTX. Сохраните презентацию в PDF.");
  }
  return result;
}

async function readPptx(file) {
  const entries = await readZipEntries(await file.arrayBuffer(), name =>
    /^ppt\/slides\/slide\d+\.xml$/u.test(name) || name === "docProps/core.xml"
  );
  const decoder = new TextDecoder("utf-8");
  const slides = [...entries.entries()]
    .map(([name, data]) => {
      const match = /^ppt\/slides\/slide(\d+)\.xml$/u.exec(name);
      return match ? { number: Number(match[1]), data } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.number - b.number);

  if (slides.length === 0) {
    throw new FileProblem("В файле PPTX не найдено слайдов. Сохраните презентацию заново или в PDF.");
  }
  const pages = slides.map(({ data }) => slideXmlToText(decoder.decode(data)));
  let date = null;
  const core = entries.get("docProps/core.xml");
  if (core) {
    const coreXml = decoder.decode(core);
    const iso = /<dcterms:modified\b[^>]*>([^<]+)<\/dcterms:modified>/u.exec(coreXml)?.[1]
      ?? /<dcterms:created\b[^>]*>([^<]+)<\/dcterms:created>/u.exec(coreXml)?.[1];
    const parsed = iso ? Date.parse(iso.trim()) : Number.NaN;
    if (!Number.isNaN(parsed)) date = localDay(parsed);
  }
  return { pages, date };
}

export async function readDocument(file) {
  if (file.size > MAX_BYTES) {
    throw new FileProblem("Файл больше 20 МБ. Сожмите файл или оставьте только нужные страницы.");
  }
  // На телефоне имя файла иногда приходит без расширения, тогда помогает тип.
  const isPdf = /\.pdf$/iu.test(file.name) || file.type === "application/pdf";
  const isPptx = /\.pptx$/iu.test(file.name)
    || file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  const isTxt = /\.txt$/iu.test(file.name) || file.type === "text/plain";
  if (!isPdf && !isPptx && !isTxt) {
    throw new FileProblem("Подойдёт PDF, PPTX или TXT. Документ Word сохраните в PDF.");
  }
  const { pages: raw, date } = isPdf
    ? await readPdf(file)
    : isPptx
      ? await readPptx(file)
      : { pages: [await readText(file)], date: null };
  // «й» из двух символов, мягкие переносы, BOM и символ «ĸ» (U+0138 из PDF-экспорта Figma/Canva)
  // на вид не отличить от обычных букв, но сравнение и поиск заголовков они ломают.
  const pages = raw.map(text => text
    .normalize("NFC")
    .replaceAll("\u00ad", "")
    .replaceAll("\uFEFF", "")
    .replaceAll("\u0138", "к"));
  return {
    name: file.name,
    date: date ?? localDay(file.lastModified),
    pages,
    hasText: pages.some(text => text.trim())
  };
}
