// Достаёт текст из файла прямо в браузере. Файл никуда не отправляется.
const MAX_BYTES = 20 * 1024 * 1024;

export class FileProblem extends Error {}

// pdf.js отдаёт куски текста. Модулю сверки нужны строки «Поле: значение»,
// поэтому новая строка начинается по признаку конца строки или при сдвиге по высоте.
export function itemsToText(items) {
  const lines = [];
  let line = "";
  let y = null;
  const flush = () => {
    const text = line.replace(/\s+/gu, " ").trim();
    if (text) lines.push(text);
    line = "";
    y = null;
  };
  for (const { str, transform, height = 0, hasEOL } of items) {
    if (typeof str !== "string") continue;
    if (str.trim()) {
      const top = transform[5];
      if (y !== null && Math.abs(top - y) > Math.max(height, 4) * 0.6) flush();
      if (y === null) y = top;
    }
    line += str;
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

export async function readDocument(file) {
  if (file.size > MAX_BYTES) {
    throw new FileProblem("Файл больше 20 МБ. Сожмите PDF или оставьте только нужные страницы.");
  }
  const isPdf = /\.pdf$/iu.test(file.name);
  if (!isPdf && !/\.txt$/iu.test(file.name)) {
    throw new FileProblem("Подойдёт PDF или TXT. Документ Word или презентацию сохраните в PDF.");
  }
  const { pages: raw, date } = isPdf ? await readPdf(file) : { pages: [await file.text()], date: null };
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
