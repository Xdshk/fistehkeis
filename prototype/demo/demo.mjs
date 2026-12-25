// Вход в показ: выбор сценария и возврат демо к началу.
import { scenarios, pageOf } from "../core/demo-tour.mjs?v=20261226b";
import { setTour, endTour, resetWholeDemo, isDemoTouched } from "../ui/tour.mjs?v=20261226b";

const $ = id => document.getElementById(id);
const done = scenarios[new URLSearchParams(location.search).get("done")];
if (done) { endTour(); $("demo-title").textContent = "Показ завершён"; $("demo-lead").textContent = "Вы прошли сценарий «" + done.title + "». Можно открыть другой или вернуть демо к началу."; history.replaceState(null, "", location.pathname); }

$("scenarios").replaceChildren(...Object.entries(scenarios).map(([key, { title, about, steps }]) => {
  const item = document.createElement("li");
  const button = Object.assign(document.createElement("button"), { type: "button", id: "scenario-" + key });
  const name = Object.assign(document.createElement("b"), { textContent: title });
  const text = Object.assign(document.createElement("span"), { textContent: about + ". Шагов: " + steps.length + "." });
  button.append(name, text);
  button.addEventListener("click", () => { setTour(key, 0); location.href = "../" + pageOf[steps[0].side]; });
  item.append(button);
  return item;
}));

function showState() {
  const isTouched = isDemoTouched();
  $("reset-state").textContent = isTouched ? "Демо уже меняли в этом браузере. Перед показом лучше вернуть его к началу." : "Демо в исходном виде.";
  $("reset-all").disabled = !isTouched;
}
$("reset-all").addEventListener("click", () => $("reset-dialog").showModal());
$("reset-no").addEventListener("click", () => $("reset-dialog").close());
$("reset-yes").addEventListener("click", () => { resetWholeDemo(); $("reset-dialog").close(); showState(); $("demo-title").focus({ preventScroll: true }); });
addEventListener("pageshow", showState);
showState();
