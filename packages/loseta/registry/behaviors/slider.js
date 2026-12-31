// @ts-check

import { emit, init, isRTL, on, onDocument } from "./core.js";

const CONTROL_SELECTOR = ".slider > [data-slot='control']";
const THUMB_SELECTOR = "[data-slot='thumb'][role='slider']";

/**
 * @typedef {object} ThumbInfo
 * @property {HTMLElement} element
 * @property {number} min
 * @property {number} max
 * @property {number} value
 */

/**
 * @typedef {object} DragState
 * @property {HTMLElement} root
 * @property {HTMLElement} thumb
 * @property {HTMLElement} control
 * @property {number} pointerId
 * @property {string} pointerType
 */

/** @type {DragState | null} */
let drag = null;

/** @param {string | null} raw @param {number} fallback */
function numberAttr(raw, fallback) {
  if (raw === null) return fallback;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : fallback;
}

/** @param {HTMLElement} root */
function stepOf(root) {
  const step = numberAttr(root.getAttribute("data-step"), 1);
  return step > 0 ? step : 1;
}

/** @param {number} value */
function decimals(value) {
  const text = String(value);
  if (text.includes("e-")) {
    const [base, exponent] = text.split("e-");
    return (base?.split(".")[1]?.length ?? 0) + Number(exponent);
  }
  return text.split(".")[1]?.length ?? 0;
}

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @param {number} step
 */
function snap(value, min, max, step) {
  const clamped = Math.min(max, Math.max(min, value));
  const steps = Math.round((clamped - min) / step);
  const precision = Math.max(decimals(min), decimals(step));
  const factor = 10 ** precision;
  const snapped = Math.round((min + steps * step) * factor) / factor;
  return Math.min(max, Math.max(min, snapped));
}

/** @param {HTMLElement} root @returns {HTMLElement[]} */
function thumbsOf(root) {
  /** @type {HTMLElement[]} */
  const thumbs = [];
  for (const element of root.querySelectorAll(THUMB_SELECTOR)) {
    if (
      element instanceof HTMLElement &&
      element.closest(".slider") === root
    ) {
      thumbs.push(element);
    }
  }
  return thumbs;
}

/** @param {HTMLElement} thumb @returns {ThumbInfo} */
function readThumb(thumb) {
  const min = numberAttr(thumb.getAttribute("aria-valuemin"), 0);
  const max = numberAttr(thumb.getAttribute("aria-valuemax"), 100);
  const value = numberAttr(thumb.getAttribute("aria-valuenow"), min);
  return { element: thumb, min, max, value };
}

/** @param {ThumbInfo} thumb @param {number} value */
function ratioOf(thumb, value) {
  if (thumb.max <= thumb.min) return 0;
  return Math.min(1, Math.max(0, (value - thumb.min) / (thumb.max - thumb.min)));
}

/**
 * @param {ThumbInfo[]} thumbs
 * @param {number} index
 * @returns {[number, number]}
 */
function boundsFor(thumbs, index) {
  const thumb = thumbs[index];
  if (!thumb) return [0, 0];
  const previous = thumbs[index - 1];
  const next = thumbs[index + 1];
  const lower = previous
    ? Math.max(thumb.min, Math.min(thumb.max, previous.value))
    : thumb.min;
  const upper = next
    ? Math.min(thumb.max, Math.max(thumb.min, next.value))
    : thumb.max;
  return [Math.min(lower, upper), Math.max(lower, upper)];
}

/** @param {HTMLElement} root */
function render(root) {
  const thumbs = thumbsOf(root);
  if (thumbs.length === 0) return;

  const disabled = root.getAttribute("aria-disabled") === "true";
  const vertical = root.getAttribute("data-orientation") === "vertical";
  const infos = thumbs.map(readThumb);
  let first = 0;
  let last = 0;

  for (let index = 0; index < infos.length; index += 1) {
    const info = infos[index];
    if (!info) continue;
    const ratio = ratioOf(info, info.value);
    const element = info.element;

    element.style.setProperty("--slider-ratio", String(ratio));
    element.setAttribute("aria-valuenow", String(info.value));
    element.setAttribute(
      "aria-orientation",
      vertical ? "vertical" : "horizontal"
    );
    element.tabIndex = disabled ? -1 : 0;
    if (disabled) {
      element.setAttribute("aria-disabled", "true");
    } else if (element.getAttribute("aria-disabled") === "true") {
      element.removeAttribute("aria-disabled");
    }

    if (index === 0) first = ratio;
    if (index === infos.length - 1) last = ratio;
  }

  root.style.setProperty(
    "--slider-start",
    String(infos.length > 1 ? first : 0)
  );
  root.style.setProperty("--slider-end", String(last));
}

/**
 * @param {HTMLElement} root
 * @param {number} index
 * @param {number} target
 * @returns {boolean}
 */
function setValue(root, index, target) {
  const elements = thumbsOf(root);
  if (elements.length === 0) return false;

  const infos = elements.map(readThumb);
  const current = infos[index];
  if (!current) return false;

  const step = stepOf(root);
  const [lower, upper] = boundsFor(infos, index);
  const clamped = Math.min(upper, Math.max(lower, target));
  const snapped = snap(clamped, current.min, current.max, step);
  const value = Math.min(upper, Math.max(lower, snapped));
  if (Math.abs(value - current.value) < 0.000001) return false;

  current.element.setAttribute("aria-valuenow", String(value));
  infos[index] = { ...current, value };
  render(root);
  emit(root, "change", {
    values: infos.map((info) => info.value)
  });
  return true;
}

/**
 * @param {HTMLElement} root
 * @param {ThumbInfo} info
 * @param {number} clientX
 * @param {number} clientY
 */
function valueAtPoint(root, info, clientX, clientY) {
  const control = root.querySelector(":scope > [data-slot='control']");
  if (!(control instanceof HTMLElement)) return info.value;
  const rect = control.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return info.value;

  let ratio;
  if (root.getAttribute("data-orientation") === "vertical") {
    ratio = 1 - (clientY - rect.top) / rect.height;
  } else {
    ratio = (clientX - rect.left) / rect.width;
    if (isRTL(root)) ratio = 1 - ratio;
  }
  ratio = Math.min(1, Math.max(0, ratio));
  return info.min + ratio * (info.max - info.min);
}

/**
 * @param {HTMLElement} root
 * @param {number} clientX
 * @param {number} clientY
 */
function nearestThumbIndex(root, clientX, clientY) {
  const thumbs = thumbsOf(root);
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < thumbs.length; index += 1) {
    const element = thumbs[index];
    if (!element) continue;
    const info = readThumb(element);
    const candidate = valueAtPoint(root, info, clientX, clientY);
    const distance = Math.abs(candidate - info.value);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return bestIndex;
}

/**
 * @param {DragState} state
 * @param {PointerEvent} event
 */
function samePointer(state, event) {
  return (
    event.pointerId === state.pointerId ||
    (event.pointerType === "pen" && state.pointerType === "pen")
  );
}

/** @param {DragState} state */
function capturePointer(state) {
  if (state.control.hasPointerCapture(state.pointerId)) return;
  try {
    state.control.setPointerCapture(state.pointerId);
  } catch {
    // Synthetic pointers and a pointer that ended before this move have no capture.
  }
}

/** @param {DragState} state */
function releasePointer(state) {
  if (!state.control.hasPointerCapture(state.pointerId)) return;
  try {
    state.control.releasePointerCapture(state.pointerId);
  } catch {
    // The browser already released capture for this pointer.
  }
}

/** @param {DragState} state */
function finishDrag(state) {
  releasePointer(state);
  if (drag === state) drag = null;
}

/**
 * @param {DragState} state
 * @param {PointerEvent} event
 */
function updateDrag(state, event) {
  const thumbs = thumbsOf(state.root);
  const index = thumbs.indexOf(state.thumb);
  if (index < 0) return;
  const info = readThumb(state.thumb);
  setValue(
    state.root,
    index,
    valueAtPoint(state.root, info, event.clientX, event.clientY)
  );
}

on("pointerdown", CONTROL_SELECTOR, (event, element) => {
  if (!(event instanceof PointerEvent)) return;
  if (!(element instanceof HTMLElement)) return;
  if (event.pointerType === "mouse" && event.button > 0) return;
  if (event.defaultPrevented) return;

  const root = element.parentElement;
  if (!(root instanceof HTMLElement) || !root.matches(".slider")) return;
  if (root.getAttribute("aria-disabled") === "true") return;
  const thumbs = thumbsOf(root);
  if (thumbs.length === 0) return;

  /** @type {HTMLElement | null} */
  let thumb = null;
  if (event.target instanceof Element) {
    const candidate = event.target.closest(THUMB_SELECTOR);
    if (
      candidate instanceof HTMLElement &&
      candidate.closest(".slider") === root
    ) {
      thumb = candidate;
    }
  }

  const index = thumb
    ? thumbs.indexOf(thumb)
    : nearestThumbIndex(root, event.clientX, event.clientY);
  if (index < 0) return;
  const targetThumb = thumbs[index];
  if (!targetThumb) return;

  if (!thumb) {
    const info = readThumb(targetThumb);
    setValue(
      root,
      index,
      valueAtPoint(root, info, event.clientX, event.clientY)
    );
  }

  drag = {
    root,
    thumb: targetThumb,
    control: element,
    pointerId: event.pointerId,
    pointerType: event.pointerType
  };
  targetThumb.focus({ preventScroll: true });
  event.preventDefault();
  return true;
});

onDocument(
  "pointermove",
  (event) => {
    if (!drag) return;
    if (!(event instanceof PointerEvent)) return;
    if (!samePointer(drag, event)) return;
    drag.pointerId = event.pointerId;

    capturePointer(drag);
    updateDrag(drag, event);
    event.preventDefault();
    return true;
  },
  20
);

onDocument(
  "pointerup",
  (event) => {
    if (!drag) return;
    if (!(event instanceof PointerEvent)) return;
    if (event.pointerType === "mouse" && event.button > 0) return;
    if (!samePointer(drag, event)) return;
    drag.pointerId = event.pointerId;

    updateDrag(drag, event);
    finishDrag(drag);
    return true;
  },
  20
);

onDocument(
  "pointercancel",
  (event) => {
    if (!drag) return;
    if (!(event instanceof PointerEvent)) return;
    if (!samePointer(drag, event)) return;

    finishDrag(drag);
    return true;
  },
  20
);

onDocument(
  "lostpointercapture",
  (event) => {
    if (!drag) return;
    if (!(event instanceof PointerEvent)) return;
    if (event.target !== drag.control) return;
    if (!samePointer(drag, event)) return;

    drag = null;
    return true;
  },
  20
);

on("keydown", ".slider [data-slot='thumb'][role='slider']", (event, element) => {
  if (!(event instanceof KeyboardEvent)) return;
  if (!(element instanceof HTMLElement)) return;
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }

  const root = element.closest(".slider");
  if (!(root instanceof HTMLElement)) return;
  if (root.getAttribute("aria-disabled") === "true") return;

  const thumbs = thumbsOf(root);
  const index = thumbs.indexOf(element);
  if (index < 0) return;
  const infos = thumbs.map(readThumb);
  const info = infos[index];
  if (!info) return;

  const step = stepOf(root);
  const unit = event.shiftKey ? step * 10 : step;
  const vertical = root.getAttribute("data-orientation") === "vertical";
  const rtl = isRTL(root);
  const [lower, upper] = boundsFor(infos, index);
  let target = info.value;

  if (event.key === "Home") {
    target = lower;
  } else if (event.key === "End") {
    target = upper;
  } else if (event.key === "PageUp") {
    target = info.value + step * 10;
  } else if (event.key === "PageDown") {
    target = info.value - step * 10;
  } else if (event.key === "ArrowUp") {
    target = info.value + unit;
  } else if (event.key === "ArrowDown") {
    target = info.value - unit;
  } else if (event.key === "ArrowRight") {
    if (vertical) return;
    target = info.value + (rtl ? -unit : unit);
  } else if (event.key === "ArrowLeft") {
    if (vertical) return;
    target = info.value + (rtl ? unit : -unit);
  } else {
    return;
  }

  event.preventDefault();
  setValue(root, index, target);
  return true;
});

/**
 * Syncs every slider under a root with its ARIA values and CSS positions.
 * The entry module calls this for the initial document; consumers can call it
 * for a late-mounted subtree.
 * @param {Document | Element} [root]
 */
export function mount(root) {
  if (typeof document === "undefined") return;
  const scope = root ?? document;

  /** @type {HTMLElement[]} */
  const targets = [];
  if (scope instanceof HTMLElement && scope.matches(".slider")) {
    targets.push(scope);
  }
  for (const element of scope.querySelectorAll(".slider")) {
    if (element instanceof HTMLElement) targets.push(element);
  }
  for (const element of targets) {
    render(element);
  }
}

init();

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mount(document), {
      once: true
    });
  } else {
    mount(document);
  }
}
