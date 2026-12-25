// Панель показа: одинаковая в кабинете основателя и в кабинете МФТИ. Данные не меняет, только ведёт по экранам.
import { TOUR_KEY, FOUNDER_DEMO_KEY, scenarios, readTour, pageOf } from "../core/demo-tour.mjs?v=20261226a";
import { createStore, isDemoId, stateKey, REQUESTS_KEY } from "../core/office-store.mjs?v=20261226a";
import { UPDATES_KEY } from "../core/profile.mjs?v=20261226a";

export const currentTour = () => { try { return readTour(sessionStorage.getItem(TOUR_KEY)); } catch { return null; } };
export const setTour = (scenario, index) => { try { sessionStorage.setItem(TOUR_KEY, JSON.stringify({ scenario, index })); } catch { /* без хранилища показ не продолжится на другой странице */ } };
export const endTour = () => { try { sessionStorage.removeItem(TOUR_KEY); } catch { /* нечего чистить */ } };

/** Всё демо в исходный вид. Рабочая база и проекты автора не затрагиваются. */
export function resetWholeDemo() {
  createStore("demo").resetDemo();
  try { sessionStorage.removeItem(FOUNDER_DEMO_KEY); sessionStorage.removeItem(TOUR_KEY); } catch { /* нечего чистить */ }
}
/** Менял ли кто-нибудь демо в этом браузере. */
export function isDemoTouched() {
  const list = key => { try { const data = JSON.parse(localStorage.getItem(key)); return Array.isArray(data) ? data : []; } catch { return []; } };
  let own = {};
  try { own = JSON.parse(localStorage.getItem(stateKey("demo")))?.items ?? {}; } catch { /* исходный вид */ }
  let kept = null;
  try { kept = sessionStorage.getItem(FOUNDER_DEMO_KEY); } catch { /* исходный вид */ }
  return Boolean(kept) || [UPDATES_KEY, REQUESTS_KEY].some(key => list(key).some(({ projectId } = {}) => isDemoId(projectId))) || Object.values(own).some(group => Object.keys(group ?? {}).length);
}

/** side: чья страница. places[шаг](): открыть место. acts[шаг](): открыть форму с примером. isDone[шаг](): шаг выполнен. */
export function mountTour(side, { places, acts = {}, isDone = {}, onEnd = () => {} }) {
  const bar = document.createElement("section");
  bar.className = "tour";
  bar.setAttribute("aria-label", "Показ по шагам");
  const make = (tag, className, text) => { const node = document.createElement(tag); node.className = className; node.textContent = text; return node; };
  const press = (text, className, id, onClick) => { const node = make("button", className, text); node.type = "button"; node.id = id; node.addEventListener("click", onClick); return node; };
  let shown = "";

  function move(by) {
    const { scenario, index } = currentTour();
    const next = scenarios[scenario].steps[index + by];
    if (!next) { location.href = "../demo/index.html?done=" + scenario; return; }
    setTour(scenario, index + by);
    if (next.side !== side) { location.href = "../" + pageOf[next.side]; return; }
    enter();
  }
  function enter() {
    const tour = currentTour();
    if (!tour || tour.step.side !== side) return;
    places[tour.step.id]();
    shown = "";
    draw();
  }
  function draw() {
    const tour = currentTour();
    if (!tour || tour.step.side !== side) { bar.remove(); document.body.classList.remove("has-tour"); return; }
    const { step, index, total } = tour;
    const ready = !step.act || isDone[step.id]();
    const mark = tour.scenario + index + ready;
    if (mark === shown && bar.isConnected) return;
    shown = mark;
    const text = make("p", "tour-text", ready && step.act ? "Готово. " + step.text : step.text);
    text.setAttribute("role", "status");
    const isLast = index === total - 1;
    const next = press(isLast ? "Завершить показ" : "Дальше", ready ? "primary" : "text-btn", "tour-next", () => move(1));
    const actions = make("div", "tour-actions", "");
    if (index) actions.append(press("Назад", "text-btn", "tour-back", () => move(-1)));
    if (!ready) { next.textContent = "Пропустить"; actions.append(next, press(step.act, "primary", "tour-act", () => { places[step.id](); acts[step.id](); setTimeout(draw, 60); })); } else actions.append(next);
    actions.append(press("Закрыть", "text-btn", "tour-end", () => { endTour(); draw(); onEnd(); }));
    const head = make("div", "tour-head", "");
    head.append(make("p", "tour-count", "Демо, шаг " + (index + 1) + " из " + total), make("h2", "", step.title));
    bar.replaceChildren(head, text, actions);
    if (!bar.isConnected) document.body.append(bar);
    document.body.classList.add("has-tour");
  }
  // Шаг выполнен, когда человек сам подтвердил настоящую форму.
  for (const name of ["click", "submit", "close", "change"]) document.addEventListener(name, () => setTimeout(draw, 60), true);
  return { enter, draw };
}
