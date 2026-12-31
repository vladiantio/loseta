// @ts-check

import { emit, init, on, onDocument } from "./core.js";

const SHELL_SELECTOR = ".sidebar-shell";
const TRIGGER_SELECTOR = "[data-slot='sidebar-trigger']";
const RAIL_SELECTOR = "[data-slot='sidebar-rail']";
const CONTROL_SELECTOR = `${TRIGGER_SELECTOR}, ${RAIL_SELECTOR}`;
const STORAGE_PREFIX = "loseta:sidebar:";

/**
 * @param {Element} element
 * @returns {HTMLElement | null}
 */
function shellOf(element) {
  const shell = element.closest(SHELL_SELECTOR);
  return shell instanceof HTMLElement ? shell : null;
}

/**
 * @param {HTMLElement} shell
 * @returns {HTMLElement | null}
 */
function panelOf(shell) {
  const panel = shell.querySelector(":scope > .sidebar");
  return panel instanceof HTMLElement ? panel : null;
}

/**
 * @param {HTMLElement} shell
 * @returns {string}
 */
function collapsibleOf(shell) {
  return shell.getAttribute("data-collapsible") || "offcanvas";
}

/**
 * @param {HTMLElement} shell
 * @returns {"expanded" | "collapsed"}
 */
function stateOf(shell) {
  return shell.getAttribute("data-state") === "collapsed"
    ? "collapsed"
    : "expanded";
}

/**
 * @param {HTMLElement} shell
 * @returns {HTMLElement[]}
 */
function triggersOf(shell) {
  return [...shell.querySelectorAll(TRIGGER_SELECTOR)].filter(
    (trigger) => trigger instanceof HTMLElement
  );
}

/**
 * @param {HTMLElement} shell
 * @returns {string | null}
 */
function storageKeyOf(shell) {
  const key = shell.getAttribute("data-storage-key") || shell.id;
  return key ? `${STORAGE_PREFIX}${key}` : null;
}

/**
 * @param {HTMLElement} shell
 * @returns {"expanded" | "collapsed" | null}
 */
function readStoredState(shell) {
  const key = storageKeyOf(shell);
  if (!key) return null;

  try {
    const value = localStorage.getItem(key);
    return value === "expanded" || value === "collapsed" ? value : null;
  } catch {
    return null;
  }
}

/**
 * @param {HTMLElement} shell
 * @param {"expanded" | "collapsed"} state
 */
function writeStoredState(shell, state) {
  const key = storageKeyOf(shell);
  if (!key) return;

  try {
    localStorage.setItem(key, state);
  } catch {
    // Storage can be unavailable or full; the sidebar still works in memory.
  }
}

/**
 * @param {Element | null} target
 */
function isEditable(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;

  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='textbox']"
    )
  );
}

/**
 * @param {HTMLElement} shell
 * @param {boolean} open
 */
function syncControls(shell, open) {
  const panel = panelOf(shell);

  for (const trigger of triggersOf(shell)) {
    trigger.setAttribute("aria-expanded", String(open));
    if (panel?.id) trigger.setAttribute("aria-controls", panel.id);
  }
}

/**
 * @param {HTMLElement} shell
 * @param {"expanded" | "collapsed"} state
 * @param {{ persist?: boolean, notify?: boolean, moveFocus?: boolean }} [options]
 */
function setState(
  shell,
  state,
  { persist = true, notify = true, moveFocus = true } = {}
) {
  const open = state === "expanded";
  const panel = panelOf(shell);
  const hadFocus = Boolean(panel?.contains(document.activeElement));
  const offcanvas = collapsibleOf(shell) === "offcanvas";

  shell.setAttribute("data-state", state);
  syncControls(shell, open);

  if (offcanvas && !open && moveFocus && hadFocus && panel) {
    const trigger =
      triggersOf(shell).find((candidate) => !panel.contains(candidate)) ??
      triggersOf(shell)[0];

    if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
  }

  if (panel) {
    if (offcanvas) panel.toggleAttribute("inert", !open);
    else panel.removeAttribute("inert");
  }

  if (persist) writeStoredState(shell, state);

  if (notify) emit(shell, "toggle", { open, state });
}

/**
 * @param {HTMLElement} shell
 */
function toggle(shell) {
  if (collapsibleOf(shell) === "none") return;

  setState(shell, stateOf(shell) === "expanded" ? "collapsed" : "expanded");
}

/**
 * Mounts the sidebar behavior on every current shell under `root`.
 * @param {Document | Element} [root]
 */
export function mount(root = document) {
  if (typeof document === "undefined") return;

  const shells = [
    ...(root instanceof Element && root.matches(SHELL_SELECTOR) ? [root] : []),
    ...root.querySelectorAll(SHELL_SELECTOR)
  ];

  for (const shell of shells) {
    if (!(shell instanceof HTMLElement)) continue;

    for (const rail of shell.querySelectorAll(RAIL_SELECTOR)) {
      if (rail instanceof HTMLElement) rail.setAttribute("tabindex", "-1");
    }

    if (collapsibleOf(shell) === "none") {
      shell.setAttribute("data-state", "expanded");
      syncControls(shell, true);
      panelOf(shell)?.removeAttribute("inert");
      continue;
    }

    const state = readStoredState(shell) ?? stateOf(shell);
    setState(shell, state, { persist: false, notify: false, moveFocus: false });
  }
}

on("click", CONTROL_SELECTOR, (event, target) => {
  const shell = shellOf(target);
  if (!shell) return;

  toggle(shell);
  event.preventDefault();
  return true;
});

onDocument("keydown", (event) => {
  if (!(event instanceof KeyboardEvent) || event.repeat) return;
  if (event.key.toLowerCase() !== "b") return;
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
  if (isEditable(event.target instanceof Element ? event.target : null)) return;
  if (document.querySelector("dialog[open]")) return;

  const shells = [...document.querySelectorAll(SHELL_SELECTOR)].filter(
    (shell) =>
      shell instanceof HTMLElement && collapsibleOf(shell) !== "none"
  );

  const focused = shells.find((shell) =>
    shell.contains(document.activeElement)
  );
  const target =
    focused instanceof HTMLElement
      ? focused
      : shells.length === 1 && shells[0] instanceof HTMLElement
        ? shells[0]
        : null;

  if (!target) return;

  toggle(target);
  event.preventDefault();
  return true;
});

init();

if (typeof document !== "undefined") mount(document);
