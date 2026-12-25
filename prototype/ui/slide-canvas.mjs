// Холст: выбрать часть слайда, подвинуть и растянуть мышкой, пальцем или стрелками. О содержимом слайда он не знает.
import { unitBox, unitOf } from "../core/arrange.mjs?v=20261225n";

const WIDTH = 960;
const HEIGHT = 540;
const SNAP = 6;
const MIN = [24, 16];
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

/**
 * getScene(): узлы открытого слайда. onSelect(часть), onMove(часть, место), onDone(): правка закончена,
 * onEdit(часть, id текста, точка), onRemove(часть). isCompact(): на телефоне пишем не на слайде, а в списке под ним.
 */
export function mountCanvas(container, { getScene, isCompact, nameOf, onSelect, onMove, onDone, onEdit, onRemove }) {
  let selected = null;
  let drag = null;
  let frame = null;

  const slide = () => container.querySelector(".slide");
  const boxOf = unit => unitBox(getScene(), unit);
  const put = (node, [x, y, w, h]) => Object.assign(node.style, { left: x / 9.6 + "%", top: y / 5.4 + "%", width: w / 9.6 + "%", height: h / 5.4 + "%" });

  function draw() {
    const hadFocus = frame && document.activeElement === frame;
    frame?.remove();
    frame = null;
    const box = selected && slide() && boxOf(selected);
    if (!box) {
      if (selected) { selected = null; onSelect(null); }
      return;
    }
    frame = document.createElement("div");
    frame.className = "slide-frame" + (isCompact() ? " is-touch" : "");
    frame.tabIndex = 0;
    frame.setAttribute("role", "group");
    frame.setAttribute("aria-label", nameOf(selected) + ". Стрелки двигают, Shift со стрелкой быстрее, Enter открывает текст, Delete убирает.");
    for (const side of ["n", "e", "s", "w"]) frame.append(Object.assign(document.createElement("i"), { className: "frame-edge edge-" + side }));
    for (const dir of HANDLES) {
      const handle = Object.assign(document.createElement("i"), { className: "frame-handle handle-" + dir });
      handle.dataset.dir = dir;
      frame.append(handle);
    }
    put(frame, box);
    slide().append(frame);
    if (hadFocus) frame.focus({ preventScroll: true });
  }

  function select(unit, { focus = false } = {}) {
    if (unit !== selected) {
      selected = unit;
      onSelect(unit);
    }
    draw();
    if (focus) frame?.focus({ preventScroll: true });
  }

  /* Прилипание к краям и центру слайда и к соседям */

  function lines(unit) {
    const units = new Set(getScene().map(unitOf));
    units.delete(unit);
    const boxes = [...units].map(boxOf);
    return [
      [WIDTH / 2, ...boxes.flatMap(([x, , w]) => [x, x + w / 2, x + w])],
      [HEIGHT / 2, ...boxes.flatMap(([, y, , h]) => [y, y + h / 2, y + h])]
    ];
  }
  // Ближайшая линия для одной из точек: [сдвиг, линия] или null.
  function nearest(points, targets) {
    let best = null;
    for (const point of points) for (const line of targets) {
      const shift = line - point;
      if (Math.abs(shift) <= SNAP && (!best || Math.abs(shift) < Math.abs(best[0]))) best = [shift, line];
    }
    return best;
  }
  function guide(axis, line) {
    const node = Object.assign(document.createElement("i"), { className: "slide-guide guide-" + axis });
    node.style[axis === "x" ? "left" : "top"] = axis === "x" ? line / 9.6 + "%" : line / 5.4 + "%";
    slide().append(node);
  }
  const clearGuides = () => container.querySelectorAll(".slide-guide").forEach(node => node.remove());

  function moved(dx, dy, free) {
    let [x, y, w, h] = drag.box;
    const { dir } = drag;
    clearGuides();
    const [targetsX, targetsY] = free ? [[], []] : drag.lines;
    if (!dir) {
      x += dx;
      y += dy;
      const [snapX, snapY] = [nearest([x, x + w / 2, x + w], targetsX), nearest([y, y + h / 2, y + h], targetsY)];
      if (snapX) { x += snapX[0]; guide("x", snapX[1]); }
      if (snapY) { y += snapY[0]; guide("y", snapY[1]); }
      return [clamp(x, 0, WIDTH - w), clamp(y, 0, HEIGHT - h), w, h];
    }
    let [left, top, right, bottom] = [x, y, x + w, y + h];
    const pull = (value, targets, axis) => {
      const snap = nearest([value], targets);
      if (snap) guide(axis, snap[1]);
      return value + (snap?.[0] ?? 0);
    };
    if (dir.includes("w")) left = clamp(pull(left + dx, targetsX, "x"), 0, right - MIN[0]);
    if (dir.includes("e")) right = clamp(pull(right + dx, targetsX, "x"), left + MIN[0], WIDTH);
    if (dir.includes("n")) top = clamp(pull(top + dy, targetsY, "y"), 0, bottom - MIN[1]);
    if (dir.includes("s")) bottom = clamp(pull(bottom + dy, targetsY, "y"), top + MIN[1], HEIGHT);
    return [left, top, right - left, bottom - top];
  }

  /* Мышь и палец */

  const typingIn = target => document.activeElement?.closest?.(".slide-words")?.contains(target);

  container.addEventListener("pointerdown", event => {
    if (event.button || drag || typingIn(event.target)) return;
    const handle = event.target.closest(".frame-handle");
    const isFrame = Boolean(event.target.closest(".slide-frame"));
    const part = event.target.closest("[data-unit]");
    const unit = isFrame ? selected : part?.dataset.unit;
    if (!unit || unit === "blank") { select(null); return; }
    // Пальцем двигается только выбранное, иначе страницу не пролистать.
    if (event.pointerType === "touch" && unit !== selected) return;
    drag = { unit, dir: handle?.dataset.dir ?? "", id: part?.dataset.id, x: event.clientX, y: event.clientY, scale: WIDTH / slide().getBoundingClientRect().width, box: boxOf(unit), lines: lines(unit), isMoved: false, isFrame };
    container.setPointerCapture(event.pointerId);
  });
  // Пока часть не выбрана для правки, нажатие не ставит курсор и не выделяет текст.
  container.addEventListener("mousedown", event => { if (drag) event.preventDefault(); });
  container.addEventListener("pointermove", event => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.isMoved) {
      if (Math.hypot(dx, dy) < 4) return;
      drag.isMoved = true;
      if (container.contains(document.activeElement)) document.activeElement.blur();
      select(drag.unit);
      container.classList.add("is-dragging");
    }
    onMove(drag.unit, moved(dx * drag.scale, dy * drag.scale, event.altKey));
    if (frame) put(frame, boxOf(drag.unit));
  });
  const finish = event => {
    if (!drag) return;
    const { unit, id, isMoved, isFrame, dir } = drag;
    drag = null;
    clearGuides();
    container.classList.remove("is-dragging");
    if (isMoved) {
      onDone();
      frame?.focus({ preventScroll: true });
    } else if (event.type === "pointerup") {
      const wasSelected = unit === selected;
      select(unit, { focus: true });
      if (!dir && (!isCompact() || (wasSelected && isFrame))) onEdit(unit, id, [event.clientX, event.clientY]);
    }
  };
  container.addEventListener("pointerup", finish);
  container.addEventListener("pointercancel", finish);
  container.addEventListener("click", event => {
    const unit = event.target.closest("[data-unit]")?.dataset.unit;
    if (isCompact() && unit && unit !== "blank" && unit !== selected) select(unit);
  });

  /* Клавиатура */

  const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  container.addEventListener("keydown", event => {
    if (!frame || event.target !== frame) return;
    if (steps[event.key]) {
      event.preventDefault();
      const by = event.shiftKey ? 10 : 1;
      const [x, y, w, h] = boxOf(selected);
      onMove(selected, [clamp(x + steps[event.key][0] * by, 0, WIDTH - w), clamp(y + steps[event.key][1] * by, 0, HEIGHT - h), w, h]);
      onDone("keys:" + selected);
      frame?.focus({ preventScroll: true });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove(selected);
    } else if (event.key === "Enter") {
      event.preventDefault();
      onEdit(selected);
    } else if (event.key === "Escape") select(null);
  });

  return { draw, select, get selected() { return selected; }, get isDragging() { return Boolean(drag?.isMoved); } };
}
