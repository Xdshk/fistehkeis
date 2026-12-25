// Хранилище обоих кабинетов. Экраны знают только эти функции: чтобы перейти на сервер, меняется adapter, а не интерфейс.
// Сейчас данные лежат в браузере: это синхронизация вкладок одного устройства, а не многопользовательская система.
import { UPDATES_KEY, appendUpdate, readUpdate } from "./profile.mjs?v=20261226a";
import { requestCategories } from "./office-model.mjs?v=20261226a";
import { DEMO_DAY, dayOf, stampNow } from "./dates.mjs?v=20261226a";
import { demoSeed } from "./office-demo.mjs?v=20261226a";

export const REQUESTS_KEY = "osp:requests:v1";
const VERSION = 1;
export const stateKey = base => "osp:office:" + base + ":v1";
export const bases = { demo: "Демо", work: "Рабочая" };
const emptySeed = Object.fromEntries(Object.keys(demoSeed).map(type => [type, []]));
/** Вымышленные записи узнаются по идентификатору и никогда не попадают в рабочую базу, и наоборот. */
export const isDemoId = id => String(id ?? "").startsWith("demo-");

export const browserAdapter = {
  read: key => localStorage.getItem(key),
  write: (key, text) => localStorage.setItem(key, text),
  // Событие приходит только из других вкладок.
  onChange: listener => addEventListener("storage", event => listener(event.key))
};

const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const listOf = text => { const data = parse(text); return Array.isArray(data) ? data : []; };

// Записи демо, сделанные до появления демо-дня, встают в этот же день перед новыми.
const inDemoDay = (at, index) => (dayOf(at) > DEMO_DAY ? new Date(Date.parse(DEMO_DAY + "T09:00:00.000Z") + index * 1000).toISOString() : at);

export function createStore(base, adapter = browserAdapter) {
  const seed = base === "demo" ? demoSeed : emptySeed;
  const mine = id => isDemoId(id) === (base === "demo");
  const listeners = new Set();
  let cache = null;
  const forget = () => { cache = null; for (const listener of listeners) listener(); };
  adapter.onChange?.(key => { if (key === null || [stateKey(base), UPDATES_KEY, REQUESTS_KEY].includes(key)) forget(); });

  function readState() {
    const state = parse(adapter.read(stateKey(base)));
    // Данные из будущей версии не трогаем, чтобы не испортить.
    if (state && state.version > VERSION) throw new Error("Данные кабинета записаны более новой версией. Обновите страницу.");
    return state?.version === VERSION && state.items ? state : { version: VERSION, items: {} };
  }
  /** Исходные записи и поверх них правки сотрудника. Исходные не меняются никогда. */
  function list(type) {
    cache ??= {};
    if (cache[type]) return cache[type];
    const changed = readState().items[type] ?? {};
    const known = new Set(seed[type].map(({ id }) => id));
    return cache[type] = [...seed[type].map(item => changed[item.id] ?? item), ...Object.values(changed).filter(({ id }) => !known.has(id))];
  }
  function put(type, item) {
    // Перед записью читаем свежее: в соседней вкладке могли поменять другую запись.
    const state = readState();
    const saved = { ...item, id: item.id ?? newId(base) };
    state.items[type] = { ...state.items[type], [saved.id]: saved };
    adapter.write(stateKey(base), JSON.stringify(state));
    forget();
    return saved;
  }

  /** Обновления основателей из общего журнала. Испорченная запись не мешает остальным. */
  const updates = () => listOf(adapter.read(UPDATES_KEY)).map(item => readUpdate(item).update).filter(update => update && mine(update.projectId)).map((update, index) => ({ ...update, updatedAt: base === "demo" ? inDemoDay(update.updatedAt, index) : update.updatedAt, name: update.name.replace(/ \(демо\)$/u, ""), isLive: true }));

  /** Импорт файла: одно обновление или массив. Повтор той же записи пропускаем, негодные перечисляем. */
  function importUpdates(data) {
    const known = new Set(listOf(adapter.read(UPDATES_KEY)).map(({ projectId, updatedAt }) => projectId + " " + updatedAt));
    const result = { added: 0, repeated: 0, problems: [] };
    [data].flat().forEach((item, index) => {
      const { update, problem } = readUpdate(item);
      const place = "Запись " + (index + 1) + ": ";
      if (problem) { result.problems.push(place + problem); return; }
      if (!mine(update.projectId)) { result.problems.push(place + (base === "demo" ? "настоящий проект нельзя добавить в демо." : "это демопроект, в рабочую базу он не попадёт.")); return; }
      const mark = update.projectId + " " + update.updatedAt;
      if (known.has(mark)) { result.repeated += 1; return; }
      const next = appendUpdate(adapter.read(UPDATES_KEY), update);
      if (next === null) { result.problems.push("Журнал в браузере повреждён, запись не добавлена."); return; }
      adapter.write(UPDATES_KEY, next);
      known.add(mark);
      result.added += 1;
    });
    forget();
    return result;
  }

  /** Обращения основателей вместе с ответом Офиса. */
  function requests() {
    const answers = new Map(list("answers").map(answer => [answer.id, answer]));
    return [...seed.requests, ...listOf(adapter.read(REQUESTS_KEY)).filter(item => item && mine(item.projectId) && Object.hasOwn(requestCategories, item.category))]
      .map((request, index) => ({ ...request, createdAt: base === "demo" ? inDemoDay(request.createdAt, index) : request.createdAt }))
      .map(request => ({ assigneeId: null, reply: "", programId: "", expertId: "", status: "new", ...request, ...answers.get(request.id), categoryLabel: requestCategories[request.category].label }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  function addRequest({ projectId, projectName, category, text }) {
    const raw = adapter.read(REQUESTS_KEY);
    if (raw && !Array.isArray(parse(raw))) throw new Error("Список обращений в браузере повреждён.");
    const request = { id: newId(base), projectId, projectName, category, text, createdAt: stampNow(base === "demo", requests().map(({ createdAt }) => createdAt).sort().at(-1)) };
    adapter.write(REQUESTS_KEY, JSON.stringify([...listOf(raw), request]));
    forget();
    return request;
  }

  /** Только то, что можно показать основателю. Заметок, задач и чужих проектов здесь нет. */
  function founderView(projectId) {
    const tracker = list("experts").find(({ id }) => id === list("care").find(item => item.id === projectId)?.trackerId);
    const person = id => { const found = list("experts").find(expert => expert.id === id); return found ? { name: found.name, about: found.about } : null; };
    return { tracker: tracker ? { name: tracker.name, about: tracker.about } : null,
      requests: requests().filter(request => request.projectId === projectId).map(({ id, categoryLabel, text, createdAt, status, reply, programId, expertId }) => ({ id, categoryLabel, text, createdAt, status, reply, programId, expert: person(expertId) })) };
  }

  /** Возвращает демо к исходному виду. Рабочую базу так очистить нельзя. */
  function resetDemo() {
    if (base !== "demo") throw new Error("Сбросить можно только демо.");
    for (const key of [UPDATES_KEY, REQUESTS_KEY]) if (adapter.read(key)) adapter.write(key, JSON.stringify(listOf(adapter.read(key)).filter(({ projectId }) => !isDemoId(projectId))));
    adapter.write(stateKey("demo"), JSON.stringify({ version: VERSION, items: {} }));
    forget();
  }

  return { base, list, put, updates, importUpdates, requests, addRequest, founderView, resetDemo, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } };
}

export const newId = base => (base === "demo" ? "demo-" : "") + (globalThis.crypto.randomUUID?.() ?? [...globalThis.crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, "0")).join(""));

/** Каталог основателя: исходный список и поверх него правки сотрудника. Архив скрыт, закрытый приём помечен. */
export function mergeCatalog(original, changes) {
  const byId = new Map(changes.map(item => [item.id, item]));
  const known = new Set(original.map(({ id }) => id));
  return [...original.map(item => byId.has(item.id) ? { ...item, ...byId.get(item.id) } : item), ...changes.filter(({ id }) => !known.has(id))];
}

const isDate = text => /^\d{4}-\d{2}-\d{2}$/u.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);
/** Проверка программы перед сохранением: список ошибок по-русски. */
export function checkProgram(item, others) {
  const problems = [];
  const same = text => String(text ?? "").toLowerCase().replace(/[^a-zа-яё0-9]+/gu, "");
  const link = text => String(text ?? "").toLowerCase().replace(/^https?:\/\/(www\.)?|\/+$/gu, "");
  if (!item.title?.trim()) problems.push("Нет названия.");
  let url = null;
  try { url = new URL(item.url); } catch { /* ниже */ }
  if (!url || !["http:", "https:"].includes(url.protocol)) problems.push("Нужна ссылка на официальный источник, начиная с https://.");
  for (const [key, label] of [["openFrom", "Начало приёма"], ["deadline", "Конец приёма"]]) if (item[key] && !isDate(item[key])) problems.push(label + ": такой даты нет.");
  if (isDate(item.openFrom ?? "") && isDate(item.deadline ?? "") && item.openFrom > item.deadline) problems.push("Приём заканчивается раньше, чем начинается.");
  const twin = others.find(other => other.id !== item.id && !other.isArchived && (same(other.title) === same(item.title) || (url && link(other.url) === link(item.url) && same(other.title).slice(0, 12) === same(item.title).slice(0, 12))));
  if (twin) problems.push("Похоже на дубль: «" + twin.title + "».");
  return problems;
}
