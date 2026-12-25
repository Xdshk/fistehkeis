import test from "node:test";
import assert from "node:assert/strict";
import { itemsToText, pdfDay, readDocument, FileProblem } from "./extract.mjs";

const item = (str, y, hasEOL = false) => ({ str, transform: [12, 0, 0, 12, 50, y], height: 12, hasEOL });

test("Куски одной строки склеиваются, новая высота начинает новую строку", () => {
  const items = [item("Стадия:", 700), item(" ", 700), item("Пилот", 700), item("Проект: Стенд", 680)];
  assert.equal(itemsToText(items), "Стадия: Пилот\nПроект: Стенд");
});

test("Признак конца строки работает без сдвига, служебные метки пропускаются", () => {
  assert.equal(itemsToText([item("А: 1", 700, true), { type: "beginMarkedContent" }, item("Б: 2", 700)]), "А: 1\nБ: 2");
});

test("Широкий пропуск между кусками строки становится границей ячейки", () => {
  const cell = (str, x, width) => ({ str, transform: [12, 0, 0, 12, x, 700], width, height: 12, hasEOL: false });
  assert.equal(itemsToText([cell("Команда", 50, 50), cell(" ", 100, 150), cell("2", 250, 7), cell(" ", 257, 3), cell("человека", 260, 50)]), "Команда\t2 человека");
});

test("TXT в Windows-1251 и файл без расширения читаются", async () => {
  const bytes = new Uint8Array([0xCF, 0xE8, 0xEB, 0xEE, 0xF2]);
  assert.deepEqual((await readDocument(new File([bytes], "a.txt"))).pages, ["Пилот"]);
  assert.deepEqual((await readDocument(new File(["Пилот"], "document", { type: "text/plain" }))).pages, ["Пилот"]);
});

test("Небольшой сдвиг надстрочного знака не рвёт строку", () => {
  assert.equal(itemsToText([item("Площадь: 5 м", 700), item("2", 704)]), "Площадь: 5 м2");
});

test("Дата PDF превращается в день, неизвестная остаётся пустой", () => {
  assert.equal(pdfDay("D:20261210143000+03'00'"), "2026-12-10");
  assert.equal(pdfDay("D:20261210"), "2026-12-10");
  assert.equal(pdfDay(undefined), null);
  assert.equal(pdfDay("вчера"), null);
});

test("Ночной файл по Москве не получает вчерашнюю дату из UTC", () => {
  const zone = process.env.TZ;
  process.env.TZ = "Europe/Moscow";
  try {
    assert.equal(pdfDay("D:20261224223000+00'00'"), "2026-12-25");
    assert.equal(pdfDay("D:20261224223000Z"), "2026-12-25");
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

test("Составная «й», мягкий перенос, BOM и символ «ĸ» из PDF не мешают сравнению", async () => {
  const file = new File(["\uFEFFКраткии\u0306 от\u00adвет прое\u0138та"], "a.txt");
  assert.deepEqual((await readDocument(file)).pages, ["Краткий ответ проекта"]);
});

test("TXT читается, чужой формат и большой файл получают понятный отказ", async () => {
  const file = new File(["Стадия: Пилот"], "a.txt", { lastModified: new Date(2026, 8, 1, 12).getTime() });
  assert.deepEqual(await readDocument(file), {
    name: "a.txt", date: "2026-09-01", pages: ["Стадия: Пилот"], hasText: true
  });
  await assert.rejects(readDocument(new File(["x"], "a.docx")), FileProblem);
  await assert.rejects(readDocument({ name: "a.pdf", size: 21 * 1024 * 1024 }), FileProblem);
});

test("Фолбэк-глифы вроде «₽» в конце потока PDF возвращаются на своё место по X", () => {
  const span = (str, x, width, y = 700) => ({ str, transform: [12, 0, 0, 12, x, y], width, height: 12, hasEOL: false });
  const items = [span("Подписка 990 ", 50, 72), span("против 15 900", 136, 78), span("₽", 124, 9)];
  assert.equal(itemsToText(items), "Подписка 990 ₽ против 15 900");
});

// Минимальный валидный ZIP (без сжатия, method = 0) для проверки чтения PPTX без внешних библиотек.
function makeZip(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const cdParts = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(content);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    localParts.push(local);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    cdParts.push(cd);
    offset += local.length;
  }
  const cdSize = cdParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + eocd.length);
  let cursor = 0;
  for (const part of [...localParts, ...cdParts, eocd]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

test("PPTX читается локально по порядку слайдов и берёт дату из свойств файла", async () => {
  const slide = text => `<p:sld xmlns:p="urn:p" xmlns:a="urn:a"><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sld>`;
  const zip = makeZip([
    ["ppt/slides/slide2.xml", slide("Проблема &amp; решение")],
    ["ppt/slides/slide1.xml", slide("Проект: Тест")],
    ["docProps/core.xml", "<cp:coreProperties><dcterms:modified>2026-11-24T12:00:00Z</dcterms:modified></cp:coreProperties>"]
  ]);
  const doc = await readDocument(new File([zip], "pitch.pptx"));
  assert.deepEqual(doc.pages, ["Проект: Тест", "Проблема & решение"]);
  assert.equal(doc.date, "2026-11-24");
  assert.equal(doc.hasText, true);
  await assert.rejects(readDocument(new File(["not a zip"], "broken.pptx")), FileProblem);
});
