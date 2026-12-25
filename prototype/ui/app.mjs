// Одна версия на все файлы: GitHub Pages кэширует их по отдельности. Меняем вместе с index.html.
import { reviewDocuments, buildDraft, joinLines, sameTitle } from "../core/application.mjs?v=20261225k";
import { forms, demoDocuments as exampleDocuments } from "../core/forms.mjs?v=20261225k";
import { buildSheet, sheetIntro, sheetText, buildMessage, buildApplication, buildOfficeRow, suggestPlace } from "../core/outputs.mjs?v=20261225k";
import { recommendOpportunities, goalLabels } from "../core/opportunities.mjs?v=20261225k";
import { pitchSlides, draftPitch, buildPitch, fitText } from "../core/pitch.mjs?v=20261225k";
import { mountCalculator } from "./economy-form.mjs?v=20261225k";
import { getProxyUrl, setProxyUrl, analyzeViaProxy } from "./ai.mjs?v=20261225k";
import { readDocument, FileProblem } from "./extract.mjs?v=20261225k";

const $ = id => document.getElementById(id);
const PROJECT_KEY = "odna-zayavka:project";
const singleSlotTitle = "Презентация или заявка проекта";
const singleSlotHint = "Вытащим название, проблему, аудиторию, стадию, команду и запрос — дальше поправите детали и получите подборку программ.";
const slotTitles = ["Предыдущая версия", "Свежий файл для сравнения"];
const slotHints = [
  "Старая заявка или прошлая презентация.",
  "Более свежий файл, чтобы увидеть расхождения и устаревшие цифры."
];
// На экране поля называются так же, как в готовом листе.
const fieldTitles = { problem: "Проблема и решение", audience: "Для кого", stage: "Стадия и результат" };
const slots = [{}, {}];      // { doc } | { problem } | { loading: true } | {}
let compareOpen = false;     // по умолчанию один слот; второй открывается по желанию для сравнения версий
const factFields = forms.find(form => form.id === "one-pager").fields;
const applications = forms.filter(form => form.id !== "one-pager");
let used = [];               // [{ doc, slot }] в том порядке, в котором их видит модуль сверки
let review = [];
let answers = {};            // только то, что выбрал или ввёл автор
let choices = {};            // ключ поля: номер варианта или "own"
let ownText = {};
let picked = {};             // ключ поля: откуда автор взял строки
let picking = null;          // { key, label, lines: Map } пока автор выбирает строки в документе
let messages = {};           // правки автора в сообщении, отдельно для каждого адресата
let ai = null;               // { fields, questions, tips } после разбора через прокси
let economy = null;          // строки краткого итога, только после «Добавить расчёт»
let pitchTexts = {};         // тексты слайдов, которые автор поправил сам
let calculator = null;
let saved = readSaved();     // { facts, date } последнего настоящего проекта из этого браузера
let view = "programs";       // открытая вкладка результата
let pending = null;          // { view, value } куда вернуться, когда появятся факты
let catalogMode = null;      // "mine" | "all", null: выбирается по наличию фактов
let goal = "all";

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name in node) node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function readableDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value ?? "")) return "дата не указана";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(/\s*г\.$/u, "");
}

function plural(count, one, few, many) {
  const rule = new Intl.PluralRules("ru").select(count);
  return count + " " + ({ one, few }[rule] ?? many);
}

function show(step) {
  document.title = "Одна заявка";
  for (const screen of document.querySelectorAll(".screen")) screen.hidden = screen.id !== step;
  updateSteps();
  window.scrollTo(0, 0);
  document.querySelector("#" + step + " h1").focus({ preventScroll: true });
}

function updateSteps() {
  const current = document.querySelector(".screen:not([hidden])").id;
  for (const button of document.querySelectorAll(".steps button")) {
    button.disabled = ["review", "draft"].includes(button.dataset.step) && review.length === 0;
    if (button.dataset.step === current) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  }
}

// Новые документы или даты делают прежние ответы неактуальными.
function resetReview() {
  review = [];
  answers = {};
  choices = {};
  ownText = {};
  picked = {};
  picking = null;
  ai = null;
  pitchTexts = {};
  // Расчёт относится к прошлому проекту.
  calculator?.clear();
  openEconomy(false);
  factsChanged();
  $("ai-message").textContent = "";
  $("start-message").textContent = "";
  updateSteps();
}

// Согласие и правки сообщения относятся к тем фактам, которые автор видел.
function factsChanged() {
  messages = {};
  catalogMode = null;
  $("share").checked = false;
}

/* Сохранённый проект: только этот браузер, только факты без файлов */

function readSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(PROJECT_KEY));
    const facts = Object.fromEntries(factFields.map(({ key }) => [key, typeof data.facts[key] === "string" ? data.facts[key].trim() : ""]));
    if (!Object.values(facts).some(Boolean)) return null;
    return { facts, date: /^\d{4}-\d{2}-\d{2}$/u.test(data.date) ? data.date : null };
  } catch {
    return null; // ничего не сохранено или браузер запретил хранилище
  }
}

function saveProject(facts) {
  // Вымышленный пример не должен затереть настоящий проект.
  if (used.some(({ doc }) => doc.example) || !Object.values(facts).some(Boolean) || isRestored()) return;
  saved = { facts, date: today() };
  try { localStorage.setItem(PROJECT_KEY, JSON.stringify(saved)); } catch { /* приватный режим: проект живёт до закрытия вкладки */ }
  renderSaved();
}

// Открыли сохранённое и ничего не меняли: дата проверки остаётся прежней.
function isRestored() {
  const kinds = Object.values(choices);
  return Boolean(saved) && kinds.length > 0 && kinds.every(kind => kind === "saved");
}

const checkedDate = () => readableDate(isRestored() ? saved.date : today());

function renderSaved() {
  $("saved").hidden = !saved;
  if (!saved) return;
  const filled = Object.values(saved.facts).filter(Boolean).length;
  $("saved-name").textContent = saved.facts.name.split("\n")[0] || "Проект без названия";
  $("saved-about").textContent = "Проверен: " + readableDate(saved.date) + ". Заполнено " + filled + " из " + factFields.length + ".";
  $("clear-saved").textContent = "Очистить";
}

function openManual(facts = {}) {
  resetReview();
  used = [];
  review = factFields.map(({ key, label }) => ({ key, label: fieldTitles[key] ?? label, state: "missing", options: [] }));
  for (const [key, value] of Object.entries(facts)) {
    if (!value) continue;
    answers[key] = ownText[key] = value;
    choices[key] = "saved";
  }
  renderReview();
}

function openSaved() {
  openManual(saved.facts);
  view = "programs";
  go("draft");
}

function updateSaved() {
  compareOpen = true;
  slots[0] = { doc: { name: "Сохранённый проект", date: saved.date, pages: [sheetText(saved.facts, readableDate(saved.date))], hasText: true } };
  if (slots[1].doc?.example) slots[1] = {};
  resetReview();
  renderSlots(1);
  $("start-message").textContent = "Сохранённый проект стоит первым. Добавьте свежую презентацию во второй слот и нажмите «Разобрать проект».";
  $("slots").scrollIntoView({ block: "center" });
}

// Удаляем со второго нажатия: вернуть факты будет неоткуда.
function clearSaved() {
  if ($("clear-saved").textContent === "Очистить") {
    $("clear-saved").textContent = "Точно удалить проект?";
    return;
  }
  try { localStorage.removeItem(PROJECT_KEY); } catch { /* хранилище недоступно, значит, и удалять нечего */ }
  if (isRestored()) resetReview();
  saved = null;
  renderSaved();
  $("start-message").textContent = "Проект удалён из этого браузера.";
  $("start").focus({ preventScroll: true });
}

/* Документы */

const letters = ["A", "B"];

// Документ узнаётся по букве, цвет только помогает.
const docMark = slot => el("span", { className: "doc-mark mark-" + slot }, letters[slot]);
const marksOf = slot => used.length > 1 ? [docMark(slot)] : [];

// Первые строки помогают узнать файл, не открывая его.
function excerpt(pages) {
  const page = pages.find(text => text.trim()) ?? "";
  return page.split(/[\r\n]+/u).map(line => line.replace(/\s+/gu, " ").trim()).filter(Boolean).slice(0, 4).join("\n");
}

function renderSlots(focusSlot = null) {
  const showSecond = compareOpen || Boolean(slots[1].doc || slots[1].loading || slots[1].problem);
  const visibleIndices = showSecond ? [0, 1] : [0];
  $("slots").className = "slots" + (showSecond ? "" : " single");

  $("slots").replaceChildren(...visibleIndices.map(index => {
    const slot = slots[index];
    const input = el("input", {
      type: "file",
      accept: ".pdf,.pptx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain",
      id: "file-" + index,
      className: "file"
    });
    input.addEventListener("change", () => input.files[0] && load(index, input.files[0]));
    const { doc } = slot;
    const pick = (text, className) => el("label", { htmlFor: input.id, className: "pick " + className }, text);
    const title = showSecond ? slotTitles[index] : singleSlotTitle;
    const hint = showSecond ? slotHints[index] : singleSlotHint;
    const box = el("div", { className: "slot mark-" + index },
      el("h2", { className: "slot-role" }, ...(showSecond ? [docMark(index)] : []), title));

    if (doc) {
      const date = el("input", { type: "date", value: doc.date ?? "", id: "date-" + index });
      date.addEventListener("change", () => { doc.date = date.value || null; resetReview(); });
      const remove = el("button", { type: "button", className: "text-btn" }, "Убрать");
      remove.addEventListener("click", () => { slots[index] = {}; resetReview(); renderSlots(index); });
      box.append(
        el("p", { className: "file-name" }, doc.name),
        el("p", { className: "slot-pages" }, plural(doc.pages.length, "страница", "страницы", "страниц")),
        doc.hasText
          ? el("p", { className: "folio-excerpt" }, excerpt(doc.pages))
          : el("p", { className: "problem" }, "В файле нет текста, похоже на скан. Ответы можно будет ввести вручную."),
        el("div", { className: "slot-foot" },
          el("div", { className: "date-row" }, el("label", { htmlFor: date.id }, doc.date ? "Дата" : "Укажите дату"), date),
          el("div", { className: "slot-actions" }, input, pick("Заменить файл", "text-btn"), remove))
      );
    } else {
      input.disabled = Boolean(slot.loading);
      box.append(el("p", { className: "slot-hint" }, el("span", { className: "drag-hint" }, "Перетащите PDF, PPTX или TXT сюда. "), hint));
      if (slot.problem) box.append(el("p", { className: "problem", role: "alert" }, slot.problem));
      box.append(el("div", { className: "slot-foot" },
        el("div", { className: "slot-actions" }, input, pick(slot.loading ? "Читаю файл" : "Выбрать PDF, PPTX или TXT", "btn-compact"))));
    }

    box.addEventListener("dragover", event => { event.preventDefault(); box.classList.add("over"); });
    box.addEventListener("dragleave", () => box.classList.remove("over"));
    box.addEventListener("drop", event => {
      event.preventDefault();
      box.classList.remove("over");
      if (event.dataTransfer.files[0]) load(index, event.dataTransfer.files[0]);
    });
    return box;
  }));

  const hasDocuments = slots.some(({ doc }) => doc);
  $("start").textContent = hasDocuments ? "Разобрать проект" : "Загрузить файл";
  $("start-files").hidden = !hasDocuments;

  const bar = $("compare-bar");
  if (!showSecond) {
    const addSecond = el("button", { type: "button", className: "text-btn" }, "Добавить второй файл для сравнения версий");
    addSecond.addEventListener("click", () => { compareOpen = true; renderSlots(1); });
    bar.replaceChildren(addSecond);
  } else if (!slots[1].doc && !slots[1].loading) {
    const hideSecond = el("button", { type: "button", className: "text-btn" }, "Оставить один файл");
    hideSecond.addEventListener("click", () => { compareOpen = false; slots[1] = {}; renderSlots(0); });
    bar.replaceChildren(hideSecond);
  } else {
    bar.replaceChildren();
  }

  if (focusSlot !== null && $("file-" + focusSlot)) $("file-" + focusSlot).focus();
}

async function load(index, file) {
  const slot = { loading: true };
  slots[index] = slot;
  resetReview();
  renderSlots();
  let result;
  try {
    result = { doc: await readDocument(file) };
  } catch (error) {
    if (!(error instanceof FileProblem)) console.error(error);
    result = { problem: error instanceof FileProblem ? error.message : "Не удалось прочитать файл. Сохраните его в PDF заново или выберите другой." };
  }
  if (slots[index] !== slot) return; // пока читали, выбрали другой файл
  slots[index] = result;
  renderSlots(index);
}

function startReview() {
  if (slots.some(slot => slot.loading)) {
    $("start-message").textContent = "Файл ещё читается. Подождите пару секунд.";
    return;
  }
  if (review.length) {
    show("review");
    return;
  }
  used = slots.flatMap(({ doc }, slot) => doc ? [{ doc, slot }] : []);
  if (used.length === 0) {
    $("start-message").textContent = "Загрузите хотя бы один документ или заполните факты вручную.";
    return;
  }
  review = reviewDocuments(factFields, used.map(({ doc: { name, date, pages } }) => ({ name, date, pages })))
    .map(field => ({ ...field, label: fieldTitles[field.key] ?? field.label }));
  renderReview();
  show("review");
}

/* Сверка */

const slotOf = source => used[source.documentIndex].slot;

// Показываем и переносим одно и то же: с подписью, если без неё число непонятно.
const answerOf = option => option.labelled ?? option.value;

function markClass(option) {
  const marks = new Set(option.sources.map(slotOf));
  return marks.size > 1 ? "mark-both" : "mark-" + [...marks][0];
}

// Несколько мест одного документа дополняют друг друга, это не расхождение.
function complements(field) {
  const documentsUsed = new Set(field.options.flatMap(option => option.sources.map(slotOf)));
  return documentsUsed.size === 1 && field.options.some(option => option.combined);
}

function describe(field) {
  if (complements(field)) {
    return "В документе несколько подходящих мест. Возьмите одно или всё вместе.";
  }
  if (field.state === "conflict") return "Ответы расходятся. Какой верен сейчас?";
  if (field.state === "missing" && ai?.fields[field.key]) return "Сами не нашли. Проверьте черновик ИИ по слайду, возьмите строки из документа или впишите ответ.";
  if (field.state === "missing") return "Сами не нашли. Возьмите строки из документа или впишите ответ.";
  const { sources } = field.options[0];
  if (new Set(sources.map(slotOf)).size > 1) return "В обоих документах одинаково. Всё ещё верно?";
  return "Нашлось в одном документе от " + (sources[0].date ? readableDate(sources[0].date) : "неизвестной даты") + ". Всё ещё верно?";
}

// Документы A и B говорят разное.
const isDispute = field => new Set(field.options.flatMap(option => option.sources.map(slotOf))).size > 1;

function statusOf(field) {
  if (!used.length) return "";
  if (field.state === "missing") return "Не нашлось";
  if (complements(field)) return "Несколько мест";
  if (field.state === "conflict") return isDispute(field) ? "A и B расходятся" : "Расходятся";
  return new Set(field.options[0].sources.map(slotOf)).size > 1 ? "В обоих документах" : "Один документ";
}

function choose(key, choice, value) {
  choices[key] = choice;
  answers[key] = value;
  factsChanged();
  updateProgress();
}

// Поле растёт вместе с текстом, чтобы на телефоне был виден весь ответ.
function grow(area) {
  area.style.height = "auto";
  area.style.height = area.scrollHeight + 2 + "px";
}

function pickButton(key, label) {
  const button = el("button", { type: "button", className: "btn-compact", id: "pick-" + key }, "Взять из документа");
  button.addEventListener("click", () => startPicking(key, label, button));
  return button;
}

function renderField(field) {
  const { key, label } = field;
  const conflict = field.state === "conflict" && !complements(field);
  const draft = ai?.fields[key];
  const options = [...field.options, ...(draft ? [{ value: draft.value, sources: [draft.source], draft: true }] : [])];
  const own = el("textarea", { id: "own-" + key, className: "own-input", rows: 1, value: ownText[key] ?? "", autocomplete: "off" });
  own.placeholder = "Вписать свой ответ";
  own.addEventListener("input", () => grow(own));
  const status = el("span", { className: "field-status" + (conflict ? " is-conflict" : "") }, statusOf(field));

  if (!options.length) {
    own.addEventListener("input", () => { ownText[key] = own.value; delete picked[key]; choose(key, "own", own.value); });
    const byHand = used.length === 0;
    if (!byHand) own.setAttribute("aria-describedby", "about-" + key);
    return el("div", { className: "field" },
      el("div", { className: "field-head" }, el("h2", {}, el("label", { htmlFor: own.id }, label)), status),
      ...(byHand ? [] : [el("p", { id: "about-" + key, className: "about" }, describe(field))]),
      el("div", { className: "option option-own only-own" }, own),
      ...(byHand ? [] : [el("div", { className: "field-actions" }, pickButton(key, label))]));
  }

  const group = el("fieldset", { className: "field" + (conflict ? " is-conflict" : "") },
    el("legend", {}, el("span", { className: "field-head" }, el("span", {}, label), status)),
    el("p", { className: "about" }, describe(field)));

  options.forEach((option, index) => {
    const choice = option.draft ? "ai" : index;
    const radio = el("input", { type: "radio", name: key, id: key + "-" + choice, checked: choices[key] === choice });
    radio.addEventListener("change", () => { choose(key, choice, answerOf(option)); picking = null; renderSource(option.sources[0]); });
    const places = el("ul", { className: "places" }, ...option.sources.map(source => {
      const open = el("button", { type: "button", className: "source-link" }, ...marksOf(slotOf(source)),
        option.draft
          ? "Открыть слайд " + source.page + " в «" + source.name + "»"
          : source.name + ", " + readableDate(source.date) + ", стр. " + source.page);
      open.addEventListener("click", () => { picking = null; renderSource(source, open); });
      return el("li", {}, open);
    }));
    const row = el("div", { className: "option " + markClass(option) }, radio,
      el("div", {},
        el("label", { htmlFor: radio.id },
          ...(option.draft ? [el("span", { className: "draft-mark" }, "Черновик ИИ, слайд " + option.sources[0].page)] : []),
          ...(option.combined ? [el("span", { className: "combined" }, "Всё вместе из «" + option.sources[0].name + "»")] : []),
          el("span", { className: "value" }, answerOf(option)),
          el("span", { className: "chosen", "aria-hidden": "true" }, "Выбрано")),
        ...(option.truncated ? [el("p", { className: "small" }, "Это начало. В документе текст длиннее, откройте источник.")] : []),
        places));
    // Нажимается вся строка, а не только кружок и текст.
    row.addEventListener("click", event => { if (!event.target.closest("button, label, input")) radio.click(); });
    group.append(row);
  });

  const ownRadio = el("input", { type: "radio", name: key, id: key + "-own", checked: choices[key] === "own", "aria-label": "Свой ответ" });
  ownRadio.addEventListener("change", () => { choose(key, "own", own.value); own.focus(); });
  own.setAttribute("aria-label", "Свой ответ: " + label);
  own.addEventListener("input", () => {
    ownRadio.checked = true;
    ownText[key] = own.value;
    delete picked[key];
    choose(key, "own", own.value);
  });
  const clear = el("button", { type: "button", className: "text-btn", id: "clear-" + key }, "Оставить пустым");
  clear.addEventListener("click", () => {
    for (const input of group.querySelectorAll('input[type="radio"]')) input.checked = false;
    own.value = "";
    grow(own);
    delete ownText[key];
    delete picked[key];
    delete choices[key];
    delete answers[key];
    factsChanged();
    updateProgress();
    $("pick-" + key).focus({ preventScroll: true });
  });
  group.append(el("div", { className: "option option-own" }, ownRadio, own),
    el("div", { className: "field-actions" }, pickButton(key, label), clear));
  return group;
}

function renderReview() {
  const byHand = used.length === 0;
  $("review-title").textContent = byHand ? "Заполните факты о проекте" : "Проверьте, что верно сейчас";
  $("desk").classList.toggle("by-hand", byHand);
  $("source").hidden = byHand;
  renderAi();
  const conflicts = review.filter(field => field.state === "conflict" && !complements(field)).length;
  const missing = review.filter(field => field.state === "missing").length;
  const parts = [];
  if (conflicts) parts.push(plural(conflicts, "ответ расходится", "ответа расходятся", "ответов расходятся"));
  if (missing) parts.push(plural(missing, "ответ нужно найти вам", "ответа нужно найти вам", "ответов нужно найти вам"));
  $("review-summary").textContent = byHand ? "Пишите коротко и только то, что верно сейчас." : (parts.length ? parts.join(", ") + ". " : "") +
    "Ничего не выбрано заранее: старый ответ мог устареть.";
  renderFields();
  updateProgress();
  if (byHand) return;
  const first = (review.find(field => field.state === "conflict") ?? review.find(field => field.options.length))?.options.at(-1).sources[0];
  renderSource(first ?? { documentIndex: 0, page: 1, line: null });
}

function renderFields() {
  $("fields").replaceChildren(...review.map(renderField));
}

function updateProgress() {
  const done = review.filter(({ key }) => answers[key]?.trim()).length;
  $("progress-top").textContent = done === review.length ? "Все поля заполнены" : "Заполнено " + done + " из " + review.length;
  $("progress").textContent = $("progress-top").textContent + (done === review.length ? "." : ". Пустое в лист не попадёт.");
  for (const { key } of review) {
    const clear = $("clear-" + key);
    if (clear) clear.hidden = !answers[key]?.trim() && !ownText[key];
  }
}

// На узком экране документ открывается поверх полей, на широком стоит рядом.
const narrow = window.matchMedia("(max-width: 900px)");
let sourceOpener = null;
let shownPlace = null;

function setSourceOpen(open) {
  $("source").classList.toggle("open", open);
  $("backdrop").hidden = !open;
  document.body.classList.toggle("locked", open);
  document.querySelector(".top").inert = open;
  $("fields").parentElement.inert = open;
}

function closeSource() {
  const opened = sourceOpener;
  if (picking) stopPicking(shownPlace);
  setSourceOpen(false);
  opened?.focus();
}

// opener передаём только при нажатии на источник: на телефоне документ открывается поверх полей.
function renderSource({ documentIndex, page, line, endLine = null }, opener = null) {
  const { doc, slot } = used[documentIndex];
  const panel = $("source");
  const pickingNow = picking !== null;
  shownPlace = { documentIndex, page, line: null };
  const move = number => renderSource({ documentIndex, page: number, line: null }, opener);
  const lines = doc.pages[page - 1].split(/\r\n|[\r\n]/u);
  const lastLine = endLine ?? line;
  const previous = el("button", { type: "button", disabled: page === 1, "aria-label": "Предыдущая страница" }, "Назад");
  const next = el("button", { type: "button", disabled: page === doc.pages.length, "aria-label": "Следующая страница" }, "Дальше");
  previous.addEventListener("click", () => move(page - 1));
  next.addEventListener("click", () => move(page + 1));
  const close = el("button", { type: "button", className: "btn-compact close" }, pickingNow ? "Отменить" : "Закрыть");
  close.addEventListener("click", closeSource);
  const tabs = used.map((item, index) => {
    const tab = el("button", { type: "button", className: "source-tab mark-" + item.slot, "aria-pressed": String(index === documentIndex) }, ...marksOf(item.slot), item.doc.name);
    tab.addEventListener("click", () => { if (index !== documentIndex) renderSource({ documentIndex: index, page: 1, line: null }, opener); });
    return tab;
  });

  panel.className = "source mark-" + slot + (pickingNow ? " picking" : "");
  sourceOpener = opener;
  setSourceOpen(Boolean(opener) && narrow.matches);
  panel.replaceChildren(
    el("div", { className: "source-tabs" }, ...tabs),
    el("div", { className: "source-head" },
      ...(pickingNow ? [el("p", { className: "pick-title" }, "Нажмите на строки для поля «" + picking.label + "»")] : []), close),
    el("div", { className: "source-bar" }, el("span", {}, readableDate(doc.date)),
      el("div", { className: "pager" }, previous, el("span", {}, page + " из " + doc.pages.length), next)),
    el("div", { className: "page" }, ...(lines.some(text => text.trim())
      ? lines.map((text, index) => {
          if (pickingNow && text.trim()) return lineButton(text, { documentIndex, page, line: index + 1 });
          const isMarked = line != null && index + 1 >= line && index + 1 <= lastLine;
          return documentLine(index + 1, isMarked ? el("mark", {}, text) : text, "div", { className: isMarked ? " is-marked" : "" });
        })
      : [el("p", { className: "no-text" }, "На этой странице нет текста.")]))
  );
  if (pickingNow) {
    const take = el("button", { type: "button", className: "primary", id: "take-lines" });
    take.addEventListener("click", takeLines);
    panel.append(el("div", { className: "take" }, take));
    updatePicking();
  }
  const mark = panel.querySelector("mark");
  const pageBox = panel.querySelector(".page");
  if (mark) pageBox.scrollTop += mark.getBoundingClientRect().top - pageBox.getBoundingClientRect().top - 60;
  if (opener) panel.focus({ preventScroll: true });
}

/* Разбор через ИИ: только по кнопке и только через прокси, который указал пользователь */

function renderAi() {
  const url = getProxyUrl();
  $("ai").hidden = used.length === 0;
  $("ai-connect").hidden = Boolean(url);
  $("ai-ready").hidden = !url;
  if (url) $("ai-host").textContent = "По кнопке текст документов уйдёт на " + new URL(url).host + ". Ответы выбираете вы.";
  $("privacy-note").textContent = url ? "Файлы уходят с устройства только при разборе через ИИ" : "Файлы не покидают браузер";
  $("home-privacy").textContent = url
    ? "Файлы обрабатываются в вашем браузере. Их текст уйдёт на " + new URL(url).host + ", только если вы нажмёте «Разобрать слайды через ИИ»."
    : "Файлы обрабатываются в вашем браузере и никуда не отправляются.";
}

function connectAi(value) {
  $("ai-message").textContent = "";
  try {
    setProxyUrl(value);
    $("ai-url").value = "";
  } catch (error) {
    $("ai-message").textContent = error.message;
  }
  renderAi();
}

async function runAi() {
  const current = review;
  const button = $("ai-run");
  button.disabled = true;
  button.textContent = "Разбираю слайды";
  $("ai-message").textContent = "";
  let message;
  try {
    const result = await analyzeViaProxy(getProxyUrl(), used.map(({ doc }) => doc));
    if (review !== current) return; // пока ждали, документы сменились
    ai = result;
    // Название само по себе не ответ на другие вопросы, даже если его предложил ИИ.
    const names = [ai.fields.name?.value, ...review.find(field => field.key === "name").options.map(option => option.value)].filter(Boolean);
    for (const [key, draft] of Object.entries(ai.fields)) {
      if (key !== "name" && names.some(name => sameTitle(name, draft.value))) delete ai.fields[key];
    }
    // Ответ, который автор уже выбрал из прошлого черновика, остаётся его ответом.
    for (const [key, choice] of Object.entries(choices)) {
      if (choice === "ai") { choices[key] = "own"; ownText[key] = answers[key]; }
    }
    renderFields();
    for (const area of $("fields").querySelectorAll(".own-input")) if (area.value) grow(area);
    updateProgress();
    const count = Object.keys(ai.fields).length;
    message = count
      ? "ИИ предложил " + plural(count, "черновик", "черновика", "черновиков") + ". Сверьте каждый со слайдом, ничего не выбрано заранее."
      : "ИИ не нашёл новых ответов.";
    if (ai.questions.length || ai.tips.length) message += " Вопросы по слайдам лежат на вкладке «Программы».";
  } catch (error) {
    // Свои ошибки написаны по-русски, ошибки сети браузер отдаёт на английском.
    message = /[а-яё]/iu.test(error.message) ? error.message : "Прокси недоступен. Проверьте адрес и сеть. Без ИИ всё продолжает работать.";
  } finally {
    button.disabled = false;
    button.textContent = "Разобрать слайды через ИИ";
  }
  if (review === current) $("ai-message").textContent = message;
}

/* Строки из документа */

function startPicking(key, label, opener) {
  picking = { key, label, lines: new Map() };
  renderSource(suggestPlace(used.map(({ doc }) => doc), key), opener);
}

function documentLine(number, text, tag = "div", props = {}) {
  return el(tag, { ...props, className: "doc-line" + (props.className ?? "") },
    el("span", { className: "doc-line-num", "aria-hidden": "true" }, String(number)), el("span", {}, text));
}

function lineButton(text, place) {
  const id = [place.documentIndex, place.page, place.line].join(":");
  const button = documentLine(place.line, text, "button", { type: "button", className: " pickable", "aria-pressed": String(picking.lines.has(id)) });
  button.addEventListener("click", () => {
    if (!picking.lines.delete(id)) picking.lines.set(id, { ...place, text });
    button.setAttribute("aria-pressed", String(picking.lines.has(id)));
    updatePicking();
  });
  return button;
}

function updatePicking() {
  const count = picking.lines.size;
  $("take-lines").disabled = count === 0;
  $("take-lines").textContent = count ? "Перенести " + plural(count, "строку", "строки", "строк") : "Выберите строки";
}

function takeLines() {
  const { key, lines } = picking;
  const ordered = [...lines.values()].sort((a, b) => a.documentIndex - b.documentIndex || a.page - b.page || a.line - b.line);
  const text = joinLines(ordered.map(line => line.text.replace(/\s+/gu, " ").trim()));
  const own = $("own-" + key);
  const before = own.value.trim();
  own.value = before ? before + "\n" + text : text;
  grow(own);
  if ($(key + "-own")) $(key + "-own").checked = true;
  ownText[key] = own.value;
  // Если в поле уже был свой текст, ответ остаётся ответом автора.
  if (!before || picked[key]) picked[key] = [...new Set([...(picked[key] ?? []), ...ordered.map(line => used[line.documentIndex].doc.name)])];
  choose(key, "own", own.value);
  stopPicking(ordered[0]);
  own.focus({ preventScroll: true });
  own.scrollIntoView({ block: "center" });
}

function stopPicking(place) {
  picking = null;
  renderSource(place);
}

/* Программы */

const savedFacts = () => (review.length ? currentFacts() : saved?.facts) ?? {};

function renderCatalog() {
  const facts = savedFacts();
  // Текст документов нужен, чтобы не советовать то, что в них уже есть.
  const rawText = review.length ? used.map(({ doc }) => doc.pages.join("\n")).join("\n") : "";
  const { hasFacts, profile, items, allItems, gaps, nextSteps } = recommendOpportunities(facts, { rawText });
  const mode = hasFacts ? catalogMode ?? "mine" : "all";
  const pool = mode === "mine" ? items : allItems;
  const shown = pool.filter(item => goal === "all" || item.goals.includes(goal));

  $("catalog-empty").hidden = hasFacts;
  $("catalog-profile").hidden = !hasFacts;
  if (hasFacts) {
    $("catalog-profile").textContent = (facts.name ? facts.name.split("\n")[0] + ". " : "") + "Стадия: " + profile.stageLabel +
      (profile.domainLabels.length ? ". Темы: " + profile.domainLabels.join(", ") : "") + ".";
  }
  for (const button of document.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    button.disabled = button.dataset.mode === "mine" && !hasFacts;
  }
  for (const button of $("goals").children) button.setAttribute("aria-pressed", String(button.dataset.goal === goal));
  $("catalog-count").textContent = shown.length
    ? plural(shown.length, "программа", "программы", "программ") + (shown.length < allItems.length ? " из " + allItems.length : "")
    : "Под эту задачу подходящих программ нет. Посмотрите режим «Все программы».";
  $("programs-list").replaceChildren(...shown.map(renderProgram));

  const questions = ai?.questions ?? [];
  const tips = ai?.tips ?? [];
  $("checks").hidden = !gaps.length && !questions.length && !tips.length;
  $("checks").replaceChildren(
    el("h2", {}, "Что проверить до подачи"),
    ...(gaps.length ? [adviceList(gaps)] : []),
    ...hypothesis("Вопросы, которые могут задать", questions),
    ...hypothesis("Что уточнить в формулировках", tips));
  $("next-steps").hidden = !nextSteps.length;
  $("next-steps").replaceChildren(
    el("h2", {}, "Следующие шаги по вашей стадии"),
    el("p", { className: "small" }, "Стадия: " + profile.stageLabel),
    adviceList(nextSteps));
  $("advice").hidden = $("checks").hidden && $("next-steps").hidden;
  $("catalog-note").textContent = "Если срок не указан, проверьте его на официальной странице. Каталог из " +
    plural(allItems.length, "программы", "программ", "программ") + " обновляет сотрудник ОСП в одном файле.";
}

function adviceList(items) {
  return el("ul", {}, ...items.map(({ title, detail }) => el("li", {}, el("strong", {}, title), el("p", {}, detail))));
}

function hypothesis(title, items) {
  if (!items.length) return [];
  return [el("h3", {}, title), el("p", { className: "small" }, "Гипотеза ИИ по вашим слайдам"), el("ul", {}, ...items.map(text => el("li", {}, text)))];
}

function renderProgram(item) {
  const action = item.applyFormId
    ? ["Открыть поля заявки", { view: "form", value: item.applyFormId }]
    : item.messageRecipient ? ["Собрать пост в чат", { view: "message", value: item.messageRecipient }] : null;
  const foot = el("div", { className: "program-foot" },
    el("p", { className: "program-when" + (item.dates ? "" : " is-unknown") }, item.dates ?? "Срок не указан"),
    el("a", { href: item.url, target: "_blank", rel: "noopener", "aria-label": "Официальная страница: " + item.title }, "Официальная страница"));
  if (action) {
    const button = el("button", { type: "button", className: "btn-compact", "aria-label": action[0] + ": " + item.title }, action[0]);
    button.addEventListener("click", () => openTarget(action[1]));
    foot.append(button);
  }
  return el("li", { className: "program" + (item.category === "osp" ? " is-osp" : "") },
    el("h2", {}, item.title),
    el("p", { className: "program-by" }, item.organizer + (item.organizer.includes(item.categoryLabel) ? "" : ", " + item.categoryLabel.toLowerCase())),
    el("p", { className: "program-summary" }, item.summary),
    el("p", { className: "program-reason" }, item.reason),
    foot);
}

// Кнопка программы ведёт к готовым полям или сообщению. Без фактов сначала просим их.
function openTarget(target) {
  if (!Object.values(savedFacts()).some(Boolean)) {
    pending = target;
    go("documents");
    $("start-message").textContent = "Сначала нужны факты: загрузите документ или заполните их вручную. Потом сразу откроется " +
      (target.view === "form" ? "нужная заявка." : "пост в чат.");
    return;
  }
  if (!review.length) openManual(saved.facts);
  pending = target;
  go("draft");
}

function applyPending() {
  if (!pending || !Object.values(currentFacts()).some(Boolean)) return;
  ({ view } = pending);
  if (view === "form") $("form-select").value = pending.value;
  else document.querySelector('input[name="recipient"][value="' + pending.value + '"]').checked = true;
  pending = null;
}

/* Результат */

function currentFacts() {
  return Object.fromEntries(buildDraft(review, answers).fields.map(({ key, value }) => [key, value]));
}

function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

const recipient = () => document.querySelector('input[name="recipient"]:checked').value;
const sheetTheme = () => document.querySelector('input[name="sheet-theme"]:checked')?.value ?? "dark";
const application = () => buildApplication(applications.find(form => form.id === $("form-select").value), currentFacts());

function applySheetTheme() {
  const theme = sheetTheme();
  $("sheet").dataset.sheetTheme = theme;
  document.documentElement.dataset.printTheme = theme;
}

function renderResult() {
  const facts = currentFacts();
  saveProject(facts);
  applyPending();
  const { name, sections } = buildSheet(facts);
  const isEmpty = !name && sections.length === 0;
  $("result").hidden = $("result-tabs").hidden = isEmpty;
  applySheetTheme();
  renderSheet();
  renderMessage();
  renderApplication();
  renderOffice();
  renderCounts(facts);
  for (const id of ["sheet-message", "letter-message", "form-message", "office-message"]) $(id).textContent = "";
  $("copy-fallback").hidden = true;
}

// Лист для PDF и тот же лист на экране.
function renderSheet() {
  const facts = currentFacts();
  const { name, sections } = buildSheet(facts);
  const checkedOn = checkedDate();
  $("sheet").replaceChildren(
    el("header", { className: "paper-head" },
      el("div", { className: "paper-meta" }, el("span", {}, "Лист проекта"), el("span", {}, checkedOn)),
      ...(name ? [el("h2", {}, name)] : [])),
    el("div", { className: "paper-body" },
      ...sections.map(section => el("section", { className: "part-" + section.key }, el("h3", {}, section.title), el("p", {}, section.value))),
      ...(economy ? [el("section", { className: "part-economy" }, el("h3", {}, economyTitle), el("p", {}, economy.join("\n")))] : [])),
    el("footer", {}, ...(name ? [el("p", {}, "Название проекта: " + name)] : []), el("p", {}, "Факты проверены автором " + checkedOn))
  );
  renderBoard(facts, name, sections);
}

// Экранный лист: те же факты, что и в PDF, пустые поля пропускаем.
function renderBoard(facts, name, sections) {
  const { intro, complete } = sheetIntro(facts);
  const rows = sections.filter(({ key }) => key !== "problem" || !complete);
  $("board-name").textContent = name;
  $("board-name").hidden = !name;
  $("board-name").classList.toggle("is-long", name.length > 24);
  $("board-intro").textContent = intro;
  $("board-intro").hidden = !intro;
  if (economy) rows.push({ title: economyTitle, value: economy.join("\n") });
  $("board-facts").hidden = rows.length === 0;
  $("board-facts").replaceChildren(...rows.map(({ title, value }) => el("div", {}, el("dt", {}, title), el("dd", {}, value))));
}

/* Экономика внутри листа */

// По этой подписи сервис понимает, что ответ закончился, когда читает лист обратно.
const economyTitle = "Экономика проекта за месяц";

function openEconomy(open) {
  $("economy").classList.toggle("is-open", open);
  $("economy-body").hidden = !open;
  $("economy-toggle").hidden = open;
  $("economy-toggle").setAttribute("aria-expanded", String(open));
  $("economy-lead").textContent = open ? "Впишите цифры за один месяц в рублях. Они остаются на этой странице." : "Оцените прибыль, CAC и LTV";
}

function goToEconomy() {
  openEconomy(true);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("economy").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  $("economy-title").focus({ preventScroll: true });
}

/* Презентация по шаблону «Физтех.Идея» */

// Подписи из документа помогают разложить ответ по слайдам. У ручного текста подписей нет.
function partsOf(key) {
  const option = typeof choices[key] === "number" ? review.find(field => field.key === key).options[choices[key]] : null;
  return option?.parts ?? (option ? [{ title: option.title, value: answerOf(option) }] : null);
}

const pitchDraft = () => draftPitch(currentFacts(), { parts: { problem: partsOf("problem"), audience: partsOf("audience") }, economy });

function pitchState() {
  const draft = pitchDraft();
  return pitchSlides.map(slide => {
    const { text, note, thin } = draft[slide.key];
    const own = pitchTexts[slide.key];
    const current = own ?? text;
    return { ...slide, note, text: current, isGap: !current.trim() || (own === undefined && Boolean(thin)), fits: !current.trim() || slide.key === "name" || fitText(slide.key, current.trim()).fits };
  });
}

function updatePitch() {
  const state = pitchState();
  const gaps = state.filter(slide => slide.isGap);
  const long = state.filter(slide => !slide.fits);
  for (const slide of state) {
    $("pitch-status-" + slide.key).textContent = slide.isGap ? "Нужно дописать" : slide.fits ? "" : "Не поместится, сократите";
    $("pitch-row-" + slide.key).classList.toggle("is-gap", slide.isGap || !slide.fits);
  }
  $("pitch-summary").textContent = "13 слайдов по шаблону. " + (gaps.length
    ? "Не хватает данных: " + plural(gaps.length, "поле", "поля", "полей") + ". Допишите здесь или оставьте: на слайде будет заголовок, а подсказку шаблона увидите только вы в PowerPoint."
    : "Все поля заполнены, проверьте тексты.");
  $("pitch-gaps").replaceChildren(...[...gaps, ...long].map(({ key, title, label }) => {
    const jump = el("button", { type: "button", className: "btn-compact" }, label ?? slideTitle(title));
    jump.addEventListener("click", () => { $("pitch-" + key).scrollIntoView({ block: "center" }); $("pitch-" + key).focus({ preventScroll: true }); });
    return jump;
  }));
  $("download-pitch").textContent = gaps.length ? "Скачать с пустыми местами" : "Скачать .pptx";
}

const slideTitle = title => title.charAt(0) + title.slice(1).toLowerCase();

function openPitch() {
  $("pitch-message").textContent = "";
  $("pitch-fields").replaceChildren(...pitchState().map(({ key, title, label, hint, note, text }, index) => {
    const area = el("textarea", { id: "pitch-" + key, rows: 1, value: text, autocomplete: "off" });
    area.setAttribute("aria-describedby", "pitch-hint-" + key);
    area.addEventListener("input", () => { pitchTexts[key] = area.value; grow(area); updatePitch(); });
    return el("div", { className: "pitch-row", id: "pitch-row-" + key },
      el("div", { className: "pitch-row-head" },
        el("label", { htmlFor: area.id }, el("span", { className: "pitch-number" }, "Слайд " + Math.max(1, index)), label ?? slideTitle(title)),
        el("span", { className: "pitch-status", id: "pitch-status-" + key })),
      el("p", { className: "small", id: "pitch-hint-" + key }, note || hint), area);
  }));
  updatePitch();
  $("pitch-dialog").showModal();
  for (const area of $("pitch-fields").querySelectorAll("textarea")) grow(area);
  $("pitch-dialog").scrollTop = 0;
}

async function downloadPitch() {
  const button = $("download-pitch");
  button.disabled = true;
  try {
    const [cover, slide] = await Promise.all(["cover", "slide"].map(async name => {
      const response = await fetch(new URL("./pitch/" + name + ".jpg?v=20261225k", import.meta.url));
      if (!response.ok) throw new Error(name);
      return new Uint8Array(await response.arrayBuffer());
    }));
    const texts = Object.fromEntries(pitchState().map(({ key, text }) => [key, text]));
    const file = new Blob([buildPitch(texts, { cover, slide })], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    const link = el("a", { href: URL.createObjectURL(file), download: (texts.name.trim().replace(/[\\/:*?"<>|\s]+/gu, " ").trim() || "Проект") + ", Физтех.Идея.pptx" });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    $("pitch-message").textContent = "Файл собран. Если он не скачался, откройте страницу в Chrome или Safari.";
  } catch {
    $("pitch-message").textContent = "Не удалось загрузить фон шаблона. Проверьте интернет и нажмите ещё раз.";
  } finally {
    button.disabled = false;
  }
}

function renderMessage() {
  const to = recipient();
  const area = $("letter");
  area.value = messages[to] ?? buildMessage(currentFacts(), to, checkedDate());
  grow(area);
}

function renderApplication() {
  $("form-fields").replaceChildren(...application().fields.map(({ label, value }) =>
    el("div", {}, el("dt", {}, label), el("dd", { className: value ? "" : "empty" }, value || "Допишите в самой заявке"))));
}

function renderOffice() {
  const row = buildOfficeRow(currentFacts(), checkedDate());
  $("office-row").hidden = !row;
  $("share").disabled = !row;
  if (row) {
    $("office-name").textContent = row.name || "Не указан";
    $("office-stage").textContent = row.stage;
    $("office-ask").textContent = row.ask || "Не указан";
    $("office-date").textContent = row.date;
  }
  const agreed = Boolean(row) && $("share").checked;
  $("copy-office").hidden = !agreed;
  $("share-result").textContent = !row
    ? "Стадия не заполнена, передавать нечего."
    : agreed
      ? "Отправка в прототипе не подключена. Скопируйте строку, она вставится в таблицу по ячейкам."
      : "Сейчас Офису ничего не передаётся.";
}

function renderCounts(facts) {
  let found = 0;
  let taken = 0;
  let written = 0;
  let drafted = 0;
  let restored = 0;
  for (const [key, value] of Object.entries(facts)) {
    if (!value) continue;
    if (typeof choices[key] === "number") found += 1;
    else if (choices[key] === "ai") drafted += 1;
    else if (choices[key] === "saved") restored += 1;
    else if (picked[key]) taken += 1;
    else written += 1;
  }
  $("counts").textContent = "Нашлось само: " + found + ", взято строками: " + taken + ", вписано: " + written +
    (drafted ? ", из черновика ИИ: " + drafted : "") + (restored ? ", из сохранённого: " + restored : "") +
    ", пусто: " + (review.length - found - taken - written - drafted - restored) + ".";
}

const viewHeads = {
  programs: ["Куда податься", "Программы, которые подходят проекту по стадии и темам."],
  sheet: ["Лист проекта", ""],
  message: ["Сообщение", "Выберите, кому пишете, и поправьте текст под себя."],
  form: ["Заявка", "Ответы для полей заявки. Пустые допишите на сайте программы."]
};

function showView(next) {
  view = next;
  for (const button of document.querySelectorAll("[data-view]")) button.setAttribute("aria-pressed", String(button.dataset.view === view));
  for (const panel of document.querySelectorAll(".view")) panel.hidden = panel.id !== "view-" + view;
  $("copy-fallback").hidden = true;
  const [title, lead] = $("result").hidden
    ? ["Пока нечего отправлять", "Выберите или впишите хотя бы один факт на шаге «Сверка»."]
    : viewHeads[view];
  $("result-title").textContent = title;
  $("result-lead").textContent = lead;
  // На листе заголовком служит название проекта.
  $("draft").classList.toggle("is-sheet", view === "sheet" && !$("result").hidden);
  if (view === "message") grow($("letter"));
  if (view === "programs") mountCatalog("view-programs");
}

// Каталог один, показываем его на своём экране и первой вкладкой результата.
function mountCatalog(place) {
  $(place).append($("catalog"));
  renderCatalog();
}

function saveSheet() {
  $("pdf-dialog").close();
  if (typeof window.print !== "function") {
    $("sheet-message").textContent = "Этот браузер не умеет печатать. Скопируйте текст или откройте ссылку в Safari или Chrome.";
    return;
  }
  // Браузер предложит это имя для файла.
  document.title = (buildSheet(currentFacts()).name.split("\n")[0] || "Проект") + ", " + checkedDate();
  window.print();
}

async function copyText(text, button, status, done) {
  const area = $("copy-fallback");
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    // Браузеры внутри Telegram и других приложений часто разрешают только старый способ.
    area.value = text;
    area.hidden = false;
    area.focus();
    area.setSelectionRange(0, text.length);
    copied = document.execCommand("copy");
  }
  area.hidden = copied;
  if (copied) button.focus({ preventScroll: true });
  status.textContent = copied ? done : "Браузер запретил копирование. Текст выделен ниже, скопируйте его вручную.";
}

function go(step) {
  if (step === "review") startReview();
  else {
    if (step === "draft") renderResult();
    if (step === "programs") mountCatalog("programs");
    show(step);
    // Высоту сообщения можно измерить только на видимом экране.
    if (step === "draft") showView(view);
  }
}

for (const button of document.querySelectorAll("[data-step]")) {
  button.addEventListener("click", () => go(button.dataset.step));
}
function startFromHome() {
  // Факты вписаны руками, но теперь есть документы: сверяем документы.
  if (review.length && !used.length && slots.some(({ doc }) => doc)) resetReview();
  // Файлов ещё нет: главная кнопка открывает выбор файла.
  if (!slots.some(({ doc, loading }) => doc || loading)) $("file-0").click();
  else startReview();
}
$("start").addEventListener("click", startFromHome);
$("start-files").addEventListener("click", startFromHome);
$("manual").addEventListener("click", () => {
  if (!review.length || used.length) openManual();
  show("review");
  $("own-name").focus({ preventScroll: true });
});
$("open-saved").addEventListener("click", openSaved);
$("update-saved").addEventListener("click", updateSaved);
$("clear-saved").addEventListener("click", clearSaved);
$("ai-form").addEventListener("submit", event => { event.preventDefault(); if ($("ai-url").value.trim()) connectAi($("ai-url").value); });
$("ai-off").addEventListener("click", () => connectAi(""));
$("ai-run").addEventListener("click", runAi);
for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => { catalogMode = button.dataset.mode; renderCatalog(); });
}
$("build").addEventListener("click", () => go("draft"));
for (const button of document.querySelectorAll("[data-view]")) button.addEventListener("click", () => showView(button.dataset.view));
for (const input of document.querySelectorAll('input[name="recipient"]')) input.addEventListener("change", renderMessage);
for (const input of document.querySelectorAll('input[name="sheet-theme"]')) input.addEventListener("change", applySheetTheme);
$("letter").addEventListener("input", () => { messages[recipient()] = $("letter").value; grow($("letter")); });
$("save-sheet").addEventListener("click", () => $("pdf-dialog").showModal());
$("print-sheet").addEventListener("click", saveSheet);
$("save-pitch").addEventListener("click", openPitch);
$("download-pitch").addEventListener("click", downloadPitch);
for (const button of document.querySelectorAll("[data-close]")) button.addEventListener("click", () => button.closest("dialog").close());
calculator = mountCalculator($("economy-calc"), { own: true, onSummary: lines => { economy = lines; if (review.length) renderSheet(); } });
$("economy-toggle").addEventListener("click", goToEconomy);
$("economy-example").addEventListener("click", () => calculator.fillExample());
$("economy-clear").addEventListener("click", () => calculator.clear());
$("economy-close").addEventListener("click", () => { openEconomy(false); $("economy-toggle").focus({ preventScroll: true }); $("economy").scrollIntoView({ block: "center" }); });
$("copy-sheet").addEventListener("click", event => copyText(sheetText(currentFacts(), checkedDate()), event.currentTarget, $("sheet-message"), "Текст листа скопирован."));
$("copy-letter").addEventListener("click", event => copyText($("letter").value, event.currentTarget, $("letter-message"), "Сообщение скопировано."));
$("copy-form").addEventListener("click", event => copyText(application().text, event.currentTarget, $("form-message"), "Поля заявки скопированы."));
$("copy-office").addEventListener("click", event => copyText(buildOfficeRow(currentFacts(), checkedDate()).text, event.currentTarget, $("office-message"), "Строка скопирована."));
$("share").addEventListener("change", renderOffice);
$("backdrop").addEventListener("click", closeSource);
narrow.addEventListener("change", () => setSourceOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("source").classList.contains("open")) closeSource();
});
$("example").addEventListener("click", () => {
  compareOpen = true;
  exampleDocuments.forEach((doc, index) => { slots[index] = { doc: { ...doc, hasText: true, example: true } }; });
  resetReview();
  renderSlots();
  startReview();
});

$("form-select").replaceChildren(...applications.map(form => el("option", { value: form.id }, form.title)));
$("form-select").addEventListener("change", renderApplication);
// Во встроенном браузере Telegram печать обычно недоступна, предупреждаем до загрузки файлов.
$("telegram-note").hidden = !(/Telegram/iu.test(navigator.userAgent) || "TelegramWebviewProxy" in window);
$("goals").append(...Object.entries(goalLabels).map(([key, label]) => {
  const button = el("button", { type: "button", "data-goal": key }, label);
  button.addEventListener("click", () => { goal = key; renderCatalog(); });
  return button;
}));
// Адрес прокси из ссылки уже запомнен, иначе «Отключить» не сработает.
renderAi();
if (new URLSearchParams(location.search).has("ai")) {
  const url = new URL(location.href);
  url.searchParams.delete("ai");
  history.replaceState(null, "", url);
}
showView(view);
renderSaved();
renderSlots();
updateSteps();
