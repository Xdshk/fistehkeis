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
