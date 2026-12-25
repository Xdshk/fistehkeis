import test from "node:test";
import assert from "node:assert/strict";
import { buildScene } from "./scene.mjs";
import { applyLayout, arrangeSlides, emptyLayout, placeKey, unitBox, unitOf } from "./arrange.mjs";
import { pitchTemplates } from "./pitch-templates/index.mjs";
import { buildPitch } from "./pitch.mjs";

const [idea] = pitchTemplates;
const market = idea.slides.find(({ id }) => id === "market");
const scene = (layout, more = {}) => buildScene(idea, market, { layout: { ...emptyLayout(), ...layout }, ...more }, { edit: true });
const at = part => placeKey(idea, market, part);

test("Часть слайда встаёт ровно туда, куда её поставили, остальные не двигаются", () => {
  const before = scene({});
  for (const unit of new Set(before.map(unitOf))) {
    const box = [100, 120, 300, 150];
    const after = scene({ moves: { [at(unit)]: box } });
    unitBox(after, unit).forEach((value, i) => assert.ok(Math.abs(value - box[i]) < 1, unit + " " + unitBox(after, unit)));
    for (const other of new Set(before.map(unitOf))) if (other !== unit) assert.deepEqual(unitBox(after, other), unitBox(before, other), other);
  }
});

test("Убранное не попадает на слайд, а место без правок совпадает с шаблоном", () => {
  assert.ok(!scene({ hidden: { [at("heading")]: true } }).some(({ id }) => id === "heading"));
  assert.deepEqual(scene({}), buildScene(idea, market, {}, { edit: true }));
});

test("Свои элементы: пустой текст в файл не идёт, плашка и выравнивание остаются", () => {
  const extras = { [at("")]: [
    { id: "a", type: "text", text: "", box: [10, 10, 200, 40] },
    { id: "b", type: "plate", tone: "dark", text: "Итог", box: [20, 60, 200, 60] }
  ] };
  const layout = { ...emptyLayout(), extras, aligns: { [at("own:b")]: "ctr" } };
  const ids = buildScene(idea, market, { layout }).map(unitOf);
  assert.ok(!ids.includes("own:a") && ids.includes("own:b"));
  assert.equal(buildScene(idea, market, { layout }).find(({ id }) => id === "own:b").align, "ctr");
  assert.equal(applyLayout(idea, market, [], { layout, sizes: {}, edit: true }).filter(({ type }) => type === "text").length, 2);
});

test("Порядок слайдов: перестановка, свой слайд, неизвестные номера пропускаются", () => {
  const ids = idea.slides.map(({ id }) => id);
  const next = arrangeSlides(idea, [ids[2], "own-abc", "нет такого", ids[0]]);
  assert.deepEqual(next.slides.map(({ id }) => id), [ids[2], "own-abc", ids[0]]);
  assert.ok(next.slides[1].fields.every(({ key }) => key.startsWith("own-abc")));
  assert.equal(arrangeSlides(idea, ["нет такого"]), idea);
});

test("Две картинки и график на одном слайде получают разные связи в файле", () => {
  const src = "data:image/jpeg;base64,/9j/2Q==";
  const picture = id => ({ id, type: "image", src, width: 10, height: 10, box: [10, 10, 50, 50] });
  const chart = { type: "bar", title: "", unit: "шт.", series: [""], rows: [{ label: "А", values: ["1"] }, { label: "Б", values: ["2"] }], calc: null };
  const images = Object.fromEntries(Object.keys(idea.images).map(key => [key, new Uint8Array([1])]));
  const draft = { blocks: { market: { type: "chart", chart } }, layout: { ...emptyLayout(), extras: { [at("")]: [picture("a"), picture("b")] } } };
  const file = Buffer.from(buildPitch(idea, draft, { images })).toString("latin1");
  for (const name of ["picture1.jpg", "picture2.jpg", "chart1.xml"]) assert.ok(file.includes(name), name);
});
