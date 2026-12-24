import { reviewDocuments, buildDraft } from "../core/application.mjs";
import { forms, demoDocuments as exampleDocuments } from "../core/forms.mjs";
import { readDocument, FileProblem } from "./extract.mjs";

const $ = id => document.getElementById(id);
const slotTitles = ["Старая заявка или презентация", "Документ посвежее, если есть"];
const slotHints = ["Любой документ, который вы уже отправляли.", "Покажет, что изменилось с тех пор."];
const slots = [{}, {}];      // { doc } | { problem } | { loading: true } | {}
let activeForm = forms[0];
let used = [];               // [{ doc, slot }] в том порядке, в котором их видит модуль сверки
let review = [];
let answers = {};            // только то, что выбрал или ввёл автор
let choices = {};            // ключ поля: номер варианта или "own"
let ownText = {};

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
  for (const screen of document.querySelectorAll(".screen")) screen.hidden = screen.id !== step;
  updateSteps();
  window.scrollTo(0, 0);
  document.querySelector("#" + step + " h1").focus({ preventScroll: true });
}

function updateSteps() {
  const current = document.querySelector(".screen:not([hidden])").id;
  for (const button of document.querySelectorAll(".steps button")) {
    button.disabled = button.dataset.step !== "documents" && review.length === 0;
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
  $("share").checked = false;
  $("start-message").textContent = "";
  updateSteps();
}

/* Документы */

function renderSlots(focusSlot = null) {
  $("slots").replaceChildren(...slots.map((slot, index) => {
    const input = el("input", { type: "file", accept: ".pdf,.txt,application/pdf,text/plain", id: "file-" + index, className: "file" });
    input.addEventListener("change", () => input.files[0] && load(index, input.files[0]));
    const { doc } = slot;
    const box = el("div", { className: "slot mark-" + index },
      el("h2", {}, slotTitles[index]));

    if (doc) {
      const date = el("input", { type: "date", value: doc.date ?? "", id: "date-" + index });
      date.addEventListener("change", () => { doc.date = date.value || null; resetReview(); });
      const remove = el("button", { type: "button", className: "link" }, "Убрать");
      remove.addEventListener("click", () => { slots[index] = {}; resetReview(); renderSlots(index); });
      box.append(
        el("p", { className: "file-name" }, el("span", { className: "marked" }, doc.name)),
        el("p", {}, plural(doc.pages.length, "страница", "страницы", "страниц")),
        el("label", { htmlFor: date.id }, "Дата документа"), date,
        el("p", { className: "small" }, "Взята из файла. Исправьте, если она неверна.")
      );
      if (!doc.hasText) {
        box.append(el("p", { className: "problem" }, "В файле нет текста, похоже на скан. Ответы можно будет ввести вручную."));
      }
      box.append(el("div", { className: "slot-actions" }, input, el("label", { htmlFor: input.id, className: "pick" }, "Заменить файл"), remove));
    } else {
      box.append(el("p", {}, slotHints[index], el("span", { className: "drag-hint" }, " Файл можно перетащить сюда.")), input, el("label", { htmlFor: input.id, className: "pick" }, slot.loading ? "Читаю файл" : "Выбрать PDF или TXT"));
      input.disabled = Boolean(slot.loading);
      if (slot.problem) box.append(el("p", { className: "problem", role: "alert" }, slot.problem));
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
  if (focusSlot !== null) $("file-" + focusSlot).focus();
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
  used = slots.flatMap(({ doc }, slot) => doc ? [{ doc, slot }] : []);
  if (used.length === 0) {
    $("start-message").textContent = "Загрузите хотя бы один документ.";
    return;
  }
  if (review.length === 0) {
    review = reviewDocuments(activeForm.fields, used.map(({ doc: { name, date, pages } }) => ({ name, date, pages })));
    renderReview();
  }
  show("review");
}

/* Сверка */

const slotOf = source => used[source.documentIndex].slot;

function markClass(option) {
  const marks = new Set(option.sources.map(slotOf));
  return marks.size > 1 ? "marked mark-both" : "marked mark-" + [...marks][0];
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
  if (field.state === "missing") return "В документах не нашлось. Впишите ответ или оставьте пустым.";
  const { sources } = field.options[0];
  if (new Set(sources.map(slotOf)).size > 1) return "В обоих документах одинаково. Всё ещё верно?";
  return "Нашлось в одном документе от " + (sources[0].date ? readableDate(sources[0].date) : "неизвестной даты") + ". Всё ещё верно?";
}

function choose(key, choice, value) {
  choices[key] = choice;
  answers[key] = value;
  updateProgress();
}

// Поле растёт вместе с текстом, чтобы на телефоне был виден весь ответ.
function grow(area) {
  area.style.height = "auto";
  area.style.height = area.scrollHeight + 2 + "px";
}

function renderField(field) {
  const { key, label, options, state } = field;
  const own = el("textarea", { id: "own-" + key, className: "own-input", rows: 1, value: ownText[key] ?? "", autocomplete: "off" });
  own.addEventListener("input", () => grow(own));

  if (state === "missing") {
    own.addEventListener("input", () => { ownText[key] = own.value; choose(key, "own", own.value); });
    own.setAttribute("aria-describedby", "about-" + key);
    return el("div", { className: "field" },
      el("h2", {}, el("label", { htmlFor: own.id }, label)),
      el("p", { id: "about-" + key, className: "about" }, describe(field)), own);
  }

  const group = el("fieldset", { className: "field" },
    el("legend", {}, label),
    el("p", { className: "about" }, describe(field)));

  options.forEach((option, index) => {
    const radio = el("input", { type: "radio", name: key, id: key + "-" + index });
    radio.addEventListener("change", () => { choose(key, index, option.value); renderSource(option.sources[0]); });
    const places = el("ul", { className: "places" }, ...option.sources.map(source => {
      const open = el("button", { type: "button", className: "link" },
        source.name + ", " + readableDate(source.date) + ", стр. " + source.page);
      open.addEventListener("click", () => renderSource(source, open));
      return el("li", {}, open);
    }));
    group.append(el("div", { className: "option" }, radio,
      el("div", {}, el("label", { htmlFor: radio.id }, el("span", { className: markClass(option) }, option.combined ? "Всё вместе, без изменений" : option.value)),
        ...(option.truncated ? [el("p", { className: "small" }, "Это начало. В документе текст длиннее, откройте источник.")] : []),
        ...(option.combined ? [] : [places]))));
  });

  const ownRadio = el("input", { type: "radio", name: key, id: key + "-own", "aria-label": "Свой ответ" });
  ownRadio.addEventListener("change", () => { choose(key, "own", own.value); own.focus(); });
  own.placeholder = "Свой ответ";
  own.setAttribute("aria-label", "Свой ответ: " + label);
  own.addEventListener("input", () => {
    ownRadio.checked = true;
    ownText[key] = own.value;
    choose(key, "own", own.value);
  });
  const clear = el("button", { type: "button", className: "link clear-field" }, "Оставить пустым");
  clear.addEventListener("click", () => {
    for (const input of group.querySelectorAll('input[type="radio"]')) input.checked = false;
    own.value = "";
    grow(own);
    delete ownText[key];
    delete choices[key];
    delete answers[key];
    updateProgress();
  });
  group.append(el("div", { className: "option option-own" }, ownRadio, own), clear);
  return group;
}

function renderReview() {
  const conflicts = review.filter(field => field.state === "conflict" && !complements(field)).length;
  const missing = review.filter(field => field.state === "missing").length;
  const parts = [];
  if (conflicts) parts.push(plural(conflicts, "ответ расходится", "ответа расходятся", "ответов расходятся"));
  if (missing) parts.push(plural(missing, "ответ не нашёлся", "ответа не нашлись", "ответов не нашлись"));
  $("review-summary").textContent = (parts.length ? parts.join(", ") + ". " : "") +
    "Ничего не выбрано заранее: старый ответ мог устареть.";
  $("fields").replaceChildren(...review.map(renderField));
  const first = (review.find(field => field.state === "conflict") ?? review.find(field => field.options.length))?.options.at(-1).sources[0];
  renderSource(first ?? { documentIndex: 0, page: 1, line: null });
  updateProgress();
}

function updateProgress() {
  const done = review.filter(({ key }) => answers[key]?.trim()).length;
  $("progress").textContent = "Заполнено " + done + " из " + review.length + ". Остальное останется пустым.";
  if (done === review.length) $("progress").textContent = "Все поля заполнены.";
}

// На узком экране документ открывается поверх полей, на широком стоит рядом.
const narrow = window.matchMedia("(max-width: 820px)");
let sourceOpener = null;

function setSourceOpen(open) {
  $("source").classList.toggle("open", open);
  $("backdrop").hidden = !open;
  document.body.classList.toggle("locked", open);
  document.querySelector(".top").inert = open;
  $("fields").parentElement.inert = open;
}

function closeSource() {
  setSourceOpen(false);
  sourceOpener?.focus();
}

// opener передаём только при нажатии на источник: на телефоне документ открывается поверх полей.
function renderSource({ documentIndex, page, line, endLine = null }, opener = null) {
  const { doc, slot } = used[documentIndex];
  const panel = $("source");
  const move = number => renderSource({ documentIndex, page: number, line: null }, opener);
  const lines = doc.pages[page - 1].split(/\r\n|[\r\n]/u);
  const lastLine = endLine ?? line;
  const previous = el("button", { type: "button", className: "link", disabled: page === 1 }, "Предыдущая");
  const next = el("button", { type: "button", className: "link", disabled: page === doc.pages.length }, "Следующая");
  previous.addEventListener("click", () => move(page - 1));
  next.addEventListener("click", () => move(page + 1));
  const close = el("button", { type: "button", className: "link close" }, "Закрыть документ");
  close.addEventListener("click", closeSource);

  panel.className = "source mark-" + slot;
  sourceOpener = opener;
  setSourceOpen(Boolean(opener) && narrow.matches);
  panel.replaceChildren(
    el("div", { className: "source-head" }, el("p", { className: "file-name" }, doc.name), el("p", {}, readableDate(doc.date)), close),
    el("div", { className: "page" }, ...(lines.some(text => text.trim())
      ? lines.map((text, index) => {
          const isMarked = line != null && index + 1 >= line && index + 1 <= lastLine;
          return el("p", {}, isMarked ? el("mark", {}, text) : text);
        })
      : [el("p", {}, "На этой странице нет текста.")])),
    el("div", { className: "pager" }, previous, el("span", {}, page + " из " + doc.pages.length), next)
  );
  if (used.length > 1) {
    const other = 1 - documentIndex;
    const swap = el("button", { type: "button", className: "link" }, "Открыть " + used[other].doc.name);
    swap.addEventListener("click", () => renderSource({ documentIndex: other, page: 1, line: null }, opener));
    panel.append(swap);
  }
  const mark = panel.querySelector("mark");
  const pageBox = panel.querySelector(".page");
  if (mark) pageBox.scrollTop = mark.offsetTop - pageBox.offsetTop - 60;
  if (opener) panel.focus({ preventScroll: true });
}

/* Черновик */

const currentDraft = () => buildDraft(review, answers, { shareStatus: $("share").checked });

function renderDraft() {
  const { fields } = currentDraft();
  let fromDocs = 0;
  let manual = 0;
  let empty = 0;
  for (const { key, value } of fields) {
    if (!value) empty += 1;
    else if (typeof choices[key] === "number") fromDocs += 1;
    else manual += 1;
  }
  const stats = `${activeForm.title}. Из документов: ${fromDocs}, вручную: ${manual}, пусто: ${empty}.`;
  $("draft-summary").textContent = empty
    ? stats + " Пустые поля можно заполнить на шаге «Сверка» или уже после копирования."
    : stats;
  $("draft-fields").replaceChildren(...fields.map(({ key, label, value }) => {
    const choice = choices[key];
    const option = review.find(field => field.key === key).options[choice];
    const answer = value
      ? el("span", { className: option ? markClass(option) : "own" }, value)
      : el("span", { className: "empty" }, "Не заполнено");
    const origin = !value ? "" : option ? [...new Set(option.sources.map(source => source.name))].join(" и ") : "Ваш ответ";
    return el("div", {}, el("dt", {}, label), el("dd", {}, answer, el("span", { className: "origin" }, origin)));
  }));
  $("copy-message").textContent = "";
  $("copy-fallback").hidden = true;
  renderShare();
}

function renderShare() {
  const { officeUpdate } = currentDraft();
  let text = "Сейчас Офису ничего не передаётся.";
  if ($("share").checked) {
    text = officeUpdate
      ? "Офис увидит только это: «Стадия: " + officeUpdate.stage + "». В прототипе отправка не подключена."
      : "Стадия не заполнена, передавать нечего. Укажите её на шаге «Сверка».";
  }
  $("share-result").textContent = text;
}

async function copyDraft() {
  const { text } = currentDraft();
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
  if (copied) $("copy").focus({ preventScroll: true });
  $("copy-message").textContent = copied
    ? "Черновик скопирован."
    : "Браузер запретил копирование. Текст выделен ниже, скопируйте его вручную.";
}

function go(step) {
  if (step === "review") startReview();
  else {
    if (step === "draft") renderDraft();
    show(step);
  }
}

for (const button of document.querySelectorAll("[data-step]")) {
  button.addEventListener("click", () => go(button.dataset.step));
}
$("start").addEventListener("click", startReview);
$("build").addEventListener("click", () => go("draft"));
$("copy").addEventListener("click", copyDraft);
$("share").addEventListener("change", renderShare);
$("backdrop").addEventListener("click", closeSource);
narrow.addEventListener("change", () => setSourceOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("source").classList.contains("open")) closeSource();
});
$("example").addEventListener("click", () => {
  exampleDocuments.forEach((doc, index) => { slots[index] = { doc: { ...doc, hasText: true } }; });
  resetReview();
  renderSlots();
  startReview();
});

function initForms() {
  const select = $("form-select");
  select.replaceChildren(...forms.map(item => el("option", { value: item.id }, item.title)));
  select.value = activeForm.id;
  select.addEventListener("change", () => {
    activeForm = forms.find(item => item.id === select.value) ?? forms[0];
    resetReview();
  });
}

initForms();
renderSlots();
updateSteps();
