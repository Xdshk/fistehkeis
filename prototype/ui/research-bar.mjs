// Узкая полоса проверки: появляется, только если запись начата на странице исследования и участник согласился.
import { RESEARCH_KEY, readResearch, passStage, gotResult, askedHelp } from "../core/research.mjs?v=20261226b";

export const loadResearch = () => { try { return readResearch(localStorage.getItem(RESEARCH_KEY)); } catch { return readResearch(null); } };
export const saveResearch = data => { try { localStorage.setItem(RESEARCH_KEY, JSON.stringify(data)); return true; } catch { return false; } };
export const clock = ms => { const all = Math.max(0, Math.floor(ms / 1000)); return Math.floor(all / 60) + ":" + String(all % 60).padStart(2, "0"); };

/** measure(): { fixes, mismatches, missed, isDemo } на момент завершения: только счётчики. */
export function mountResearch({ measure, stage }) {
  const change = patch => { const data = loadResearch(); if (!data.active || data.active.way !== "ours") return; saveResearch({ ...data, active: patch(data.active) }); };
  const active = loadResearch().active;
  if (active?.way === "ours") {
    const bar = document.createElement("div");
    bar.className = "demo-bar research-bar";
    bar.innerHTML = '<p><b>Идёт проверка</b> Участник <span id="research-who"></span>, <span id="research-time"></span>. Содержимое документов не записываем.</p><button type="button" class="btn-compact" id="research-help">Нужна помощь</button><button type="button" class="btn-compact" id="research-end">Закончить</button><span class="small" id="research-note" role="status"></span>';
    document.querySelector(".top").after(bar);
    const part = id => bar.querySelector("#" + id);
    part("research-who").textContent = active.participant;
    const tick = () => { const now = loadResearch().active; if (!now) { bar.remove(); clearInterval(timer); return; } part("research-time").textContent = clock(Date.now() - now.startedAt); };
    const timer = setInterval(tick, 1000);
    tick();
    part("research-help").addEventListener("click", () => { change(session => askedHelp(session, stage())); part("research-note").textContent = "Место отмечено."; });
    part("research-end").addEventListener("click", () => { const counts = measure(); change(session => ({ ...session, counts: { ...counts, at: Date.now() } })); location.href = "../research/index.html"; });
  }
  return { pass: name => change(session => passStage(session, name)), result: () => change(session => gotResult(session)) };
}
