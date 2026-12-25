// Опциональный клиент к пользовательскому ИИ-прокси.
// В этом файле нет API-ключей: без подключённого прокси сервис работает полностью локально в браузере.

export const DEFAULT_AI_PROXY = "";
const STORAGE_KEY = "odna-zayavka:ai-proxy";
const FIELD_KEYS = ["name", "about", "problem", "solution", "audience", "product", "technology", "market", "competitors", "advantages", "business", "channels", "finance", "stage", "results", "team", "roadmap", "ask"];

export function isValidProxyUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ||
      (url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost"));
  } catch {
    return false;
  }
}

export function getProxyUrl() {
  try {
    const fromQuery = new URLSearchParams(window.location.search).get("ai");
    if (isValidProxyUrl(fromQuery)) {
      localStorage.setItem(STORAGE_KEY, fromQuery.trim());
      return fromQuery.trim();
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isValidProxyUrl(stored)) return stored.trim();
  } catch {
    // Приватный режим или отсутствие window в Node-тестах.
  }
  return DEFAULT_AI_PROXY;
}

export function setProxyUrl(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    return "";
  }
  if (!isValidProxyUrl(trimmed)) {
    throw new Error("Укажите адрес прокси, начинающийся с https:// (или http://127.0.0.1 для локального теста).");
  }
  try { localStorage.setItem(STORAGE_KEY, trimmed); } catch {}
  return trimmed;
}

// Санитизация ответа ИИ: обрезаем пустые поля и привязываем номера слайдов только к реально загруженным страницам.
export function normalizeAiResult(payload, documents) {
  const rawFields = payload?.fields && typeof payload.fields === "object" ? payload.fields : {};
  const fields = {};
  for (const key of FIELD_KEYS) {
    const entry = rawFields[key];
    const value = typeof entry === "string" ? entry.trim() : typeof entry?.value === "string" ? entry.value.trim() : "";
    if (!value) continue;
    const docIdx = Number.isInteger(entry?.documentIndex) && entry.documentIndex >= 0 && entry.documentIndex < documents.length
      ? entry.documentIndex
      : documents.length - 1;
    const maxPage = Math.max(1, documents[docIdx]?.pages?.length ?? 1);
    const page = Number.isInteger(entry?.page) && entry.page >= 1 && entry.page <= maxPage ? entry.page : 1;
    fields[key] = {
      value,
      source: {
        documentIndex: docIdx,
        name: documents[docIdx].name,
        date: documents[docIdx].date ?? null,
        page,
        line: null
      }
    };
  }
  const toList = (items, limit) => (Array.isArray(items) ? items : [])
    .map(item => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, limit);

  return {
    fields,
    questions: toList(payload?.questions, 3),
    tips: toList(payload?.tips, 2)
  };
}

export async function analyzeViaProxy(proxyUrl, documents) {
  if (!isValidProxyUrl(proxyUrl)) {
    throw new Error("Некорректный адрес ИИ-прокси.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(proxyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        documents: documents.map(({ name, date, pages }) => ({ name, date, pages }))
      })
    });
    if (!response.ok) {
      throw new Error("Прокси вернул ошибку HTTP " + response.status + ". Проверьте настройки сервера и CORS.");
    }
    const payload = await response.json();
    return normalizeAiResult(payload, documents);
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Прокси не ответил за 30 секунд. Продолжайте локально — все функции работают без ИИ.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
