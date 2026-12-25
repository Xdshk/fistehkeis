// «Мой проект»: профиль, показатели по датам и согласованные обновления для ОСП. Всё хранится в этом браузере.
import { demoProfile } from "../core/forms.mjs?v=20261226b";
import { stages, projectStatuses, needLabels, metrics, shareGroups, audiences, noConsent, detailLabels, sources, notableChanges, changesMark, UPDATES_KEY, readMetric, sayMetric, emptyProfile, readProfile, timeline, latest, series, compareRecords, buildUpdate, buildRevocation, compareUpdates, appendUpdate, metricFacts, readiness, catalogStageOf } from "../core/profile.mjs?v=20261226b";
import { requestCategories, requestStatuses, isExternal } from "../core/office-model.mjs?v=20261226b";
import { domainLabels, explainOpportunity, recommendOpportunities } from "../core/opportunities.mjs?v=20261226b";
import { dayOf, stampNow } from "../core/dates.mjs?v=20261226b";
import { drawLine } from "./line-chart.mjs?v=20261226b";

const PROFILES_KEY = "odna-zayavka:profiles";
const tabs = { overview: "Обзор", growth: "Динамика", office: "Связь с МФТИ" };
// Эти ответы живут среди фактов: профиль их показывает и правит, но второй копии не заводит.
const factInputs = [
  { key: "about", label: "Краткое описание", hint: "Одно предложение: что делаете и для кого.", rows: 2 },
  { key: "team", label: "Команда и роли", hint: "Каждый с новой строки: Имя — роль.", rows: 3 },
  { key: "results", label: "Основные достижения", hint: "Каждое с новой строки: цифра и что она значит.", rows: 3 },
  { key: "ask", label: "Что нужно сейчас", hint: "Конкретный запрос: кого или что ищете.", rows: 2 }
];
const clean = text => String(text ?? "").trim();
const firstLine = text => clean(text).split("\n")[0];
const sameName = (a, b) => firstLine(a).toLowerCase() === firstLine(b).toLowerCase();
const linesOf = text => [...new Set(clean(text).split("\n").map(clean).filter(Boolean))];
const newId = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, "0")).join("");

/**
 * facts(): ответы автора. setFacts(patch): записать их в проект. go(step): открыть другой раздел.
 * apply(программа): открыть поля заявки или сообщение, если они есть. onChange(): профиль изменился, подбор и документы нужно пересчитать.
 * office(): хранилище, общее с кабинетом МФТИ. papers(): { sheet, applications } для передачи Офису. programs(): каталог с правками Офиса.
 */
export function mountProfile(root, { el, today, readableDate, isDemo, facts, found, setFacts, go, apply, onChange, office, papers, programs }) {
  let list = readAll();
  let demo = null;
  let isKept = true;
  let tab = "overview";
  let metricKey = "monthlyRevenue";
  let groups = null;      // отмеченные группы до подтверждения; null: как в прошлый раз
  let allowed = null;     // кому ещё показывать, до подтверждения
  let offers = [];        // ответы, где после обновления остались старые цифры
  let notice = "";

  const button = (text, className, onClick, props = {}) => {
    const node = el("button", { type: "button", className, ...props }, text);
    node.addEventListener("click", onClick);
    return node;
  };

  /* Хранилище: по профилю на проект, узнаём по названию */

  function readAll() {
    try {
      const data = JSON.parse(localStorage.getItem(PROFILES_KEY));
      return (Array.isArray(data) ? data : []).map(item => readProfile(JSON.stringify(item))).filter(Boolean);
    } catch { return []; }
  }
  addEventListener("storage", event => { if (event.key === PROFILES_KEY || event.key === null) { list = readAll(); onChange(); if (!root.hidden) render(); } });

  function current() {
    if (isDemo()) return demo ??= readProfile(JSON.stringify(demoProfile));
    return list.find(profile => sameName(profile.name, facts().name)) ?? null;
  }
  const currentOrNew = () => current() ?? { ...emptyProfile(newId()), name: firstLine(facts().name) };

  /** Время записи. Новая запись всегда позже прежних, иначе кабинет МФТИ счёл бы свежей старую. */
  function stamp(profile) {
    let sent = [];
    try { sent = JSON.parse(localStorage.getItem(UPDATES_KEY)) ?? []; } catch { /* журнал проверит writeUpdate */ }
    const marks = (Array.isArray(sent) ? sent : []).filter(item => item?.projectId === profile.projectId).map(({ updatedAt }) => updatedAt);
    return stampNow(isDemo(), [profile.updatedAt, ...marks].filter(at => typeof at === "string").sort().at(-1));
  }

  // isQuiet: настройка экрана, дата обновления проекта от неё не меняется.
  function save(profile, event = "", isQuiet = false) {
    const now = isQuiet ? profile.updatedAt : stamp(profile);
    const next = { ...profile, updatedAt: now, log: event ? [...profile.log, { at: now, text: event }] : profile.log };
    if (isDemo()) demo = next;
    else {
      if (isKept) list = readAll();
      list = [...list.filter(({ projectId }) => projectId !== next.projectId), next];
      try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); isKept = true; } catch { isKept = false; }
    }
    onChange();
    return next;
  }

  /* Экран */

  function open(next = tab) { tab = next; notice = ""; render(); }

  function render() {
    const own = facts();
    const profile = current();
    if (!profile && !Object.values(own).some(Boolean)) { root.replaceChildren(...renderEmpty()); return; }
    const shown = profile ?? currentOrNew();
    const record = latest(shown);
    const bar = el("div", { className: "segments", role: "group", "aria-label": "Мой проект" }, ...Object.entries(tabs).map(([key, title]) =>
      button(title, "", () => { open(key); root.querySelector('[data-tab="' + key + '"]').focus({ preventScroll: true }); }, { "data-tab": key, "aria-pressed": String(key === tab) })));
    const about = [record?.stage ? stages[record.stage] : "Стадия не указана", projectStatuses[record?.status ?? "active"], shown.updatedAt ? "Обновлён " + readableDate(dayOf(shown.updatedAt)) : "Ещё не обновлялся"];
    root.replaceChildren(
      el("header", { className: "project-head" },
        shown.logo ? el("img", { className: "project-logo", src: shown.logo, alt: "Логотип проекта" })
          : button("Лого", "project-logo is-empty", () => editProfile("logo"), { "aria-label": "Добавить логотип" }),
        el("div", { className: "project-title" },
          el("h1", { tabIndex: -1 }, firstLine(own.name) || profile?.name || "Проект без названия"),
          ...(clean(own.about) ? [el("p", { className: "section-sub" }, own.about)] : []),
          el("p", { className: "small project-state" }, about.join(" · "))),
        el("div", { className: "project-actions" },
          button("Обновить показатели", "primary", updateMetrics),
          button("Изменить профиль", "secondary", () => editProfile()))),
      ...renderRename(profile),
      bar,
      el("p", { className: "hint", id: "project-message", role: "status" }, notice),
      ...renderOffers(),
      ...(tab === "office" ? [] : renderUpdateOffer(shown)),
      el("div", { className: "project-view" }, ...{ overview: renderOverview, growth: renderGrowth, office: renderOffice }[tab](shown, own)),
      ...(isKept || isDemo() ? [] : [el("p", { className: "small" }, "Браузер запретил хранилище: профиль исчезнет, когда вы закроете вкладку.")]));
    if (tab === "growth") drawChart(shown);
  }

  function renderEmpty() {
    const input = el("input", { id: "new-name", autocomplete: "off", maxLength: 120, required: true });
    const form = el("form", { className: "project-new" }, el("label", { htmlFor: "new-name" }, "Название проекта"),
      el("div", {}, input, el("button", { type: "submit", className: "primary" }, "Создать проект")));
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!clean(input.value)) return;
      setFacts({ name: clean(input.value) });
      save(currentOrNew(), "Проект создан");
      open("overview");
      root.querySelector("h1").focus({ preventScroll: true });
    });
    return [
      el("h1", { tabIndex: -1 }, "Мой проект"),
      el("p", { className: "section-sub" }, "Для начала хватит названия. Остальное можно взять из презентации или дописать, когда понадобится."),
      form,
      el("div", { className: "actions" }, button("Загрузить презентацию", "secondary", () => go("documents")))
    ];
  }

  // Название изменилось вне профиля: это либо новый проект, либо новое имя старого. Решает автор.
  function renderRename(profile) {
    const others = list.filter(({ name }) => name);
    if (profile || isDemo() || !others.length || !clean(facts().name)) return [];
    return [el("div", { className: "project-note" },
      el("p", {}, "У этого названия пока нет истории показателей. Если проект просто переименован, продолжите прежнюю."),
      ...others.slice(-3).map(old => button("Продолжить историю «" + old.name + "»", "btn-compact", () => {
        const name = firstLine(facts().name);
        save({ ...old, name }, "Новое название: " + name);
        open();
      })))];
  }

  function renderOffers() {
    return offers.map(({ key, label, text }) => el("div", { className: "project-note" },
      el("p", {}, "В ответе «" + label + "» остался прежний текст: он идёт в презентацию и заявки."),
      el("dl", {}, el("div", {}, el("dt", {}, "Сейчас"), el("dd", {}, facts()[key])), el("div", {}, el("dt", {}, "По показателям"), el("dd", {}, text))),
      el("div", { className: "note-actions" },
        button("Подставить показатели", "btn-compact", () => { offers = offers.filter(offer => offer.key !== key); setFacts({ [key]: text }); notice = "Ответ «" + label + "» обновлён."; render(); }),
        button("Оставить мой текст", "text-btn", () => { offers = offers.filter(offer => offer.key !== key); render(); }))));
  }

  /** Мягкое предложение: появляется после существенных изменений, ничего не отправляет само. */
  function renderUpdateOffer(profile) {
    const changes = notableChanges(profile);
    // Кто ещё ничего не передавал, увидит предложение только после второго обновления: первое нужно ему самому.
    if (profile.offerOff || !changes.length || profile.offerLater === changesMark(changes) || (!profile.lastSent && profile.history.length < 2)) return [];
    const sent = profile.lastSent;
    const chosen = groups ?? profile.groups;
    const hidden = Object.keys(shareGroups).filter(key => !chosen.includes(key));
    const names = keys => keys.map(key => shareGroups[key].title.toLowerCase()).join(", ");
    const stage = latest(profile).stage;
    const benefit = changes.some(({ key }) => key === "stage") && stage ? "Офис увидит стадию «" + stages[stage] + "» и сможет подсказать программы под неё." : "Офис увидит свежие цифры, и вам не придётся пересказывать их в запросе или заявке.";
    const set = (patch, text) => { save({ ...currentOrNew(), ...patch }, "", true); notice = text; render(); root.querySelector("#project-message")?.scrollIntoView({ block: "nearest" }); };
    return [el("section", { className: "project-note update-offer", "aria-labelledby": "update-offer-title" },
      el("h2", { id: "update-offer-title" }, "Вы обновили показатели проекта. Хотите обновить сведения в МФТИ?"),
      el("p", { className: "small" }, sent ? "Последнее подтверждение: " + readableDate(dayOf(sent.updatedAt)) + "." : "Раньше вы ничего не передавали. Это необязательно: подбор, документы и история работают и без Офиса."),
      el("table", { className: "compare" }, el("thead", {}, el("tr", {}, ...["Что изменилось", sent ? "Есть у Офиса" : "Раньше", "Сейчас"].map(text => el("th", { scope: "col" }, text)))),
        el("tbody", {}, ...changes.map(({ label, before, after }) => el("tr", { className: "is-changed" }, el("th", { scope: "row" }, label), el("td", { "data-label": sent ? "Есть у Офиса" : "Раньше" }, before), el("td", { "data-label": "Сейчас" }, after))))),
      el("dl", {}, el("div", {}, el("dt", {}, "Уйдёт в Офис"), el("dd", {}, chosen.length ? names(chosen) : "Пока ничего: сначала выберите данные")),
        el("div", {}, el("dt", {}, "Останется у вас"), el("dd", {}, hidden.length ? names(hidden) : "Файлы, тексты анкет и расчёт экономики")), el("div", {}, el("dt", {}, "Зачем это вам"), el("dd", {}, benefit))),
      el("div", { className: "note-actions" },
        ...(chosen.length ? [button("Обновить сведения", "primary", () => confirmUpdate(profile), { id: "offer-send" })] : []),
        button("Выбрать данные", chosen.length ? "secondary" : "primary", () => { open("office"); root.querySelector("#share-about").focus(); }, { id: "offer-choose" }),
        button("Позже", "text-btn", () => set({ offerLater: changesMark(changes) }, "Хорошо. Напомним, когда показатели изменятся ещё раз."), { id: "offer-later" }),
        button("Не предлагать автоматически", "text-btn", () => set({ offerOff: true }, "Больше не предлагаем. Включить обратно можно в разделе «Связь с МФТИ»."), { id: "offer-off" })),
      el("p", { className: "small" }, "Перед отправкой покажем всё, что уйдёт. Без подтверждения ничего не передаётся."))];
  }

  /* Обзор */

  function renderOverview(profile, own) {
    const record = latest(profile);
    const known = metrics.filter(({ key }) => record && record[key] !== null);
    const unknown = metrics.filter(({ key }) => !record || record[key] === null);
    const unseen = found();
    const ready = readiness(own, profile, unseen);
    const rows = [
      ["Отрасль", profile.industry.join(", "), "industry"], ["Вуз", profile.notStudent ? "Не студенты" : profile.university, "university"], ["Команда", own.team, "team"], ["Достижения", own.results, "results"],
      ["Нужно сейчас", [profile.needs.map(key => needLabels[key]).join(", "), own.ask].filter(Boolean).join("\n"), "ask"],
      ["Пройденные программы", profile.programs.join("\n"), "programs"], ["Акселераторы", profile.accelerators.join("\n"), "accelerators"],
      ["Контакты", profile.contacts || own.contacts, "contacts"]
    ];
    return [
      el("section", { className: "now", "aria-label": "Текущие показатели" },
        ...(known.length ? [el("dl", { className: "now-list" }, ...known.map(metric => el("div", {}, el("dt", {}, metric.label), el("dd", {}, sayMetric(metric, record[metric.key])))))]
          : [el("p", { className: "now-empty" }, "Показателей пока нет. Первое обновление займёт минуту: заполните только то, что знаете.")]),
        ...(known.length ? [el("p", { className: "small" }, "На " + readableDate(record.date) + "." + (unknown.length ? " Нет данных: " + unknown.map(({ label }) => label.toLowerCase()).join(", ") + "." : ""))] : [])),
      el("div", { className: "project-grid" },
        el("dl", { className: "board-facts" }, ...rows.map(([label, value, key]) => el("div", {}, el("dt", {}, label),
          el("dd", {}, clean(value) || (unseen.includes(key) ? button("Есть в документах, подтвердите", "text-btn", () => go("review", key), { "aria-label": label + ": есть в документах, подтвердите" }) : button("Добавить", "text-btn", () => editProfile(key), { "aria-label": "Добавить: " + label })))))),
        el("section", { className: "ready-card" },
          el("h2", {}, "Готовность к подаче"),
          el("p", { className: "ready-count" }, ready.done + " из " + ready.total),
          el("progress", { max: ready.total, value: ready.done, "aria-label": "Готовность профиля" }),
          ...(ready.unconfirmed.length ? [el("p", { className: "small" }, "Есть в документах, осталось подтвердить:"),
            el("ul", {}, ...ready.unconfirmed.map(({ key, label }) => el("li", {}, button(label, "text-btn", () => go("review", key)))))] : []),
          ...(ready.missing.length ? [el("p", { className: "small" }, "Чтобы черновики заявок не выходили пустыми, добавьте:"),
            el("ul", {}, ...ready.missing.map(({ key, label }) => el("li", {}, button(label, "text-btn", () => fillMissing(key)))))]
            : ready.unconfirmed.length ? [] : [el("p", { className: "small" }, "Главное заполнено. Требования конкретной программы сверьте на её странице.")]),
          el("div", { className: "note-actions" }, button("Подобрать программы", "btn-compact", () => go("programs")), button("Собрать документы", "btn-compact", () => go("draft")))))
    ];
  }

  function fillMissing(key) {
    if (key === "record") updateMetrics();
    else if (["name", "industry", ...factInputs.map(field => field.key)].includes(key)) editProfile(key);
    else go("review", key);
  }

  /* Динамика */

  function renderGrowth(profile) {
    const records = timeline(profile);
    if (!records.length) return [el("div", { className: "growth-empty" }, el("p", {}, "Здесь появятся графики. Сохраните первые показатели, а через месяц добавьте следующие."), button("Обновить показатели", "secondary", updateMetrics))];
    const now = records.at(-1);
    return [
      el("div", { className: "growth" },
        el("div", { className: "growth-list", role: "group", "aria-label": "Показатель на графике" }, ...metrics.map(metric =>
          button("", "growth-item", () => { metricKey = metric.key; render(); root.querySelector('[data-metric="' + metric.key + '"]').focus({ preventScroll: true }); },
            { "data-metric": metric.key, "aria-pressed": String(metric.key === metricKey) }))),
        el("figure", { className: "growth-chart" }, el("figcaption", {}), el("div", { className: "growth-plot" }), el("p", { className: "small", id: "growth-point", role: "status" }))),
      el("h2", { className: "project-h2" }, "История"),
      el("p", { className: "small" }, "Записи не стираются. Чтобы исправить цифру, сохраните показатели с той же датой ещё раз: на графике останется последняя."),
      el("ol", { className: "history" }, ...historyOf(profile, records))
    ].map(node => {
      node.querySelectorAll?.(".growth-item").forEach((item, index) => item.append(el("span", {}, metrics[index].label), el("b", {}, sayMetric(metrics[index], now[metrics[index].key]))));
      return node;
    });
  }

  function historyOf(profile, records) {
    const updates = records.map((record, index) => {
      const changes = compareRecords(records[index - 1], record).filter(({ after }) => index || after !== "Нет данных");
      return { at: record.date, order: 1, node: el("li", {}, el("time", { dateTime: record.date }, readableDate(record.date)),
        el("div", {}, changes.length ? el("ul", {}, ...changes.map(({ label, before, after }) => el("li", {}, label + ": ", ...(index ? [el("span", { className: "was" }, before), " → "] : []), el("b", {}, after)))) : el("p", {}, "Показатели подтверждены без изменений"))) };
    });
    const events = profile.log.map(({ at, text }) => ({ at: dayOf(at), order: 0, node: el("li", {}, el("time", { dateTime: at }, readableDate(dayOf(at))), el("div", {}, el("p", {}, text))) }));
    return [...updates, ...events].map((item, index) => ({ ...item, index })).sort((a, b) => b.at.localeCompare(a.at) || b.order - a.order || b.index - a.index).map(({ node }) => node);
  }

  function drawChart(profile) {
    const plot = root.querySelector(".growth-plot");
    if (!plot) return;
    const metric = metrics.find(({ key }) => key === metricKey);
    const points = series(profile, metricKey);
    root.querySelector(".growth-chart figcaption").textContent = metric.label + (metric.unit ? ", " + metric.unit : "");
    const known = points.filter(({ value }) => value !== null);
    const missed = points.length - known.length;
    const summary = !known.length ? "По этому показателю данных ещё нет." : (known.length === 1 ? "Линия появится после второго значения. " : "") + (missed ? "Пропуски на графике: в эти даты данных не было, это не ноль." : "");
    const status = root.querySelector("#growth-point");
    status.textContent = summary;
    plot.replaceChildren();
    if (known.length) drawLine(plot, { points, label: metric.label, say: value => sayMetric(metric, value), onPoint: point => { status.textContent = point ? readableDate(point.date) + ": " + sayMetric(metric, point.value) : summary; } });
  }
  let width = 0;
  new ResizeObserver(([{ contentRect }]) => {
    if (Math.round(contentRect.width) === width) return;
    width = Math.round(contentRect.width);
    if (tab === "growth" && current()) drawChart(current());
  }).observe(root);

  /* Связь с МФТИ */

  const demoName = name => (isDemo() ? name + " (демо)" : name);
  const allowedOf = profile => allowed ?? profile.consent;
  function updateOf(profile) {
    const own = facts();
    const details = Object.fromEntries(Object.keys(detailLabels).map(key => [key, clean(own[key])]));
    return buildUpdate(profile, { name: demoName(firstLine(own.name) || profile.name), description: clean(own.about), details, contacts: clean(profile.contacts || own.contacts), ...papers() }, { ...allowedOf(profile), groups: groups ?? profile.groups });
  }

  function renderOffice(profile) {
    const chosen = groups ?? profile.groups;
    const sent = profile.lastSent;
    const changed = sent ? compareUpdates(sent, updateOf(profile), chosen).filter(({ isChanged }) => isChanged) : [];
    const check = (label, about, isOn, onSet, id) => {
      const input = el("input", { type: "checkbox", id, checked: isOn });
      input.addEventListener("change", () => { onSet(input.checked); notice = ""; render(); root.querySelector("#" + id).focus({ preventScroll: true }); });
      return el("label", { className: "check share-row", htmlFor: id }, input, el("span", {}, el("b", {}, label), about));
    };
    return [el("div", { className: "project-grid" },
      el("div", {},
        el("fieldset", { className: "share" }, el("legend", {}, "Что передать Офису"),
          ...Object.entries(shareGroups).map(([key, { title, about }]) => check(title, about, chosen.includes(key), isOn => {
            groups = Object.keys(shareGroups).filter(group => (group === key ? isOn : chosen.includes(group)));
          }, "share-" + key)),
          el("h3", { className: "share-more" }, "Кому ещё можно показать"),
          ...Object.entries(audiences).filter(([key]) => key !== "partnerMoney" || (allowedOf(profile).partners && chosen.includes("money"))).map(([key, { title, about }]) => check(title, about, allowedOf(profile)[key] === true, isOn => { allowed = { ...allowedOf(profile), [key]: isOn, ...(key === "partners" && !isOn ? { partnerMoney: false } : {}) }; }, "share-to-" + key))),
        el("p", { className: "small" }, "Исходные файлы, тексты анкет и расчёт экономики не передаются никому."),
        el("div", { className: "actions" },
          button("Обновить статус проекта", "primary", () => confirmUpdate(profile), { id: "send-update", disabled: !chosen.length }),
          ...(sent ? [button("Скачать JSON", "secondary", () => download(sent))] : [])),
        el("p", { className: "small" }, chosen.length ? "Сначала покажем, что изменилось. Без подтверждения ничего не сохранится." : "Отметьте хотя бы один пункт. Заранее ничего не выбрано."),
        el("p", { className: "project-warning" }, "Это прототип: сервера нет, в МФТИ ничего не уходит. Подтверждённое обновление сохраняется в этом браузере, его увидит кабинет МФТИ на этом же устройстве.")),
      el("aside", { className: "office-side" },
        el("h2", {}, profile.consent.office ? "Согласие действует" : "Сейчас ничего не передаётся"),
        el("p", {}, sent ? "Последнее обновление: " + readableDate(dayOf(sent.updatedAt)) + "." : "Вы ещё не передавали обновлений."),
        ...(sent ? [el("p", { className: "small" }, changed.length ? "С тех пор изменилось: " + changed.map(({ label }) => label.toLowerCase()).join(", ") + "." : "С тех пор ничего не изменилось.")] : []),
        ...(profile.consent.office ? [button("Отозвать согласие", "text-btn", () => revoke(profile), { id: "revoke" }),
          el("p", { className: "small" }, "Можно и сузить согласие: снимите отметку и подтвердите обновление. Снятое сразу исчезнет из кабинета, графиков, отчётов и подборок.")] : []),
        el("label", { className: "check" }, el("input", { type: "checkbox", id: "offer-on", checked: !profile.offerOff, onchange: event => { save({ ...currentOrNew(), offerOff: !event.target.checked, offerLater: "" }, "", true); notice = event.target.checked ? "Будем предлагать обновить сведения после важных изменений." : "Больше не предлагаем обновлять сведения."; render(); } }), el("span", {}, "Предлагать обновить сведения после важных изменений")),
        el("h3", {}, "Зачем это Офису"),
        el("p", {}, "После акселератора Офис теряет проекты из виду. По свежим данным он видит, кто дошёл до пилота или продаж и кому что нужно."),
        el("h3", {}, "Зачем это вам"),
        el("ul", {}, ...["Подбор программ идёт по текущей стадии", "Пустые места в презентации и заявках заполняются показателями", "Офис видит ваш запрос и может предложить помощь", "С вашего согласия проект может попасть в подборку для компаний"].map(text => el("li", {}, text))),
        el("p", { className: "small" }, "Поддержку или инвестиции это не гарантирует."))),
      ...renderPrograms(profile), renderRequests(profile)];
  }

  /** Программы ОСП под этот проект. Если ничего не подходит, так и говорим. */
  function renderPrograms(profile) {
    const own = facts();
    const outside = isExternal(profile);
    const record = latest(profile);
    if (!record?.stage && !clean(own.about) && !clean(own.problem)) return [];
    const { profile: found, allItems } = recommendOpportunities(own, { known: known(), items: programs().filter(({ category }) => category === "osp") });
    const items = allItems.filter(item => item.recommended && item.status !== "closed").slice(0, 3);
    return [el("section", { className: "asks" },
      el("div", { className: "asks-head" }, el("h2", {}, "Программы ОСП для вашего проекта"), button("Предложить проект Офису", "secondary", () => askOffice(profile, true), { id: "offer-project" })),
      el("p", { className: "small" }, (outside ? "Команда не из МФТИ: внутренний трек диплома не показываем. Берут ли внешних участников, проверьте на странице программы. " : "") + "Участие и передача сведений необязательны, остальные разделы работают без них."),
      ...(items.length ? [el("ul", { className: "asks-list" }, ...items.map(item => { const { matched, check } = explainOpportunity(item, own, found); return el("li", {},
        el("div", {}, el("a", { href: item.url, target: "_blank", rel: "noopener", className: "inline-link" }, item.title), el("p", { className: "small" }, item.statusLabel)),
        el("div", {}, el("p", {}, matched.join(". ") + "."), ...(check.length ? [el("p", { className: "small" }, "Проверьте: " + check[0])] : [])),
        el("p", { className: "asks-status" }, item.applyFormId || item.messageRecipient ? button(item.applyFormId ? "Открыть заявку" : "Собрать пост", "btn-compact", () => apply(item), { "aria-label": (item.applyFormId ? "Открыть заявку: " : "Собрать пост: ") + item.title }) : "")); }))]
        : [el("p", {}, "Сейчас подходящих программ ОСП не нашлось. ", button("Посмотреть гранты и другие программы", "text-btn", () => go("programs")))]))];
  }

  /* Запросы в Офис: статус и ответ приходят из кабинета МФТИ. */

  function renderRequests(profile) {
    const { tracker, requests } = office().founderView(profile.projectId);
    const offered = id => programs().find(item => item.id === id);
    return el("section", { className: "asks", id: "asks" },
      el("div", { className: "asks-head" }, el("h2", {}, "Запросы в Офис"), button("Написать запрос", "secondary", () => askOffice(profile), { id: "ask-office" })),
      ...(tracker ? [el("p", {}, "Ваш трекер: " + tracker.name + ". " + tracker.about + ".")] : []),
      ...(requests.length ? [el("ul", { className: "asks-list" }, ...requests.map(request => {
        const program = offered(request.programId);
        return el("li", {}, el("div", {}, el("b", {}, request.categoryLabel), el("p", { className: "small" }, readableDate(dayOf(request.createdAt)))),
          el("div", {}, el("p", {}, request.text),
            ...(request.reply ? [el("p", { className: "asks-reply" }, "Ответ Офиса: " + request.reply)] : []),
            ...(request.expert ? [el("p", {}, "Предлагают эксперта: " + request.expert.name + ". " + request.expert.about + ".")] : []),
            ...(program ? [el("p", {}, "Предлагают программу: ", el("a", { href: program.url, target: "_blank", rel: "noopener", className: "inline-link" }, program.title))] : [])),
          el("p", { className: "asks-status" }, requestStatuses[request.status]));
      }))] : [el("p", { className: "small" }, "Пока запросов нет. Можно попросить о клиентах, эксперте, гранте или подготовке к питчу.")]));
  }

  function askOffice(profile, isIntro = false) {
    const category = pickOne("ask-category", Object.entries(requestCategories).map(([key, { label }]) => [key, label]), isIntro ? "expert" : "clients");
    const text = area("ask-text", isIntro ? "Хотим познакомиться с Офисом и понять, какая программа подойдёт проекту" + (firstLine(facts().name) ? " «" + firstLine(facts().name) + "»" : "") + "." : "", 4);
    openDialog("Запрос в Офис", [row("Тема", category), row("Что нужно", text, "Одна конкретная просьба: кого ищете, к какому сроку."),
      el("p", { className: "small" }, "Запрос появится в кабинете МФТИ этого браузера вместе с названием проекта. Остальные сведения передаются только по вашим отметкам выше.")], "Передать запрос", () => {
      if (clean(text.value).length < 10) { text.focus(); return "Опишите просьбу хотя бы одним предложением."; }
      try { office().addRequest({ projectId: profile.projectId, projectName: firstLine(facts().name) || profile.name || "Проект без названия", category: category.value, text: clean(text.value).slice(0, 1500) }); }
      catch (error) { return "Запрос не сохранён: " + error.message; }
      if (!current()) save(profile);
      notice = "Запрос передан в кабинет МФТИ на этом устройстве.";
      return "";
    }, "#ask-office");
  }

  function download(update) {
    const link = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(update, null, 2)], { type: "application/json" })), download: "Обновление для МФТИ, " + (update.name || "проект").replace(/[\\/:*?"<>|]/gu, " ").slice(0, 60) + ", " + dayOf(update.updatedAt) + ".json" });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  // Общий журнал с кабинетом МФТИ: только дописываем.
  function writeUpdate(update) {
    try {
      const next = appendUpdate(localStorage.getItem(UPDATES_KEY), update);
      if (next === null) return "Журнал обновлений в браузере повреждён. Мы его не трогали, обновление не сохранено.";
      localStorage.setItem(UPDATES_KEY, next);
      return "";
    } catch { return "Браузер не дал сохранить обновление: хранилище закрыто или заполнено."; }
  }

  function confirmUpdate(profile) {
    const chosen = groups ?? profile.groups;
    const update = updateOf(profile);
    const rows = compareUpdates(profile.lastSent, update, chosen);
    const table = el("table", { className: "compare" },
      el("thead", {}, el("tr", {}, ...["Сведения", "Было", "Станет"].map(text => el("th", { scope: "col" }, text)))),
      el("tbody", {}, ...rows.map(({ label, before, after, isChanged }) => el("tr", { className: isChanged ? "is-changed" : "" }, el("th", { scope: "row" }, label), el("td", { "data-label": "Было" }, before), el("td", { "data-label": "Станет" }, after)))));
    const dialog = openDialog("Проверьте обновление", [
      el("p", { className: "small" }, (profile.lastSent ? "Сравниваем с обновлением от " + readableDate(dayOf(profile.lastSent.updatedAt)) + ". " : "Это первое обновление. ") + "Кроме Офиса увидят: " + (["experts", "partners"].filter(key => update.consent[key]).map(key => ({ experts: "эксперты", partners: "партнёры" + (update.consent.partnerMoney ? " вместе с выручкой" : " без выручки") })[key]).join(", ") || "никто") + "."),
      table,
      el("p", { className: "small" }, "Запись появится в локальном журнале этого браузера." + (isDemo() ? " Она помечена словом «демо» и останется там после выхода из демо." : ""))
    ], "Подтвердить", () => {
      const sentUpdate = { ...update, updatedAt: stamp(profile) };
      const problem = writeUpdate(sentUpdate);
      if (problem) return problem;
      save({ ...profile, groups: chosen, consent: sentUpdate.consent, lastSent: sentUpdate }, "Обновление для МФТИ подтверждено: " + chosen.map(key => shareGroups[key].title.toLowerCase()).join(", "));
      groups = allowed = null;
      notice = "Обновление подтверждено и сохранено в этом браузере. На сервер ничего не отправлено.";
      return "";
    }, "#send-update");
    return dialog;
  }

  function revoke(profile) {
    openDialog("Отозвать согласие?", [el("p", {}, "Кабинет МФТИ сразу перестанет показывать ваши сведения."),
      el("h3", {}, "Исчезнет у Офиса"), el("p", {}, "Описание, стадия, показатели, графики, лист, заявки и контакты: в карточке, поиске, отчётах, выгрузках и подборках для партнёров и экспертов."),
      el("h3", {}, "Останется у Офиса"), el("p", {}, "Название с пометкой «Согласие отозвано», тексты ваших запросов и внутренние заметки сотрудников. Файлы, которые сотрудник скачал раньше, отозвать нельзя."),
      el("h3", {}, "Останется у вас"), el("p", {}, "Вся ваша история и документы в этом браузере. Если снова дадите согласие, прежние сведения к Офису не вернутся: он увидит только новое обновление. Это прототип без сервера: старые записи журнала лежат в этом браузере, кабинет их не читает.")], "Отозвать", () => {
      const problem = writeUpdate(buildRevocation(profile.projectId, stamp(profile)));
      if (problem) return problem;
      save({ ...profile, groups: [], consent: noConsent(), lastSent: null, offerOff: true, offerLater: "" }, "Согласие на передачу в МФТИ отозвано");
      groups = allowed = null;
      notice = "Согласие отозвано. В кабинете МФТИ прежние сведения больше не показываются.";
      return "";
    }, "#project-message");
  }

  /* Окна */

  // onSave возвращает текст ошибки или пустую строку.
  function openDialog(title, body, saveLabel, onSave, focusAfter) {
    const message = el("p", { className: "hint", role: "alert" });
    const form = el("form", { method: "dialog" }, el("h2", {}, title), ...body, message,
      el("div", { className: "actions" }, el("button", { type: "submit", className: "primary" }, saveLabel), button("Отмена", "text-btn", () => dialog.close())));
    const dialog = el("dialog", { className: "export project-dialog", "aria-label": title }, form);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const problem = onSave();
      if (problem) { message.textContent = problem; return; }
      dialog.close();
      render();
      const target = root.querySelector(focusAfter);
      if (target?.id === "project-message") target.tabIndex = -1;
      target?.focus({ preventScroll: true });
    });
    dialog.addEventListener("close", () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  const row = (label, input, hint = "") => el("div", { className: "form-row" }, el("label", { htmlFor: input.id }, label), ...(hint ? [el("p", { className: "small", id: input.id + "-hint" }, hint)] : []), input);
  const area = (id, value, rows) => el("textarea", { id, rows, value: value ?? "", className: "form-area", "aria-describedby": id + "-hint" });
  const pickOne = (id, options, value) => { const node = el("select", { id }, ...options.map(([key, text]) => el("option", { value: key }, text))); node.value = value; return node; };

  function updateMetrics() {
    const profile = currentOrNew();
    const last = latest(profile);
    const date = el("input", { type: "date", id: "m-date", value: today(), max: today(), required: true });
    const stage = pickOne("m-stage", [["", "Не указана"], ...Object.entries(stages)], last?.stage ?? "");
    const status = pickOne("m-status", Object.entries(projectStatuses), last?.status ?? "active");
    const inputs = metrics.map(metric => el("input", { id: "m-" + metric.key, inputMode: metric.unit ? "decimal" : "numeric", autocomplete: "off", "aria-describedby": "m-" + metric.key + "-hint" }));
    const errors = metrics.map(metric => el("p", { className: "field-error", id: "m-" + metric.key + "-error" }));
    const same = button("Остальное как в прошлый раз", "btn-compact", () => metrics.forEach(({ key }, index) => { if (!inputs[index].value.trim() && last[key] !== null) inputs[index].value = String(last[key]).replace(".", ","); }));
    openDialog("Обновить показатели", [
      el("p", { className: "small" }, "Заполните только то, что знаете. Пустое поле значит «нет данных», ноль значит ноль."),
      el("div", { className: "form-grid" }, row("На дату", date), row("Стадия", stage), row("Проект", status)),
      el("div", { className: "form-grid" }, ...metrics.map((metric, index) => {
        const node = row(metric.label + (metric.unit ? ", " + metric.unit : ""), inputs[index], last ? "Было: " + sayMetric(metric, last[metric.key]).toLowerCase() : " ");
        node.append(errors[index]);
        return node;
      })),
      ...(last && metrics.some(({ key }) => last[key] !== null) ? [same] : [])
    ], "Сохранить", () => {
      if (!date.value || date.value > today()) { date.focus(); return "Укажите дату не позже сегодняшней."; }
      const read = metrics.map((metric, index) => readMetric(metric, inputs[index].value));
      read.forEach(({ problem }, index) => { errors[index].textContent = problem ?? ""; inputs[index].setAttribute("aria-invalid", String(Boolean(problem))); });
      const wrong = read.findIndex(({ problem }) => problem);
      if (wrong >= 0) { inputs[wrong].focus(); return "Проверьте отмеченные поля."; }
      const record = { date: date.value, at: stamp(profile), stage: stage.value || null, status: status.value, ...Object.fromEntries(metrics.map(({ key }, index) => [key, read[index].value])) };
      if (!record.stage && read.every(({ value }) => value === null) && record.status === "active") return "Пока нечего сохранять: укажите стадию или хотя бы один показатель.";
      const next = save({ ...profile, history: [...profile.history, record] });
      if (latest(next) === next.history.at(-1)) {
        const fresh = metricFacts(next);
        offers = [["results", "Подтверждённые результаты"], ["finance", "Финансовые показатели"]].map(([key, label]) => ({ key, label, text: fresh[key] })).filter(({ key, text }) => text && clean(facts()[key]) && clean(facts()[key]) !== text);
      }
      tab = "growth";
      metricKey = metrics.find(({ key }) => key === metricKey && record[key] !== null)?.key ?? metrics.find(({ key }) => record[key] !== null)?.key ?? metricKey;
      notice = "Показатели на " + readableDate(record.date) + " сохранены.";
      return "";
    }, ".project-actions .primary");
  }

  function editProfile(focusKey = "") {
    const profile = currentOrNew();
    const own = facts();
    const id = key => "p-" + key;
    let logo = profile.logo;
    const name = el("input", { id: id("name"), value: firstLine(own.name), maxLength: 120, autocomplete: "off" });
    const texts = Object.fromEntries(factInputs.map(({ key, rows }) => [key, area(id(key), own[key], rows)]));
    const preview = el("span", { className: "logo-preview" });
    const showLogo = () => preview.replaceChildren(...(logo ? [el("img", { src: logo, alt: "Новый логотип" }), button("Убрать", "text-btn", () => { logo = ""; showLogo(); })] : []));
    showLogo();
    const logoError = el("p", { className: "field-error", role: "status" });
    const file = el("input", { type: "file", id: id("logo"), accept: "image/png,image/jpeg,image/webp" });
    file.addEventListener("change", async () => {
      if (!file.files[0]) return;
      try { logo = await readLogo(file.files[0]); logoError.textContent = ""; showLogo(); } catch { logoError.textContent = "Не удалось открыть картинку. Подойдут PNG, JPG и WebP."; }
    });
    const boxes = (keys, chosen, prefix) => keys.map(([key, text], index) => el("label", { className: "chip" }, el("input", { type: "checkbox", id: id(prefix) + (index ? index : ""), value: key, checked: chosen.includes(key) }), text));
    const picked = holder => [...holder.querySelectorAll("input:checked")].map(({ value }) => value);
    const known = Object.values(domainLabels);
    const industry = el("div", { className: "chips" }, ...boxes(known.map(text => [text, text]), profile.industry, "industry"));
    const otherIndustry = el("input", { id: id("other"), value: profile.industry.filter(text => !known.includes(text)).join(", "), autocomplete: "off", maxLength: 120 });
    const needs = el("div", { className: "chips" }, ...boxes(Object.entries(needLabels), profile.needs, "needs"));
    const programs = area(id("programs"), profile.programs.join("\n"), 2);
    const accelerators = area(id("accelerators"), profile.accelerators.join("\n"), 2);
    const contacts = area(id("contacts"), profile.contacts || own.contacts, 2);
    const university = el("input", { id: id("university"), value: profile.university, maxLength: 120, autocomplete: "off", "aria-describedby": id("university") + "-hint", disabled: profile.notStudent });
    const notStudent = el("input", { type: "checkbox", id: id("not-student"), checked: profile.notStudent });
    notStudent.addEventListener("change", () => { university.disabled = notStudent.checked; });
    const source = pickOne(id("source"), [["", "Не указано"], ...Object.entries(sources)], profile.source);
    const set = (title, holder) => el("fieldset", { className: "form-row" }, el("legend", {}, title), holder);
    const fact = key => { const { label, hint } = factInputs.find(field => field.key === key); return row(label, texts[key], hint); };
    openDialog("Профиль проекта", [
      el("p", { className: "small" }, "Обязательных полей нет. Ответы сразу идут в презентацию, лист и заявки."),
      row("Название", name),
      el("div", { className: "form-row" }, el("label", { htmlFor: file.id }, "Логотип"), preview, file, logoError),
      fact("about"), set("Отрасль", industry), row("Другая отрасль", otherIndustry), fact("team"), fact("results"), set("Какая помощь нужна", needs), fact("ask"),
      row("Пройденные программы", programs, "Каждая с новой строки."), row("Акселераторы", accelerators, "Где участвовали или участвуете."),
      row("Вуз, необязательно", university, "Сервис работает для любых команд. В МФТИ уйдёт, только если вы отметите это отдельно."), el("label", { className: "check" }, notStudent, el("span", {}, "Мы не студенты")), row("Откуда узнали об ОСП, необязательно", source),
      row("Контакты", contacts, "Хранятся в этом браузере и попадают в ваши документы. В МФТИ уйдут, только если вы отметите это отдельно.")
    ], "Сохранить", () => {
      if (!clean(name.value) && list.length && !isDemo()) { name.focus(); return "Впишите название: по нему сервис находит историю проекта."; }
      const patch = Object.fromEntries([["name", name], ...Object.entries(texts)].map(([key, node]) => [key, clean(node.value)])
        .filter(([key, value]) => value !== (key === "name" ? firstLine(own.name) : clean(own[key]))));
      const next = { ...profile, name: firstLine(name.value), logo,
        industry: [...new Set([...picked(industry), ...otherIndustry.value.split(",").map(clean).filter(Boolean)])], needs: picked(needs),
        programs: linesOf(programs.value), accelerators: linesOf(accelerators.value), contacts: clean(contacts.value), university: notStudent.checked ? "" : clean(university.value), notStudent: notStudent.checked, source: source.value };
      const clash = !isDemo() && list.find(other => other.projectId !== profile.projectId && sameName(other.name, next.name));
      if (clash) { name.focus(); return "Проект с таким названием уже есть в этом браузере. Выберите другое."; }
      const titles = { name: "название", about: "описание", team: "команда", results: "достижения", ask: "запрос", logo: "логотип", industry: "отрасль", needs: "потребности", programs: "программы", accelerators: "акселераторы", contacts: "контакты", university: "вуз", notStudent: "отметка «не студенты»", source: "откуда узнали об ОСП" };
      const changed = [...Object.keys(patch), ...["logo", "industry", "needs", "programs", "accelerators", "contacts", "university", "notStudent", "source"].filter(key => JSON.stringify(next[key]) !== JSON.stringify(profile[key]))];
      if (!changed.length) return "";
      if (Object.keys(patch).length) setFacts(patch);
      save(next, "Изменён профиль: " + changed.map(key => titles[key]).join(", "));
      notice = "Профиль сохранён.";
      return "";
    }, ".project-actions .secondary");
    if (focusKey) document.getElementById(id(focusKey))?.focus();
  }

  async function readLogo(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
    const canvas = el("canvas", { width: Math.max(1, Math.round(bitmap.width * scale)), height: Math.max(1, Math.round(bitmap.height * scale)) });
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  }

  /** Что автор указал о стадии, темах и задачах: для подбора программ. */
  function known() {
    const profile = current();
    if (!profile) return {};
    const keys = Object.entries(domainLabels).filter(([, text]) => profile.industry.includes(text)).map(([key]) => key);
    return { stage: catalogStageOf(profile) ?? undefined, domains: keys, goals: profile.needs, isExternal: isExternal(profile) };
  }

  return {
    render, open, current, known,
    hasAny: () => list.length > 0,
    resetDemo() { demo = null; groups = allowed = null; offers = []; notice = ""; tab = "overview"; },
    restoreDemo(profile) { demo = readProfile(JSON.stringify(profile)); },
    /** Удаляет профиль вместе с проектом. Действующее согласие отзывается, иначе его потом не отозвать. */
    remove(name) {
      const profile = list.find(item => sameName(item.name, name));
      if (!profile) return "";
      const problem = profile.consent.office ? writeUpdate(buildRevocation(profile.projectId, stamp(profile))) : "";
      if (problem) return problem;
      list = readAll().filter(({ projectId }) => projectId !== profile.projectId);
      try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch { /* хранилища нет, удалять нечего */ }
      return "";
    }
  };
}
