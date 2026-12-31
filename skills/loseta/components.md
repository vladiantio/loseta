# Components

loseta ships 63 stable native CSS components. The registry metadata is the source of truth for names, dependencies, roots and behavior modules; the docs pages are the source of truth for complete examples and edge cases.

## Inspect before writing markup

1. Check installed `items` from `loseta info --json`.
2. Read the installed CSS under `paths.cssDir` (`components/<name>.css` and `primitives/<name>.css`).
3. Read the docs page: `links.components` + `/<item>` (from `info --json`), or the `docs` path returned by `loseta list --json`.
4. For examples, open the docs page or run `loseta add <item> --html` (this installs the item and prints its examples; it is not a preview).

Hard `registryDependencies` install automatically: `dialog-shell` for dialog/alert-dialog/sheet/drawer; `menu` for dropdown-menu/context-menu/menubar; `menu` + `popover-primitive` for menubar; `popover-primitive` for dropdown-menu/context-menu/popover/hover-card/menubar/navigation-menu; `listbox` + `popover-primitive` for select/combobox; `listbox` + `input-group` for command; `toggle` for toggle-group; `collapsible` for sidebar. `optionalDependencies` are composition hints only and are never installed automatically.

## Selection tables

### Actions, forms and selection

| Need | Components |
| --- | --- |
| Actions | `button` (`data-variant`: secondary, outline, ghost, link, destructive; `data-size`: xs, sm, default, lg and icon sizes), `button-group` |
| Toggle state | `toggle` (uses `aria-pressed`), `toggle-group` (`role="group"`); use `radio` for single-choice sets |
| Labels and fields | `field`, `label`; `.field` with `fieldset` + `legend` for groups |
| Text entry | `input`, `textarea`, `input-group`, `input-otp` |
| Option pickers | `native-select` (native `<select class="native-select">`), `select` (custom single-select), `combobox` (filterable, single or multiple) |
| Choice controls | `checkbox`, `radio`, `switch` |
| Ranges | `native-slider` (native range input), `slider` (custom single/multiple thumbs, vertical, behavior) |
| Dates | `calendar` with `popover` |
| Stepped flows | `questionnaire` |
| Command palette | `command` inside `dialog` |
| Filtering/typeahead | `combobox`, `select`, `command` (all share behavior modules) |

### Surfaces, feedback and data

| Need | Components |
| --- | --- |
| Grouped content | `card`, `item` |
| Status labels | `badge`, `kbd` |
| Callouts | `alert` (with `role="alert"` when appearing after load) |
| Loading/empty | `spinner`, `skeleton`, `progress`, `empty` |
| Data display | `table`, `chart` (CSS chrome only; SVG/canvas is app-owned) |
| Code | `code-block` (copy/wrap behavior; syntax highlighting is app-owned) |
| Layout | `separator`, `aspect-ratio`, `resizable`, `scroll-area`, `carousel` |
| Media/identity | `avatar`, `avatar-group` |

### Navigation, disclosure, overlays and conversation

| Need | Components |
| --- | --- |
| Side navigation | `sidebar` (desktop shell; pair with a separate labelled `sheet` for mobile) |
| Horizontal navigation | `navigation-menu`, `breadcrumb`, `pagination`, `tabs` |
| Disclosure | `accordion`, `collapsible` (native `details`/`summary`), `tabs` |
| Modal dialog | `dialog` (native `<dialog>`) |
| Confirmation | `alert-dialog` (native `<dialog>`, shared dialog behavior) |
| Edge panel | `sheet` (logical sides), `drawer` (edged panel with optional swipe handle) |
| Anchored content | `popover` (interactive), `tooltip` (label), `hover-card` (preview) |
| Menus | `dropdown-menu`, `context-menu`, `menubar` (shared `menu` primitive) |
| Feedback | `toast`, `alert`, `progress`, `skeleton`, `spinner` |
| Conversation | `message-scroller`, `message`, `bubble`, `attachment`, `marker`, `trace`, `questionnaire`, `code-block` |

## Composition rules

### Buttons and controls

- `.btn` applies to `<button>` or `<a>` for link actions; do not add `role="button"` to an anchor.
- Use `data-variant` and `data-size`; icon-only buttons need an accessible label (`aria-label` or `.sr-only`).
- Inline icons use `data-icon="inline-start"` or `data-icon="inline-end"` and `aria-hidden="true"`.
- Support native `disabled`, `aria-invalid` and `aria-expanded` states.
- `button-group` is `role="group"` with an accessible name and `data-orientation="horizontal|vertical"`. Compose buttons, inputs, dropdown/popover/select wrappers, text and separators. Use `toggle-group` when buttons toggle state instead of acting.
- `toggle` is a button with `aria-pressed="true|false"`; CSS styles `aria-pressed`, not a `data-state` alias. Pair icons with visible text; icon-only toggles need `aria-label`. `toggle-group` children each carry their own `aria-pressed`; `data-spacing="joined"` collapses borders.
- Forms: use `role="group"` on `button-group`, `checkbox-group` and `radio-group`; use `<fieldset class="fieldset">` + `<legend>` for related controls. A label wrapping a `.field` becomes a selectable card.

### Fields and form controls

- Compose one control per `.field`: label, control, optional description `<p>` and error with `role="alert"`. Mark the control `aria-invalid="true"` to turn the field destructive.
- Pair every `input`, `textarea` and `native-select` with a label; a placeholder is not a label.
- `.checkbox` and `.radio` classes are required on their native inputs; use native `checked`/`disabled`, `aria-invalid="true"`, and set `indeterminate` from JavaScript for checkboxes.
- `switch` is `input[type="checkbox"]` with `role="switch"` and class `.switch`; native checked/disabled states work without JavaScript.
- `field[data-orientation="horizontal"]` aligns a row; `"responsive"` switches inside a group container at 28rem. Divide sections with `.field-separator` and `hr.separator`.
- `input-group` is `role="group"`. Put addons after the control in DOM order so tab order stays natural; `data-align="inline-start|inline-end|block-start|block-end"` positions visually. `[data-slot="addon"]` wraps addons; custom controls opt in with `data-slot="input-group-control"`. The group owns border, disabled tint and focus ring; addon clicks do not focus the control (consumer JS).
- `native-select`, `native-slider` and `input-otp` are CSS-only native controls. `input-otp` uses one `[data-slot="entry"]` native input plus decorative `[data-slot="cell"]` spans matching `maxlength`/`pattern`; the row stays LTR and per-digit auto-advance is intentionally app-owned.
- `select` is single-select only: trigger `button[role="combobox"]` with `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` and optional `data-placeholder`; panel `[data-popover]` with `[role="listbox"]`; options carry `data-value` or fall back to visible text. Include `[data-slot="input"]` hidden input for form values. Group with `role="group"` + `[data-slot="label"]`; separators `role="separator"` + `aria-hidden`; optional scroll-up/scroll-down slots. The behavior syncs value/input and emits `change`.
- `combobox` uses an input with `role="combobox"`, `aria-expanded`, `aria-controls` and a `[data-popover]` containing `[role="listbox"]`. Add `aria-multiselectable="true"` for multiple selection; selected chips stay app-rendered with badges. Filtering is client-side; async search edits the copied module.
- `slider` root contains `[data-slot="control"]` > `[data-slot="track"]` > `[data-slot="range"]` and one `[data-slot="thumb"][role="slider"]` per value. Thumbs need `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and an accessible name. `data-step` on the root sets step; `data-orientation="vertical"` rotates; `aria-disabled="true"` on the root disables all thumbs. The behavior handles pointer drag, track press, keys, RTL, ordering and `change` with `detail.values`; value readouts and hidden inputs stay app-owned.
- `native-slider` is `<input class="native-slider" type="range">`; pair with a label or `aria-label` and use `aria-valuetext` when a unit matters. Use `slider` for vertical, range or multiple thumbs.
- `calendar` is a native table month grid. The behavior renders the month, updates title or native month/year selects, and supports single/range/multiple selection, unavailable dates, week numbers, RTL and keyboard grid navigation. Configure with `data-selection="single|range|multiple"`, `data-min`, `data-max`, `data-unavailable`, `data-month` and `data-date` on day buttons. Day cells use `aria-selected`; day buttons use `aria-current="date"` and `aria-disabled`. Standard day buttons are required; custom day content stays CSS-only. Presets, date-time inputs and multi-calendar coordination stay app-owned.
- `command` composes `input-group` + listbox: root owns the popover surface, `[data-slot="command-input"]` wraps the search field, list caps at 18rem with hidden scrollbar, group labels use `[data-slot="label"]`, shortcuts `[data-slot="shortcut"]`, optional indicators show with `aria-selected="true"`. Behavior fuzzy-filters and ranks, moves highlight without looping, supports group navigation and activates; closing a containing dialog stays app-owned. Shortcuts stay LTR in RTL.
- `questionnaire` uses fieldset steps with `[data-slot="progress"]` (native `progress` + `[data-slot="progress-label"]`), `[data-slot="item"]` steps with `aria-current="step"`, `[data-slot="choices"]` holding native radios/checkboxes/inputs, and `[data-slot="actions"]` with `[data-slot="previous"]`/`[data-slot="next"]` when behavior is loaded. Validation, completion and final submit stay app-owned.

### Overlays, menus and tooltips

- **Dialog** uses native `<dialog>`. The shipped behavior opens with `data-open-dialog="<id>"`, closes with `data-close-dialog`, closes on backdrop/Escape and returns focus to the opener. Give the dialog an accessible name with `aria-labelledby` (and `aria-describedby` when useful). Close controls are a direct child button or `form[method="dialog"]`; icon-only controls need a label. A section scrolls between header and footer; footer `data-align="start"` moves actions to inline start. A scrolling section without focusable content needs `role="region"`, a name and `tabindex="0"`.
- **Alert dialog** uses native `<dialog>` with the shared dialog behavior for `data-open-dialog`/`data-close-dialog`, focus containment and focus return; backdrop clicks are ignored for `.alert-dialog`. Give it `aria-labelledby` and `aria-describedby`. `data-size="sm"` on dialog/panel keeps the narrow layout centered; `header > figure` holds an icon/image; `data-variant="destructive"` tints the figure. Call `showModal()`/`close()` directly only if you are not loading the behavior.
- **Sheet** is native `<dialog>` with one direct `[data-slot="sheet-content"]` panel and semantic header/section/footer. `data-side="inline-start|inline-end|block-start|block-end"` follows RTL (default `inline-end`). Inline panels use 75vw below 40rem and `--sheet-width` above; block panels size to content with `data-size="sm|lg"` capping 50vh/90vh (`--sheet-height` overrides). The behavior opens with `data-open-dialog`, closes with `data-close-dialog` and syncs trigger ARIA. Corner close uses `[data-slot="close"]`; footer is stacked; section scrolls between fixed header/footer.
- **Drawer** is native `<dialog>` with one direct `[data-slot="drawer-content"]` panel. `data-side` supports all four logical edges; `data-size="sm|lg"` caps at 50dvh or 90dvh, default content up to `calc(100dvh - 6rem)`. The behavior mirrors dialog open/close and supports optional direct `[data-slot="handle"]` swipe-to-close with pointer capture, distance/velocity thresholds and native `dialog.close()`; the handle stays `aria-hidden` and non-focusable, while close/Escape remain keyboard paths. Drawers without a handle keep click/Escape/backdrop dismissal.
- **Popover** trigger has `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`; panel is `[data-popover]` with `role="dialog"`, `aria-hidden`, `aria-labelledby`, optional `aria-describedby` and `tabindex="-1"`. Behavior handles outside dismissal and focus return; move focus into the panel on open and restore the trigger on close.
- **Dropdown menu, context menu, menubar** share the `menu` primitive and behavior. Groups use `role="group"`, labels `role="heading"` with `aria-level`; checkable items use `role="menuitemcheckbox"`/`menuitemradio` with `aria-checked` and inline-start `[data-slot="indicator"]`; shortcuts use `[data-slot="shortcut"]`; destructive items `data-variant="destructive"`; iconless rows align with `data-inset`. Submenus wrap trigger + nested `[data-popover]` in a `role="none"` element; trigger has `aria-haspopup="menu"`, `aria-expanded`, panel `data-side="inline-end"`. Context menu area has `aria-haspopup="menu"`, `aria-controls`, `tabindex="0"`; behavior sets physical `--context-x`/`--context-y` from pointer (even RTL) and manages focus/Escape/outside click. Menubar triggers are `role="menuitem"` in `.menubar-item` wrappers (`role="none"`), panels `[data-popover]` with `[role="menu"]`; one top-level trigger stays in tab order, roving focus, ArrowLeft/Right switching when open, disabled skipping, hover switching; no built-in mobile layout.
- **Navigation menu** uses `nav > ul > li`; triggers have `aria-expanded`/`aria-controls`; panels `[data-popover]` with links using `[data-slot="icon"]`, `title`, `description`; chevron rotates. Behavior supports open/close, ArrowDown, Escape and Tab; no built-in mobile layout.
- **Tooltip** wrapper root around the trigger. Put `data-tooltip` on the wrapper (CSS-only visual shorthand) or a direct `[data-slot="content"]` child with `role="tooltip"` and an id referenced by `aria-describedby` (child wins; empty content does not open). Placement uses `data-side` (default top) and `data-align` (default center); tail is always rendered. Rich content stays non-interactive; disabled triggers are pointer-only. Behavior adds Escape dismissal and `aria-hidden` sync for content children; CSS hover/focus-within remains the no-JS fallback.
- **Hover card** is a preview, not a disclosure; use `popover` for interactive content needing explicit dismissal. Behavior opens on hover/focus, adds Escape dismissal and keeps `aria-hidden` synced; point trigger to panel with `aria-describedby`; CSS fallback remains.

### Disclosure, navigation and layout

- **Accordion/collapsible** use native `<details>` and `<summary>`. Content goes directly after `<summary>`; exclusive groups use the native `name` attribute; mark disabled items with `inert`; state uses `[open]`. No JavaScript required.
- **Tabs** use `.tabs`, `[role="tablist"]` with `aria-orientation`, `[role="tab"]` buttons with `aria-selected`, `aria-controls`, roving `tabindex`, and `[role="tabpanel"]` with `aria-labelledby` and `hidden` when inactive. Behavior switches selection with automatic activation; there is no manual mode. `data-variant="line"` is available on the tablist.
- **Sidebar** uses `.sidebar-shell` with `data-collapsible="offcanvas|icon|none"`, `data-variant="sidebar|floating|inset"` and optional `data-side="inline-end"`; the shell owns `data-state="expanded|collapsed"`. Inside: `.sidebar`, `.sidebar-inset`, header/section/footer; groups are `nav[data-slot="group"]` with heading or `[data-slot="group-label"]`, optional `[data-slot="group-action"]`; rows are `ul[data-slot="menu"]` + `li[data-slot="menu-item"]` with `[data-slot="menu-button"]` on a link/button/summary and optional trailing `[data-slot="menu-action"]` or `[data-slot="menu-badge"]`; `[data-slot="menu-sub"]` nests links; `[data-slot="menu-skeleton"]` composes `.skeleton`. Rail is `[data-slot="sidebar-rail"]`; trigger is `[data-slot="sidebar-trigger"]`. Behavior toggles, mirrors ARIA, sets `inert` on collapsed offcanvas, persists in localStorage only when shell has `id` or `data-storage-key`, and binds Ctrl/Cmd+B. Mobile sheet remains a separate labelled composition opened by dialog behavior.
- **Breadcrumb** uses `nav[aria-label="breadcrumb"]` + ordered list; current page uses `aria-current="page"`, separators `aria-hidden="true"`, directional separator icons `data-rtl-flip`; collapsed paths use `[data-slot="ellipsis"]` in their own item.
- **Pagination** uses `nav[aria-label="pagination"]` and `.btn` links; current page `aria-current="page"`, ellipsis decorative; `button` is optional composition.
- **Carousel** is a scroll-snap viewport/track: root `aria-roledescription="carousel"` + name, viewport `tabindex="0"`, slides `role="group"` + `aria-roledescription="slide"`, controls `[data-slot="previous"]`/`[data-slot="next"]`, indicators with `aria-current`. Behavior handles arrows/Home/End/indicators, vertical/RTL, offscreen `aria-hidden`/`inert`; no autoplay or loop; controls clamp.
- **Resizable** is a flex group with any number of `.resizable-panel` children and `[data-slot="handle"]` separators (`role="separator"`, `aria-orientation`, `aria-label`, `aria-controls`, `aria-valuenow/min/max`, `tabindex="0"`). Panels use `--panel-size` weights; `--panel-min`/`--panel-max` are percentage limits. Behavior moves only the two panels beside the active handle, normalizes weights, handles arrows (5% without Shift), Home/End, double-click reset, nested two-axis corner drags where inner and outer handles meet, and emits `change` with `detail.sizes`. No collapse, pixel sizes, persistence or imperative API; put content padding on a child of the panel.
- **Scroll area** is a native overflow container: `.scroll-area` on the scroller, size it with your layout/inline styles, set `data-orientation` to limit the axis and `data-size="sm"` to narrow scrollbars. A scrollable region needs `tabindex="0"` and an accessible name. CSS-only.
- **Aspect ratio** sets `--ratio` on the root (default `16 / 9`); media children fill the box, `data-fit="contain"` preserves the whole image.

### Surfaces, feedback and conversation

- **Card** uses `header`/`section`/`footer`, `[data-slot="title"]`, `"description"`, `"action"`; `data-size="sm"` tightens spacing; `data-separator="bottom"` adds a header divider; `--card-spacing` overrides section gap/inline inset; a direct leading/trailing image runs edge to edge.
- **Item** uses `figure`/`section`/`aside`/`header`/`footer` structure.
- **Alert** uses `role="alert"` for messages appearing after load; title accepts h2-h6, `strong` or `[data-slot="title"]`; description is `section` or `[data-slot="description"]`; footer holds actions; `data-variant="destructive"` changes tone; decorative SVG `aria-hidden="true"`.
- **Badge** is text plus optional SVG; `data-icon="inline-start|inline-end"` tightens the icon edge; anchor badges for navigation; `aria-busy="true"` for loading badges; keep text meaningful when spinner is hidden.
- **Avatar** renders fallback under the image; CSS cannot detect broken images, so hide `img` or omit it on error. Use real alt text for `img`, `aria-hidden` for fallback initials/badges. `avatar-group` needs `role="group"` and an accessible name; `[data-slot="count"]` follows group size and needs `.sr-only` text when visual is an icon.
- **Empty** uses header (optional figure, h2-h4 title, p description), section for actions, footer for secondary actions; figure with single SVG becomes icon media; keep decorative icons/images out of the a11y tree.
- **Progress** uses native `<progress>` with value/max; omit value for indeterminate and keep a text fallback inside. Compose visible label/value with `.field`, `.label` and `output`; accessible name comes from native label or `aria-label`. Sweep reverses in RTL and has forced-colors support.
- **Spinner** is a `<span>`; add `role="status"` and `.sr-only` label when standalone; `data-size` picks sm/default/lg; motion slows under `prefers-reduced-motion`.
- **Skeleton** is a placeholder; set width/height inline or with consumer layout classes.
- **Separator**: use `<hr class="separator">` for semantic horizontal separators; vertical is `<div role="separator" data-orientation="vertical">`; decorative ones use `role="presentation"` or `aria-hidden`.
- **Kbd** uses `<kbd class="kbd">` per key and `.kbd-group` to join keys; pair with text or `aria-keyshortcuts`; decorative keys `aria-hidden="true"`.
- **Table** uses semantic table markup; selectable rows use `aria-selected="true"`; checkbox cells accept native checkbox or `role="checkbox"`; expanded rows keep muted highlight.
- **Chart** is CSS chrome only: container, plot, legend, tooltip; `data-series="1"`–`"5"` map to `--chart-1`–`--chart-5`; render SVG/canvas and position tooltips in app code.
- **Code block** uses `[data-slot="actions"]` for copy/wrap controls (floats when direct child), `data-line-numbers` with explicit `[data-slot="line"]` elements, `style="--line-start: 42"`, and `data-wrap` on the pre. Behavior copy uses `[data-slot="copy"]`; wrap uses `[data-slot="wrap"]` and toggles `data-wrap`/`aria-pressed`. Pre is `dir="ltr"` and focusable; syntax highlighting is app-owned; `footer` for below-code controls; Show More is app JS.
- **Toast** wraps toasts in `<ol class="toaster" role="list" aria-label="Notifications">` with `template[data-slot="toast-template"]` and one `template[data-toast-icon]` per type. The behavior augments the `ol` with `addToast`, `updateToast`, `closeToast` and `promiseToast`; it clones the template without `innerHTML`. `[data-slot="content"]` is the live region (`role="status"` or `role="alert"`, `aria-atomic="true"`) holding icon, title/description section, action and labelled close. `data-open-toast` triggers declarative hidden toasts; `data-close-toast` closes authored actions; `data-duration` overrides the 5000ms default (0 is persistent), `data-toast-limit` caps the stack (3 default, 0 disables) and excess toasts stay mounted, inert and `data-limited`; loading toasts are persistent. See [behaviors.md](./behaviors.md) for the manager API.
- **Attachment** (conversation uploads): `aria-busy="true"` while uploading/processing; error goes in `[data-slot="description"]` with `role="alert"` and the root styles it with `:has()`; media/content/actions use `data-slot`; optional direct `[data-slot="trigger"]` overlay keeps actions above the hit area.
- **Bubble** variants include default, secondary, muted, tinted, outline, ghost, destructive; `[data-slot="content"]` may be `div`, `a` or `button`; reactions use `[data-slot="reactions"]` with `[data-slot="reaction"]` buttons and `aria-pressed`; `data-align="end"` aligns standalone bubble.
- **Message** is a presentational row: avatar, header, content, footer use `data-slot`; `data-align="start|end"`; compose surface with `bubble` and give message groups an accessible name.
- **Message scroller** viewport is the scroll container and needs `tabindex="0"` and accessible name; `[data-slot="content"]` holds messages; `[data-slot="jump"]` is the jump-to-latest button with label. Behavior tracks bottom, follows inserted messages, preserves reading position when not following, toggles jump and emits `change` with `detail.following`; uses one scoped `MutationObserver` on `[data-slot="content"]`.
- **Marker** uses `data-variant="separator"` for divider, `"border"` for trailing rule; icon decorative; status in text and `role="status"` for live updates.
- **Trace** is native `<details>`; summary holds `[data-slot="icon"]`, `title`, `status`, and body holds `[data-slot="body"]`. `data-variant="error"`/`"success"` on status; `aria-busy="true"` for running step; nested traces compose in body.

## Accessibility floor

- Every interactive control has an accessible name and visible focus; never remove focus outlines without a replacement.
- Overlay/menu triggers use the documented `aria-haspopup`, `aria-expanded`, `aria-controls` and `aria-hidden`/`hidden`/`inert` relationships. Do not replace shipped behavior with custom toggles that skip these states.
- Decorative icons and separator glyphs use `aria-hidden="true"`; meaningful images need alt text; icon-only buttons need labels.
- Keep native states (`disabled`, `required`, `checked`, `indeterminate`, `open`) in sync with ARIA; do not simulate disabled with CSS alone.
- Support dark/light through semantic tokens and RTL through logical properties and `dir="rtl"`; see [styling.md](./styling.md).

## Behavior modules by component

`dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `dropdown-menu`, `context-menu`, `menubar`, `navigation-menu`, `tabs`, `select`, `combobox`, `command`, `toast`, `code-block`, `calendar`, `carousel`, `resizable`, `slider`, `questionnaire`, `message-scroller`, `tooltip`, `hover-card` and `sidebar` ship behavior. `input-otp`, `native-slider` and `scroll-area` are CSS-only by design. See [behaviors.md](./behaviors.md) for mounting, events and limits.
