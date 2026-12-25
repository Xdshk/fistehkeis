// Форма калькулятора. Одна и та же на отдельной странице и внутри листа, формулы лежат в economy.mjs.
import { calculate, calculateScenarios, scenarioTitles } from "./economy.mjs?v=20261225p";

const controls = [
  ["funnel", "visits", "Уникальные посетители", 2000],
  ["funnel", "leads", "Оставили заявку", 200],
  ["funnel", "buyers", "Впервые оплатили", 40],
  ["funnel", "ads", "Реклама и работа отдела продаж", 24000],
  ["sales", "orders", "Всего оплаченных заказов", 60],
  ["sales", "price", "Средний чек", 2500],
  ["sales", "cost", "Расходы на заказ", 1100],
  ["sales", "fixed", "Прочие постоянные расходы", 30000],
  ["sales", "repeats", "Покупок за жизнь клиента, включая первую", 3],
  ["taxes", "business", "Доля выручки от компаний и ИП, %", 20],
  ["taxes", "manual", "Все налоги и взносы за месяц, ₽", 0]
];
// Что автор меняет в сценарии. Процент к базовому месяцу, реклама остаётся прежней.
const changes = { orders: "Заказы и новые клиенты, %", price: "Средний чек, %", costs: "Расходы на заказ и постоянные, %" };

// Что это, как считаем, зачем нужно и как читать.
const terms = {
  "Выручка": ["Все деньги, которые заплатили клиенты за месяц.", "Заказы × средний чек.", "Показывает размер бизнеса и определяет налог.", "Сама по себе о прибыли не говорит: смотрите вместе с расходами."],
  "Валовая прибыль": ["Что остаётся от выручки после прямых расходов на заказы.", "Заказы × (средний чек − расходы на заказ).", "Из неё платят за рекламу, зарплаты и аренду.", "Если она меньше рекламы и постоянных расходов, месяц убыточный."],
  "Маржинальность": ["Доля валовой прибыли в выручке.", "Валовая прибыль ÷ выручка.", "Показывает, сколько копеек с рубля остаётся на развитие.", "Чем выше, тем легче пережить скидку или рост расходов."],
  "Расходы до налогов": ["Переменные, рекламные и постоянные расходы вместе.", "Заказы × расходы на заказ + реклама + постоянные.", "Нужны, чтобы увидеть полную стоимость месяца.", "Переменные растут с заказами, постоянные есть и без продаж."],
  "Точка безубыточности": ["Сколько заказов в месяц покрывают расходы до налогов.", "(Реклама + постоянные) ÷ (чек − расходы на заказ).", "Отвечает, сколько надо продать, чтобы не уйти в минус.", "Если заказов меньше, месяц убыточный. Налоги отодвигают точку дальше."],
  "CAC": ["Стоимость привлечения одного нового платящего клиента.", "Реклама и продажи ÷ новые покупатели.", "Показывает цену роста.", "Сравнивайте с LTV: клиент должен приносить больше, чем стоил."],
  "LTV по марже": ["Сколько клиент приносит за всё время до рекламы и постоянных расходов.", "Маржа заказа × число покупок за жизнь клиента.", "Подсказывает, сколько можно тратить на привлечение.", "Пока история короткая, число покупок остаётся гипотезой."],
  "LTV / CAC": ["Во сколько раз клиент приносит больше, чем стоило его привлечь.", "LTV по марже ÷ CAC.", "По нему судят, можно ли увеличивать рекламу.", "Меньше 1: теряете на каждом клиенте. Частый ориентир инвесторов: от 3."],
  "Окупаемость привлечения": ["Когда клиент вернёт расходы на своё привлечение.", "CAC ÷ маржа заказа, для месяцев × срок между покупками.", "Показывает, на сколько хватит денег при росте.", "Чем дольше, тем больше запас денег нужен до прибыли."],
  "Общая конверсия": ["Какая доля посетителей становится покупателями.", "Новые покупатели ÷ посетители.", "Показывает, где теряются люди.", "Ищите шаг с самым большим провалом и чините его первым."]
};

const regimes = { npd: "Самозанятость · НПД", ip: "ИП без работников · УСН 6%", manual: "Другой режим · ввести сумму" };
const regimeNotes = {
  npd: "4% с физлиц и 6% с организаций и ИП. Для собственной продукции и услуг без работников. Перепродажа чужих товаров исключена.",
  ip: "Считаем взносы ИП и уменьшаем на них налог. Допущения под формой.",
  manual: "Укажите общую нагрузку с учётом НДС, взносов и вычетов. Исключите эти суммы из остальных расходов."
};

const rub = n => n === null ? "—" : n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }).replace("-", "−") + " ₽";
// Знак виден всегда: прибыль и убыток не различаются одним цветом.
const signed = n => (n > 0 ? "+" : "−") + rub(Math.abs(n));
const signedOrDash = n => (n === null ? "—" : n ? signed(Math.round(n * 100) / 100) : rub(0));
const decimal = n => n.toLocaleString("ru-RU", { maximumFractionDigits: 1 }).replace("-", "−");
const percent = n => n === null ? "—" : (100 * n).toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + "%";
const labelOf = key => "«" + controls.find(control => control[1] === key)[2] + "»";
const roundedProfit = result => result.profit === null ? null : Math.round(result.profit * 100) / 100;

function verdictOf(profit) {
  if (profit > 0) return ["Прибыль", "is-plus", signed(profit)];
  if (profit < 0) return ["Убыток", "is-minus", signed(profit)];
  return ["Выход в ноль", "", rub(0)];
}

// Краткий итог для PDF и презентации.
export function economySummary(input, scenarios = null) {
  const result = calculate(input);
  const profit = roundedProfit(result);
  if (profit === null) return null;
  const [verdict, , amount] = verdictOf(profit);
  return [
    verdict + " после налогов: " + amount,
    "Выручка: " + rub(result.revenue) + ", расходы до налогов: " + rub(result.expenses),
    (result.cac === null ? "" : "CAC: " + rub(result.cac) + ", ") + "LTV по марже: " + rub(result.margin),
    ...(scenarios ? ["Прибыль по сценариям: " + scenarios.map(({ title, profit: amount }) => title.toLowerCase() + " " + signedOrDash(amount)).join(", ")] : []),
    "Прогноз по цифрам автора, режим: " + regimes[input.regime].replace(" · ввести сумму", "")
  ];
}

// Почему расчёт пока нельзя добавить в лист. Пустая строка: можно.
// example: поля, в которых ещё стоит число из примера.
export function whyNotOwn({ problem, empty, example, warning }) {
  if (problem) return "Сначала исправьте ошибку в полях.";
  if (example.length) return "Здесь есть числа из примера, в экспорт они не попадут. Впишите свои: " + example.map(labelOf).join(", ") + ".";
  if (empty.length) return "Добавить расчёт можно, когда заполнены все поля.";
  if (warning) return "Прибыль не посчитана, добавлять пока нечего.";
  return "";
}

const markup = own => `
<form id="eco-inputs" novalidate>
  <fieldset data-group="funnel"><h3>Воронка привлечения</h3></fieldset>
  <fieldset data-group="sales"><h3>Продажи и расходы</h3><p>Все заказы за месяц, включая повторные. В расходах на заказ учтите себестоимость, доставку и комиссии.</p></fieldset>
  <fieldset data-group="taxes"><h3>Налоги за 2026 год</h3>
    <select name="regime" aria-label="Режим налогообложения">${own ? '<option value="">Выберите режим</option>' : ""}${Object.entries(regimes).map(([key, title]) => `<option value="${key}">${title}</option>`).join("")}</select>
    <p class="calc-note"></p>
  </fieldset>
  <details class="calc-scenarios"><summary>Три сценария: что, если пойдёт хуже или лучше</summary>
    <p>Впишите, на сколько процентов изменится каждая строка: −20 или 15. Пустое поле значит «как в базовом».</p>
    <table><thead><tr><th scope="col"><span class="visually-hidden">Что меняется</span></th><th scope="col">${scenarioTitles.low}</th><th scope="col">${scenarioTitles.high}</th></tr></thead>
    <tbody>${Object.entries(changes).map(([key, title]) => `<tr><th scope="row">${title}</th>${["low", "high"].map(name => `<td><input type="number" step="any" min="-100" max="1000" name="${name}-${key}" aria-label="${title} ${scenarioTitles[name]}"></td>`).join("")}</tr>`).join("")}</tbody></table>
    <div class="calc-outcomes" role="status"></div>
  </details>
  <details><summary>Как считаем и где проверить ставки</summary>
    <p>Прогноз для 12 одинаковых месяцев. НПД без остатка налогового бонуса. УСН «Доходы» для ИП весь год без работников, доход за 2025 год до 20 млн ₽, без НДС и льгот. Взносы за себя 57 390 ₽ плюс 1% дохода сверх 300 000 ₽ (доплата до 321 818 ₽). Уменьшаем УСН на эти взносы в том же году до нуля. Годовые суммы делим на 12. При иных условиях используйте ручной ввод.</p>
    <a class="inline-link" href="https://npd.nalog.ru/" target="_blank" rel="noopener">НПД</a> · <a class="inline-link" href="https://www.nalog.gov.ru/rn77/promo/new2026/" target="_blank" rel="noopener">ФНС 2026</a> · <a class="inline-link" href="https://www.nalog.gov.ru/rn91/ifns/ifns7/info/16594708/" target="_blank" rel="noopener">Взносы</a>
  </details>
</form>
<aside class="calc-result">
  <h3>Прогноз за месяц после налогов</h3>
  <div role="status"><p class="calc-verdict"></p><p class="calc-profit"></p><p class="calc-warn"></p></div>
  <div class="calc-metrics"></div>
  ${own ? '<div class="calc-add"><button type="button" class="primary">Добавить расчёт</button><p class="small" role="status"></p></div>' : ""}
  <p class="small calc-tip">Нажмите на показатель, чтобы увидеть формулу и как его читать.</p>
</aside>`;

/**
 * own: форма внутри листа. Открывается пустой, пример подставляется только по кнопке.
 * onSummary(lines | null, { revenue, expenses, funnel, scenarios }): автор добавил расчёт в лист или убрал его.
 */
export function mountCalculator(root, { own = false, onSummary = () => {} } = {}) {
  root.innerHTML = markup(own);
  const form = root.querySelector("form");
  const find = name => root.querySelector("." + name);
  const input = key => form.elements[key];
  const example = new Set();
  let added = false;
  let opened = "";      // раскрытое пояснение: переживает пересчёт

  for (const [group, key, label, value] of controls) {
    const row = document.createElement("label");
    const field = Object.assign(document.createElement("input"), { type: "number", id: "eco-" + key, name: key, required: true, inputMode: "decimal" });
    if (!own) field.defaultValue = value;
    field.min = key === "repeats" ? 1 : 0;
    field.max = key === "business" ? 100 : 1e10;
    field.step = ["visits", "leads", "buyers", "orders"].includes(key) ? 1 : "any";
    row.append(label, field);
    form.querySelector(`[data-group="${group}"]`).append(row);
  }

  // Необязательное поле: без него окупаемость считаем только в покупках.
  const interval = Object.assign(document.createElement("input"), { type: "number", name: "interval", min: 0.1, max: 120, step: "any", inputMode: "decimal" });
  const intervalRow = document.createElement("label");
  intervalRow.append("Месяцев между покупками, можно не заполнять", interval);
  if (!own) interval.defaultValue = 1;
  form.querySelector('[data-group="sales"]').append(intervalRow);

  function readChanges() {
    const read = name => Object.fromEntries(Object.keys(changes).map(key => [key, input(name + "-" + key).valueAsNumber]));
    const found = { low: read("low"), high: read("high") };
    // Сценарии появляются, когда автор задал изменения для обоих.
    return ["low", "high"].every(name => Object.values(found[name]).some(Number.isFinite)) ? found : null;
  }

  // Текст ошибки стоит и у поля: на телефоне карточка с расчётом далеко внизу.
  const fieldError = document.createElement("p");
  fieldError.id = "eco-error";
  fieldError.className = "field-error";

  const isEmpty = key => input(key).value === "" && !input(key).validity.badInput;

  // Первая ошибка словами и поля, которые её вызвали.
  function findProblem(x) {
    for (const [, key] of controls) {
      const field = input(key), rules = field.validity;
      if (field.disabled || rules.valid || (own && isEmpty(key))) continue;
      const need = rules.rangeOverflow ? "не больше " + Number(field.max).toLocaleString("ru-RU") : rules.rangeUnderflow ? "не меньше " + field.min : rules.stepMismatch ? "целое число" : "число";
      return { keys: [key], text: "Проверьте поле " + labelOf(key) + ": нужно " + need + "." };
    }
    for (const field of [interval, ...form.querySelectorAll(".calc-scenarios input")]) {
      if (!field.validity.valid) return { keys: [field.name], text: field === interval ? "Месяцев между покупками: нужно число от 0,1 до 120." : "Проверьте проценты в сценариях: от −100 до 1000." };
    }
    if (x.leads > x.visits) return { keys: ["visits", "leads"], text: "Заявок больше, чем посетителей. Проверьте " + labelOf("visits") + " и " + labelOf("leads") + "." };
    if (x.buyers > x.leads) return { keys: ["leads", "buyers"], text: "Новых покупателей больше, чем заявок. Проверьте " + labelOf("leads") + " и " + labelOf("buyers") + "." };
    if (x.orders < x.buyers) return { keys: ["buyers", "orders"], text: "Заказов меньше, чем новых покупателей. Проверьте " + labelOf("buyers") + " и " + labelOf("orders") + "." };
    return null;
  }

  function show(verdict, tone, amount, warning) {
    find("calc-verdict").textContent = verdict;
    find("calc-result").className = "calc-result " + tone;
    find("calc-profit").textContent = amount;
    find("calc-warn").textContent = warning;
  }

  function showMetrics(x, r) {
    const line = (label, value) => {
      const about = terms[label];
      const row = document.createElement(about ? "details" : "div");
      const head = about ? document.createElement("summary") : row;
      head.className = "metric";
      const amount = document.createElement("b");
      amount.textContent = value;
      head.append(label, amount);
      if (about) {
        row.name = "metric";
        row.open = opened === label;
        row.addEventListener("toggle", () => { if (row.open) opened = label; else if (opened === label) opened = ""; });
        const list = document.createElement("dl");
        ["Что это", "Как считается", "Зачем", "Как читать"].forEach((title, i) => list.append(Object.assign(document.createElement("dt"), { textContent: title }), Object.assign(document.createElement("dd"), { textContent: about[i] })));
        row.append(head, list);
      }
      find("calc-metrics").append(row);
    };
    line("Выручка", rub(r.revenue));
    line("Валовая прибыль", rub(r.gross));
    line("Маржинальность", percent(r.grossShare));
    line("Расходы до налогов", rub(r.expenses));
    line("Точка безубыточности", r.breakEven === null ? "не достигается" : r.breakEven ? "от " + Math.ceil(r.breakEven - 1e-9).toLocaleString("ru-RU") + " в месяц" : "0");
    if (!r.warning) {
      line(x.regime === "manual" ? "Налоги и взносы" : "Налог", rub(r.tax));
      if (r.insurance) line("Взносы ИП", rub(r.insurance));
    }
    find("calc-metrics").append(document.createElement("hr"));
    line("Посетитель → заявка", percent(r.leadRate));
    line("Заявка → оплата", percent(r.paidRate));
    line("Общая конверсия", percent(r.conversion));
    line("CAC", rub(r.cac));
    line("LTV по марже", rub(r.margin));
    line("LTV / CAC", r.ratio === null ? "—" : r.ratio.toLocaleString("ru-RU", { maximumFractionDigits: 2 }).replace("-", "−") + "×");
    line("Окупаемость привлечения", r.paybackOrders === null ? "—" : r.paybackMonths === null ? "покупок: " + decimal(r.paybackOrders) : decimal(r.paybackMonths) + " мес.");
  }

  function renderAdd(state) {
    if (!own) return;
    const reason = whyNotOwn(state);
    const button = find("calc-add").querySelector("button");
    button.disabled = !added && Boolean(reason);
    button.textContent = added ? "Убрать расчёт" : "Добавить расчёт";
    button.className = added ? "secondary" : "primary";
    find("calc-add").querySelector("p").textContent = added ? "Краткий итог стоит в листе, попадёт в PDF и презентацию." : reason || "В лист, PDF и презентацию попадёт только краткий итог.";
  }

  function read() {
    const x = { regime: input("regime").value, interval: interval.valueAsNumber || null };
    for (const [, key] of controls) x[key] = input(key).disabled ? 0 : input(key).valueAsNumber;
    return x;
  }

  function update() {
    const regime = input("regime").value;
    for (const [key, mode] of [["business", "npd"], ["manual", "manual"]]) {
      input(key).disabled = input(key).parentElement.hidden = regime !== mode;
    }
    find("calc-note").textContent = regimeNotes[regime] ?? "От режима зависят налог и прибыль.";
    const x = read();
    const problem = findProblem(x);
    const active = controls.map(([, key]) => key).filter(key => !input(key).disabled);
    const empty = own ? [...active.filter(isEmpty), ...(regime ? [] : ["regime"])] : [];
    for (const [, key] of controls) {
      const field = input(key);
      if (problem?.keys.includes(key)) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", fieldError.id);
      } else {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
      }
    }
    fieldError.textContent = problem?.text ?? "";
    if (problem) input(problem.keys.at(-1)).parentElement.after(fieldError);
    else fieldError.remove();
    find("calc-metrics").replaceChildren();
    find("calc-outcomes").replaceChildren();

    let warning = "";
    if (problem) show("Расчёт остановлен", "", "", problem.text);
    else if (empty.length === active.length + 1) show("Введите свои цифры", "", "", "");
    else if (empty.length) show("Осталось заполнить: " + empty.length, "", "", "");
    else {
      const r = calculate(x);
      const profit = roundedProfit(r);
      warning = r.warning;
      if (profit === null) show("Прибыль не посчитана", "", "", r.warning);
      else show(...verdictOf(profit), "");
      showMetrics(x, r);
      const found = readChanges();
      if (found) find("calc-outcomes").replaceChildren(...calculateScenarios(x, found).map(({ title, revenue, profit, warning }) => {
        const row = document.createElement("p");
        row.append(Object.assign(document.createElement("b"), { textContent: title }), " выручка " + rub(revenue) + ", " + (warning ? "прибыль не посчитана: сменится налоговый режим" : "после налогов " + signedOrDash(profit)));
        return row;
      }));
    }
    renderAdd({ problem, empty, warning, example: active.filter(key => example.has(key)) });
  }

  // Автор согласился на конкретные цифры. Изменились цифры, нужно новое согласие.
  function drop() {
    if (!added) return;
    added = false;
    onSummary(null);
  }

  function add() {
    const x = read();
    const { revenue, expenses } = calculate(x);
    const found = readChanges();
    const scenarios = found ? calculateScenarios(x, found) : null;
    added = true;
    onSummary(economySummary(x, scenarios), { revenue, expenses,
      funnel: [["Посетители", x.visits], ["Заявки", x.leads], ["Новые клиенты", x.buyers]],
      // Для графика нужны все три прибыли.
      scenarios: scenarios?.every(({ profit }) => profit !== null) ? scenarios : null });
  }

  form.addEventListener("input", event => {
    example.delete(event.target.name);
    drop();
    update();
  });
  form.addEventListener("reset", () => { example.clear(); drop(); setTimeout(update); });
  form.addEventListener("submit", event => event.preventDefault());
  if (own) {
    find("calc-add").querySelector("button").addEventListener("click", () => {
      if (added) drop();
      else add();
      update();
    });
  }
  update();

  return {
    // Пример показывает, как работает расчёт. Свои числа автора он не затирает.
    fillExample() {
      for (const [, key, , value] of controls) {
        if (!isEmpty(key)) continue;
        input(key).value = value;
        example.add(key);
      }
      if (!input("regime").value) input("regime").value = "npd";
      drop();
      update();
    },
    /** Цифры демопроекта: он вымышлен целиком, поэтому расчёт сразу входит в его материалы. */
    fillDemo({ scenarios, ...values }) {
      for (const [key, value] of Object.entries(values)) input(key).value = value;
      for (const [name, list] of Object.entries(scenarios)) for (const [key, value] of Object.entries(list)) input(name + "-" + key).value = value;
      example.clear();
      add();
      update();
    },
    clear() { form.reset(); },
    /** Весь расчёт автора: демопроект занимает калькулятор на время и возвращает его как был. */
    snapshot: () => ({ values: [...form.elements].filter(node => node.name).map(node => [node.name, node.value]), example: [...example], added }),
    restore({ values, example: keys, added: wasAdded }) {
      for (const [name, value] of values) input(name).value = value;
      example.clear();
      for (const key of keys) example.add(key);
      update();
      if (wasAdded) { add(); update(); }
    }
  };
}
