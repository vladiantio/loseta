# Behavior

loseta CSS never depends on JavaScript. Components that need interaction ship optional plain-ESM behavior modules with JSDoc types, no dependencies and no build step. Behavior is style-independent and copy-owned like the CSS.

## What installs and how to load it

`loseta add` copies the component CSS and any declared behavior files under `behaviorDir` (default `behaviors`; configurable in `loseta.json`). `loseta info --json` lists installed files in `behaviors` and entry modules in `behaviorEntries`.

```js
// Generated behaviors/index.js: imports every installed entry module.
import "./dialog.js";
import "./toast.js";
```

Load the generated index once per page:

```html
<script type="module" src="/behaviors/index.js"></script>
```

If `behaviorDir` is customized, update the script path.

- `--no-behavior` keeps the CSS-only install and does not update `behaviors/index.js`.
- `loseta add <item> --behavior` backfills missing behavior modules for already-installed items.
- Entry modules call `init()` and self-initialize on import. Support modules (`core.js`, `listbox.js`) export helpers and never auto-initialize.
- On import, modules mostly use the delegated dispatcher and delegated document listeners; dynamically inserted markup works without a second init call for most components.
- For a scoped root or late mount, import `init` from `core.js`: `init(root)`. Entry modules still need to be imported once.

```js
import { init } from "./behaviors/core.js";
import "./behaviors/dialog.js";

init(document.querySelector("#app"));
```

- `message-scroller.js`, `sidebar.js`, `resizable.js` and `slider.js` also export `mount(root)` for late-mounted subtrees: scoped observers, panel/thumb sync and sidebar state setup.
- Behavior target paths are public API: keep the generated index and entry/support split instead of merging modules.

## Behavior-bearing components

| Component | Modules | Notes |
| --- | --- | --- |
| `dialog` | `dialog.js` | `data-open-dialog`, `data-close-dialog`, backdrop/Escape, focus return. |
| `alert-dialog` | `dialog.js` | Opens/closes through the dialog hooks; backdrop clicks ignored. |
| `sheet` | `dialog.js` | Same dialog hooks; trigger ARIA synced for `.sheet`. |
| `drawer` | `dialog.js`, `drawer.js` | Dialog hooks plus swipe handle. |
| `popover` | `core.js`, `popover.js` | Open/close, outside dismissal, focus return. |
| `dropdown-menu`, `context-menu`, `menubar` | `core.js`, `menu.js` | Shared menu behavior; context menu uses pointer coordinates. |
| `navigation-menu` | `core.js`, `menu.js` | Open/close, ArrowDown, Escape, Tab. |
| `tabs` | `core.js`, `tabs.js` | Automatic activation and roving tabindex. |
| `select` | `core.js`, `listbox.js`, `select.js` | Open/select/sync hidden input; single-select. |
| `combobox` | `core.js`, `listbox.js`, `combobox.js` | Filter, highlight, select, clear; single/multiple. |
| `command` | `core.js`, `listbox.js`, `command.js` | Fuzzy filter/rank, group navigation, activate. |
| `toast` | `core.js`, `toast.js` | Manager API, templates, stacking, timers, swipe. |
| `code-block` | `core.js`, `code-block.js` | `[data-slot="copy"]` copy and `[data-slot="wrap"]` toggle. |
| `calendar` | `core.js`, `calendar.js` | Month grid rendering, single/range/multiple selection. |
| `carousel` | `core.js`, `carousel.js` | Previous/next, indicators, keyboard, vertical/RTL. |
| `resizable` | `core.js`, `resizable.js` | Drag, keyboard, limits, nested corners. |
| `slider` | `core.js`, `slider.js` | Single/multiple ordered thumbs, pointer and keyboard. |
| `questionnaire` | `core.js`, `questionnaire.js` | Step navigation, progress, focus. |
| `message-scroller` | `core.js`, `message-scroller.js` | Follow/anchoring, jump button, scoped observer. |
| `tooltip`, `hover-card` | `core.js`, `hover-overlay.js` | Hover/focus, Escape, `aria-hidden` sync. |
| `sidebar` | `core.js`, `sidebar.js` | Toggle, ARIA mirror, persistence, Ctrl/Cmd+B. |

`input-otp`, `native-slider` and `scroll-area` are CSS-only by design: they use native inputs or native overflow and keyboard behavior. Do not add behavior modules for them in a consumer project.

## Events

Behavior events bubble from the component root and are non-cancelable `CustomEvent`s.

- `change` - selection or position changed:
  - `select`: `detail.value`.
  - `combobox`: `detail.value` for single, `detail.values` for multiple; clearing reports `{ value: "", values: [] }`.
  - `calendar`: `detail.value`, `detail.values`, `detail.range` (`{ start, end } | null`).
  - `slider`: `detail.values` (one number per thumb).
  - `carousel`: `detail.index`.
  - `resizable`: `detail.sizes` (all direct panel sizes; corner drags emit for every affected group).
  - `questionnaire`: `detail.step`, `detail.total`.
  - `message-scroller`: `detail.following` (boolean).
  - `tabs`: `detail.value` (the tab id).
  - Checkable menu items: `detail.checked` (event originates on the item and bubbles).
- `toggle` - dialogs, popovers, menus, sidebars, tooltips, hover cards and toasts; `detail.open` is a boolean; sidebar also includes `detail.state`.
- `dismiss` - toast items and drawer swipes; `detail.reason` is `"timeout"`, `"close"` or `"swipe"`.

## State contract

Markup is the source of truth at rest. Behavior only toggles ARIA, focus, `tabindex`, `hidden`, `inert`, and the documented transient states:

- `aria-expanded`, `aria-hidden`, `aria-selected`, `aria-checked`, `aria-current`, `aria-valuenow` and `aria-activedescendant` are synced to the current DOM state.
- `data-highlighted` marks the active menu/listbox option; transient `data-copied` marks copy feedback; `data-limited` marks toasts beyond the stack cap.
- `data-state="expanded|collapsed"` on `.sidebar-shell` is the only documented `data-state` mirror. Do not add new `data-state` hooks.
- Calendar `data-selection`, `data-min`, `data-max`, `data-unavailable`, `data-month`, `data-date`, toast `data-duration`, `data-type`, `data-toast-limit` and sidebar `data-storage-key` are configuration/data, not visual states.
- Toast and message-scroller are the only modules that use a scoped `MutationObserver` (inserted toasts and inserted messages). Toast is the only module that creates DOM: it clones the authored templates and fills text or Nodes without `innerHTML`.

## Toast manager API

Wrap toasts in `<ol class="toaster" role="list" aria-label="Notifications">` with a `template[data-slot="toast-template"]` and one `template[data-toast-icon="<type>"]` per status type inside it. Load the behavior before calling the methods.

The `.toaster` element gains:

- `addToast(options?) => id` - `options`: `id` (reuse/upsert), `type` (`success`, `info`, `warning`, `error`, `loading`, `default`), `title` and `description` (string or Node), `timeout`, `priority` (`low` or `high`), and `actionProps` (`children`, `onClick`, `className`, `ariaLabel`, `disabled`). Missing `title`/`description` stay hidden; `action` appears only when provided. Without an id, a `loseta-toast-*` id is generated.
- `updateToast(id, options?)` - updates a visible toast in place and restarts its timer.
- `closeToast(id?)` - closes one toast, or every visible toast when `id` is omitted.
- `promiseToast(promise, { loading, success, error }) => Promise` - creates a persistent loading toast, then updates it to success or error. Each state is a string/Node/options or a function receiving the resolved value (or rejection reason). The returned promise resolves/rejects with the original value.

Authored hooks: `[data-open-toast]` opens toast ids from a trigger (space-separated ids), and `[data-close-toast]` inside a toast closes it. `[data-slot="content"]` is the live region (`role="status"` or `role="alert"`, `aria-atomic="true"`) holding icon, title/description section, action and labelled close.

Stack behavior: auto-dismiss after 5000ms; `data-duration` overrides (0 is persistent; loading toasts are persistent); the stack pauses timers while hovered/focused and expands the pile, then collapses. `data-toast-limit` caps visible toasts (3 by default; 0 disables); excess toasts stay mounted, `hidden`, `inert` and `data-limited` until newer toasts close. Toasts hide immediately (no exit animation) and support swipe-to-dismiss.

## Component contracts

- **Dialog / alert-dialog / sheet / drawer.** Open with a trigger carrying `data-open-dialog="<dialog-id>"`; close with `data-close-dialog` or a direct child `form[method="dialog"]`. The behavior calls native `showModal()`/`close()`, keeps focus inside the modal, returns focus to the opener and emits `toggle`. Sheet/drawer triggers get `aria-haspopup="dialog"`, `aria-controls` and `aria-expanded` synced. Alert dialogs ignore backdrop clicks. Escape is native dialog behavior. Drawer's optional direct `[data-slot="handle"]` enables swipe-to-close in all four logical directions using pointer capture after movement, distance/velocity thresholds and native close; the handle is decorative/non-focusable and emits `dismiss` with `reason: "swipe"`. Drawers without a handle keep click/Escape/backdrop dismissal.
- **Popover.** Trigger toggles panel `aria-hidden`/`aria-expanded`, handles outside dismissal and focus return, emits `toggle`. Panels start `aria-hidden="true"`.
- **Menus (dropdown, context, menubar, navigation).** Shared behavior handles open/close, roving focus, typeahead, submenus, checkable items and pointer highlight (`data-highlighted`); hovered submenus close after pointer leaves. Context menu sets physical `--context-x`/`--context-y` from pointer and manages focus/Escape/outside click. Menubar supports one top-level tab stop, roving focus, ArrowLeft/Right switching while open, disabled skipping and hover switching. Navigation menu supports ArrowDown, Escape and Tab. Mobile layouts are app-owned.
- **Tabs.** Automatic activation on click/arrow keys; updates `aria-selected`, roving `tabindex`, `hidden` and focus; emits `change` with the tab id. No manual activation mode.
- **Select / combobox / command.** Select opens the listbox, moves highlight, selects, syncs `[data-slot="value"]` and `[data-slot="input"]`, and emits `change` with the option value. Combobox filters client-side, selects/clears, supports multiple with `aria-multiselectable="true"`; chips stay app-rendered. Command fuzzy-filters and ranks options, moves highlight without looping, supports group navigation and activates; closing a containing dialog and async search are app-owned. Listbox helper hides empty groups/separators, maintains `aria-activedescendant` and typeahead.
- **Code block.** `[data-slot="copy"]` copies code and toggles transient `data-copied`; `[data-slot="wrap"]` toggles `data-wrap` and `aria-pressed`. The `pre` is `dir="ltr"` and focusable; syntax highlighting and Show More stay app-owned.
- **Calendar.** Renders the month, updates the header title or native month/year selects, and supports single, range and multiple selection, unavailable dates, week numbers, RTL and keyboard grid movement. Range uses first click for start, second for end, Shift-click to extend, third click to restart. Configure via `data-selection="single|range|multiple"`, `data-min`, `data-max`, `data-unavailable`, `data-month`, `data-date`; day cells use `aria-selected`, day buttons `aria-current="date"`/`aria-disabled`. Standard day buttons only; custom day content, presets, date-time inputs and coordination between calendars stay app-owned/CSS-only.
- **Carousel.** Previous/next, indicators, keyboard arrows/Home/End, `aria-current` on indicators, `aria-hidden`/`inert` on fully offscreen slides; vertical and RTL supported. No autoplay or looping; controls clamp at ends.
- **Resizable.** Any number of `[data-slot="handle"]` separators between adjacent panels; pointer capture after movement, missed-release recovery, arrows/Home/End (5% per arrow), double-click reset, relative panel weights via `--panel-size`, percentage limits via `--panel-min`/`--panel-max`, `aria-valuenow/min/max` and `aria-controls` synced. Only the two panels beside the active handle move; inner/outer handle intersections create hidden two-axis corner drags; nested groups keep their own ratios. Emits `change` with every direct panel size. No collapse, pixel sizes, persistence or imperative API.
- **Slider.** Single or multiple ordered thumbs inside `[data-slot="control"]`; pointer drag and track presses move the nearest thumb; arrow keys, Shift+arrows, PageUp/PageDown, Home/End and RTL follow orientation. Thumbs stay ordered and never cross; updates `aria-valuenow` and emits `change` with `detail.values`. `aria-disabled="true"` on the root disables all thumbs. Value readouts and hidden form inputs stay app-owned.
- **Questionnaire.** Owns `[data-slot="previous"]`/`[data-slot="next"]`, step visibility, `aria-current="step"`, native progress value/text, disabled end states and focus into the next step; emits `change` with `step` and `total`. Validation, completion and final submit stay app-owned.
- **Message scroller.** Tracks whether the user is at the bottom, follows inserted messages, preserves reading position when not following, toggles `[data-slot="jump"]` visibility, and emits `change` with `following`. Uses one scoped `MutationObserver` on `[data-slot="content"]` child additions; viewport needs `tabindex="0"` and accessible name; jump button needs a label.
- **Sidebar.** Toggles through `[data-slot="sidebar-trigger"]` and `[data-slot="sidebar-rail"]`, mirrors `data-state` to `aria-expanded`/`aria-controls`, moves focus out of a collapsed offcanvas panel and sets `inert`, persists state in `localStorage` only when the shell has an `id` or `data-storage-key`, and binds Ctrl/Cmd+B to the focused shell or the only shell on the page. `data-collapsible="none"` opts out. In collapsed icon mode, menu rows with class `tooltip` and `data-tooltip` anchor their tooltip fixed to the row outside the scrolling section; expanded rows hide it. Persistence is per-shell and localStorage-only (no cookie or cross-tab sync); mobile sheet is a separate composition.
- **Tooltip / hover-card.** `hover-overlay.js` toggles `aria-hidden`, handles Escape and returns focus to the trigger; CSS hover/focus-within rules remain the no-JS fallback. The tooltip `data-tooltip` shorthand stays CSS-only and visual-only; use a direct `[data-slot="content"]` child for escape-dismissable tooltips. Hover card is a preview; use popover for interactive content.

## Limits

- Overlay panels, menus and selection widgets stay closed without JavaScript; static content and page navigation keep working. Tooltip/hover-card CSS fallbacks still open on hover/focus.
- Combobox filtering is client-side; async search edits the copied module. Multiple combobox chips stay app-rendered.
- Calendar custom day content, presets, date-time logic and multi-calendar range coordination require app code (or CSS-only custom days).
- Carousel has no autoplay or looping; controls clamp at the ends.
- Drawer swipe starts only from the optional handle; panel-wide swipe, snap points, swipe-to-open and stacked animation are not included.
- Resizable has no collapse, pixel/rem sizing, persistence or imperative API.
- Slider value formatting, readouts and hidden inputs stay app-owned.
- Questionnaire validation, completion and final submit stay app-owned.
- Sidebar has no cookie, cross-tab sync or automatic mobile sheet.
- Toasts hide immediately; there is no exit animation.
- Browser target: Chrome/Edge 125+, Safari 26+, Firefox 147+; no transpilation or polyfills.
