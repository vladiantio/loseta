import registry from "../../../packages/loseta/registry/registry.json" with { type: "json" };
import { examples } from "./examples/index";

export type ComponentGroup =
  | "Forms"
  | "Surfaces"
  | "Overlays"
  | "Disclosure"
  | "Navigation"
  | "Feedback"
  | "Conversation";

const groupBy: Record<string, ComponentGroup> = {
  accordion: "Disclosure",
  attachment: "Conversation",
  "aspect-ratio": "Surfaces",
  avatar: "Surfaces",
  breadcrumb: "Navigation",
  bubble: "Conversation",
  button: "Forms",
  "button-group": "Forms",
  calendar: "Forms",
  checkbox: "Forms",
  collapsible: "Disclosure",
  combobox: "Forms",
  command: "Overlays",
  "context-menu": "Overlays",
  drawer: "Overlays",
  field: "Forms",
  "hover-card": "Overlays",
  input: "Forms",
  "input-group": "Forms",
  "input-otp": "Forms",
  label: "Forms",
  marker: "Conversation",
  menubar: "Navigation",
  message: "Conversation",
  "message-scroller": "Conversation",
  "navigation-menu": "Navigation",
  "native-select": "Forms",
  pagination: "Navigation",
  progress: "Feedback",
  questionnaire: "Conversation",
  radio: "Forms",
  resizable: "Surfaces",
  "scroll-area": "Surfaces",
  select: "Forms",
  separator: "Surfaces",
  sidebar: "Navigation",
  "native-slider": "Forms",
  slider: "Forms",
  spinner: "Feedback",
  switch: "Forms",
  textarea: "Forms",
  toast: "Feedback",
  toggle: "Forms",
  "toggle-group": "Forms",
  alert: "Surfaces",
  badge: "Surfaces",
  card: "Surfaces",
  carousel: "Surfaces",
  chart: "Surfaces",
  "code-block": "Surfaces",
  empty: "Surfaces",
  item: "Surfaces",
  kbd: "Surfaces",
  skeleton: "Surfaces",
  table: "Surfaces",
  "alert-dialog": "Overlays",
  dialog: "Overlays",
  "dropdown-menu": "Overlays",
  popover: "Overlays",
  tooltip: "Overlays",
  trace: "Conversation",
  tabs: "Disclosure"
};

const notesBy: Record<string, string> = {
  accordion:
    "Uses native <details> and <summary>. Put the content directly after summary; exclusive groups use the native name attribute. Mark disabled items with inert.",
  attachment:
    "Use aria-busy=\"true\" while uploading or processing. Put an error in [data-slot=\"description\"] with role=\"alert\"; the root styles it through :has(). Media, content and actions use data-slot. An optional [data-slot=\"trigger\"] overlay keeps actions above the hit area.",
  "aspect-ratio":
    "Set --ratio on the root (default 16 / 9). Media children fill the box; data-fit=\"contain\" preserves the whole image.",
  avatar:
    "Render the fallback under the image. CSS cannot detect a broken image, so hide the img (or omit it) when loading fails. Use alt text for img and aria-hidden on fallback initials and decorative badges. Give .avatar-group role=\"group\" and an accessible name; [data-slot=\"count\"] follows the group size and needs sr-only text when its visual is an icon.",
  badge:
    "Text plus an optional SVG. Put data-icon=\"inline-start\" or data-icon=\"inline-end\" on the icon to tighten that edge. Use an anchor for a navigable badge and aria-hidden=\"true\" on decorative icons. A badge that reports loading takes aria-busy=\"true\", and its text must still carry the meaning when the spinner is hidden.",
  breadcrumb:
    "Use nav[aria-label=\"breadcrumb\"] and an ordered list. Mark the current page with aria-current=\"page\" and separators with aria-hidden=\"true\"; add data-rtl-flip to directional separator icons. A collapsed path uses [data-slot=\"ellipsis\"] in its own item; a menu trigger is a button in the item or in a nested .dropdown-menu. Link and button styling applies to the item control only, so menu items keep their own surface.",
  bubble:
    "Variants default, secondary, muted, tinted, outline, ghost and destructive. [data-slot=\"content\"] may be a div, a or button. Reactions use [data-slot=\"reactions\"] with [data-slot=\"reaction\"] buttons and aria-pressed. data-align=\"end\" aligns a standalone bubble.",
  button:
    "Use data-variant and data-size for the public variants. Mark inline icons with data-icon=\"inline-start|inline-end\"; icon-only buttons need an accessible label. aria-invalid and aria-expanded are supported states. Apply .btn to an <a> for link actions without adding role=\"button\".",
  "button-group":
    "Use role=\"group\" with an aria-label on the root. data-orientation=\"horizontal|vertical\" controls the layout; horizontal is the default. Compose buttons, inputs, dropdown-menu, popover or select wrappers, span/label/output text and hr[role=\"separator\"]. Use a toggle-group when the buttons toggle state instead of performing actions.",
  card: "Use data-slot=\"title\", \"description\" and \"action\" for parts. data-size=\"sm\" tightens spacing and data-separator=\"bottom\" adds a header divider. --card-spacing on the root overrides the section gap and inline inset; a direct leading or trailing image runs edge to edge.",
  "code-block":
    "Use [data-slot=\"actions\"] for copy and wrap controls; it floats when it is a direct child of the root. Add data-line-numbers to the pre; line numbers need explicit [data-slot=\"line\"] elements. Set style=\"--line-start: 42\" to change the first number and data-wrap to wrap long lines. Copy and wrap controls use the shipped behavior module: [data-slot=\"copy\"] copies the code and [data-slot=\"wrap\"] toggles data-wrap and aria-pressed. The pre is dir=\"ltr\" and focusable. Syntax highlighting is not included; put token spans inside [data-slot=\"line-content\"]. Use footer for controls below the code; Show More needs your own JavaScript.",
  checkbox:
    "The .checkbox class is required. Use native checked/disabled and aria-invalid=\"true\"; set the indeterminate property from JavaScript. Groups compose with .fieldset, a legend and [data-slot=\"checkbox-group\"].",
  dialog:
    "Uses native <dialog>. The shipped behavior opens with data-open-dialog=\"<id>\", closes with data-close-dialog, returns focus to the opener and closes on backdrop click and Escape. The close control is a direct child button or form[method=\"dialog\"]; icon-only controls need an accessible label. A section scrolls between the header and footer, and footer data-align=\"start\" moves the actions to the inline start. A scrolling section without focusable content needs role=\"region\", an accessible name and tabindex=\"0\".",
  "alert-dialog":
    "Uses native <dialog>. CSS only handles presentation; call showModal() and close() from your JavaScript. data-size=\"sm\" on the dialog or panel keeps the narrow layout centered. Put an icon or image in header > figure; data-variant=\"destructive\" tints the figure.",
  "dropdown-menu":
    "The shipped menu behavior handles open/close, roving focus, typeahead, submenus, checkable items and a pointer highlight kept in data-highlighted; a hovered submenu closes after the pointer leaves it. Toggle aria-hidden on [data-popover] and aria-expanded on the trigger only when you replace it. Group labels use role=\"heading\" with aria-level; checkable items use role=\"menuitemcheckbox\" or role=\"menuitemradio\" with aria-checked and their [data-slot=\"indicator\"] at the inline start. A submenu wraps its trigger and nested [data-popover] in a role=\"none\" element; the trigger carries aria-haspopup=\"menu\" and aria-expanded and the panel opens with data-side=\"inline-end\". Shortcuts use [data-slot=\"shortcut\"], destructive items data-variant=\"destructive\" and iconless rows align with leading icons through data-inset.",
  popover:
    "The shipped popover behavior handles open/close, outside dismissal and focus return. The trigger uses aria-haspopup=\"dialog\", aria-expanded and aria-controls; toggle aria-hidden on the panel, name the role=\"dialog\" panel with aria-labelledby (add aria-describedby when it has a description), make the panel focusable with tabindex=\"-1\", move focus into it on open and restore the trigger on close.",
  pagination:
    "Use nav[aria-label=\"pagination\"] and .btn links. The current page uses aria-current=\"page\"; the ellipsis is decorative. Button is optional composition, not a hard dependency.",
  progress:
    "Use native <progress> with value and max. Omit value for the indeterminate state and keep a text fallback inside the element. Compose the visible label and value with .field, .label and an output; the accessible name comes from a native <label> or aria-label. The indeterminate sweep reverses in right-to-left containers, and forced-colors mode uses Canvas, CanvasText and Highlight.",
  separator:
    "Use <hr class=\"separator\"> for a semantic horizontal separator. For vertical use <div role=\"separator\" data-orientation=\"vertical\">; decorative separators use role=\"presentation\" or aria-hidden.",
  "context-menu":
    "The shipped menu behavior sets --context-x and --context-y from the pointer (physical left/top, even in RTL), manages focus and closes on Escape or an outside click. The area uses aria-haspopup=\"menu\", aria-controls and tabindex=\"0\". The panel scrolls when it would leave the viewport. Items use role=\"menuitem\", role=\"menuitemcheckbox\" or role=\"menuitemradio\" with aria-checked. A nested menu wraps its trigger and [data-popover] panel in a role=\"none\" element; the sub-trigger carries aria-haspopup=\"menu\" and aria-expanded.",
  calendar:
    "A native table month grid. The shipped calendar behavior renders the month, updates the header title or month/year selects, and handles single, range and multiple selection, unavailable dates, week numbers, RTL and keyboard grid movement. Configure it with data-selection=\"single|range|multiple\", data-min, data-max, data-unavailable, data-month and data-date on each day button. Day cells use aria-selected; day buttons use aria-current=\"date\" and aria-disabled. The behavior renders standard day buttons only; calendars with custom day content stay CSS-only. Presets, date-time inputs and coordination between separate calendars stay app-owned.",
  carousel:
    "A scroll-snap viewport and track. The shipped carousel behavior handles previous/next, indicators, keyboard arrows/Home/End, aria-current and aria-hidden/inert on offscreen slides, including vertical and RTL layouts. There is no autoplay or looping; the controls clamp at the ends.",
  chart:
    "CSS chrome only: container, plot, legend and tooltip. data-series=\"1\" through \"5\" map to --chart-1 through --chart-5; consumers render the SVG or canvas and position the tooltip.",
  collapsible:
    "Native <details> with <summary> as the trigger and content directly after it. Use [open] and inert; no JavaScript is required. For exclusive groups, use several details with the same name.",
  combobox:
    "An input with role=\"combobox\", aria-expanded and aria-controls. The panel is a [data-popover] containing a [role=\"listbox\"]. Add aria-multiselectable=\"true\" for multiple selection. The shipped behavior filters options, moves the highlight, selects and clears; selected chips stay app-rendered with badges.",
  command:
    "A searchable command surface composed with input-group and a listbox. The root owns the popover surface, [data-slot=\"command-input\"] wraps the search field, and the list caps at 18rem with a hidden scrollbar. Group labels use [data-slot=\"label\"], dividers use [role=\"separator\"], shortcuts use [data-slot=\"shortcut\"] and optional [data-slot=\"indicator\"] checks appear with aria-selected=\"true\". The shipped behavior fuzzy-filters and ranks options, moves the highlight without looping, supports group navigation and activates the focused command; closing the containing dialog stays app-owned. Shortcuts stay left-to-right in RTL containers.",
  drawer:
    "Native <dialog> with one direct [data-slot=\"drawer-content\"] panel. data-side=\"block-start|block-end|inline-start|inline-end\" places it at any viewport edge and follows RTL. The shipped behavior opens with data-open-dialog=\"<id>\", closes with data-close-dialog and keeps the drawer trigger's aria-haspopup, aria-controls and aria-expanded in sync. The optional [data-slot=\"handle\"] enables handle-scoped swipe-to-close with mouse, pen and touch; it remains decorative, and drawers without it keep click/Escape/backdrop dismissal. data-size=\"sm\" and \"lg\" set a 50dvh or 90dvh maximum; the default sizes to content up to calc(100dvh - 6rem). A section scrolls between the header and footer; a scrolling section without focusable content needs role=\"region\", an accessible name and tabindex=\"0\".",
  "input-group":
    "role=\"group\" root. Place addons after the input or textarea in the DOM so the control keeps its tab order; data-align=\"inline-start|inline-end|block-start|block-end\" positions them visually and defaults to inline-start. Addons use [data-slot=\"addon\"]; custom controls opt into the group geometry and focus ring with data-slot=\"input-group-control\". The group owns the border, disabled tint and focus ring; inner controls are borderless and addon buttons keep their own focus ring. Clicking an addon does not focus the control; that is consumer JavaScript.",
  "input-otp":
    "A label wrapper with one [data-slot=\"cell\"] span per code position and a [data-slot=\"entry\"] around the native input. Keep the cell count equal to maxlength and pattern, add required with a full-length pattern, and give the input a visible label or aria-label. data-spacing=\"joined\" connects the cells, data-size=\"sm|lg\" changes the cell size and type scale, and aria-invalid plus disabled follow the field states. The row stays LTR for code order. The active cell indicator follows the end of the typed value; CSS cannot follow arbitrary caret movement or auto-advance, and a completed code rings all cells.",
  "scroll-area":
    "Put .scroll-area on the scroll container and size it with your own layout or inline styles. Native scrollbars follow the --scrollbar-* tokens; data-orientation limits the axis and data-size=\"sm\" narrows the scrollbar. A scrollable region needs tabindex=\"0\" and an accessible name.",
  select:
    "A button with role=\"combobox\", aria-haspopup=\"listbox\", aria-expanded and aria-controls. Mark the trigger with data-placeholder while no option is selected; options carry an optional data-value for form values and fall back to the visible label. The panel is a [data-popover] containing a [role=\"listbox\"] and caps at 18rem with vertical scrolling; optional [data-slot=\"scroll-up\"] and [data-slot=\"scroll-down\"] children add gradient scroll overlays for long lists. Single-select only. Group options with [role=\"group\"] and [data-slot=\"label\"]; dividers are [role=\"separator\"] marked aria-hidden. data-size=\"sm\" shortens the trigger and aria-invalid=\"true\" marks it invalid. The panel is item-aligned over the trigger by default; data-align-trigger=\"false\" restores the below-trigger popover, and coarse pointers or tight viewports fall back automatically. The shipped behavior opens the panel, moves the highlight, selects, syncs [data-slot=\"value\"] and [data-slot=\"input\"] on load, and emits change with the option value.",
  resizable:
    "Flex group with any number of .resizable-panel children separated by [data-slot=\"handle\"] separators. Panels use --panel-size as a relative weight; --panel-min and --panel-max set percentage limits. The shipped behavior redistributes only the two panels beside the active handle, normalizes the weights to percentages, moves 5 percent per arrow key, supports Home/End, keeps aria-valuenow/min/max and aria-controls in sync, restores the adjacent split on double click and dispatches change with every direct panel size after a real resize. Add a [data-slot=\"grip\"] span inside a handle for a visible grip. When a nested group sits directly inside an outer panel, each inner handle that meets the immediate outer handle forms a hidden two-axis corner: hovering it changes the cursor and dragging moves both splits, and a corner drag emits change for both groups. Give every separator an aria-label and a panel id when you want it referenced by aria-controls, and keep content padding on a child of the panel so the panel boxes follow the declared weights. Nested groups keep their own ratios and reset their surface. There is no collapse, pixel-size, persistence or imperative API.",
  sidebar:
    "Use a .sidebar-shell with data-collapsible=\"offcanvas|icon|none\", data-variant=\"sidebar|floating|inset\" and optional data-side=\"inline-end\"; the shell owns data-state=\"expanded|collapsed\". Place .sidebar and .sidebar-inset inside it. The panel uses header, section and footer; groups are nav[data-slot=\"group\"] with a heading or [data-slot=\"group-label\"] and an optional [data-slot=\"group-action\"], and ul[data-slot=\"menu\"] rows use [data-slot=\"menu-button\"] on a link, button or summary. Add one trailing [data-slot=\"menu-action\"] or [data-slot=\"menu-badge\"]; [data-slot=\"menu-sub\"] holds nested links and [data-slot=\"menu-skeleton\"] composes .skeleton. The shipped behavior toggles with [data-slot=\"sidebar-trigger\"] or [data-slot=\"sidebar-rail\"], syncs aria-expanded and aria-controls, sets inert on a collapsed offcanvas panel, persists in localStorage only when the shell has an id or data-storage-key, and binds Ctrl/Cmd+B to the focused shell or the only shell on the page. In collapsed icon mode, menu rows with class=\"tooltip\" and data-tooltip anchor their tooltip fixed to the row, outside the scrolling section; expanded rows hide it. The mobile composition remains a separate labelled sheet opened with data-open-dialog.",
  slider:
    "Root with [data-slot=\"control\"] containing [data-slot=\"track\"] > [data-slot=\"range\"] and one [data-slot=\"thumb\"][role=\"slider\"] per value. Thumbs carry aria-valuemin, aria-valuemax, aria-valuenow and an accessible name; data-step on the root sets the step (default 1), data-orientation=\"vertical\" turns the slider vertical, and aria-disabled=\"true\" on the root disables every thumb. The shipped behavior supports single and multiple ordered thumbs, pointer drag, track press, arrow keys, Shift+arrows, PageUp/PageDown, Home/End, RTL and emits change with detail.values. A visible readout is app code; listen for change. The Native Slider is a separate component for a native input[type=\"range\"].",
  "native-slider":
    ".native-slider is the native range root. Pair it with a label or aria-label; accent-color draws the filled track and thumb, and data-size sm/default/lg changes the hit area. The control is horizontal and has one thumb, so vertical, range and multiple-thumb sliders use the Slider component. A visible value readout is app code; set aria-valuetext when the displayed value carries a unit.",
  "hover-card":
    "The shipped hover-overlay behavior opens the panel on hover or focus, adds Escape dismissal and keeps aria-hidden in sync; the CSS hover/focus-within rules remain the no-JS fallback. Point the trigger at the panel with aria-describedby. This is a preview, not a disclosure: use popover for interactive content that needs explicit dismissal.",
  marker:
    "Use data-variant=\"separator\" for a divider and \"border\" for a trailing rule. The icon is decorative; put the status in the content text and use role=\"status\" for live updates.",
  menubar:
    "role=\"menubar\" with .menubar-item wrappers (role=\"none\"). Each trigger is role=\"menuitem\" with aria-haspopup=\"menu\" and aria-expanded; panels are [data-popover] with [role=\"menu\"] and checkable items put [data-slot=\"indicator\"] first. Nested submenus use a role=\"none\" wrapper inside the menu and data-side=\"inline-end\" panels. The shipped menu behavior keeps one top-level trigger in the tab order, provides roving focus, vertical arrow keys, ArrowLeft/ArrowRight switching between top-level menus while one is open, disabled-trigger skipping and hover switching; there is no built-in mobile layout.",
  "navigation-menu":
    "nav > ul > li. Triggers use aria-expanded and aria-controls; panels are [data-popover] with links. Link parts use [data-slot=\"icon\"], [data-slot=\"title\"] and [data-slot=\"description\"]. The trigger chevron rotates while expanded. The shipped menu behavior opens and closes panels and supports ArrowDown, Escape and Tab; there is no built-in mobile layout.",
  sheet:
    "Native <dialog> with one direct [data-slot=\"sheet-content\"] panel and semantic header/section/footer. data-side=\"inline-start|inline-end|block-start|block-end\" follows RTL and defaults to inline-end. Inline panels use 75vw below 40rem and --sheet-width above it; block panels size to content, while data-size=\"sm|lg\" caps them at 50vh or 90vh. --sheet-height customizes the block maximum. The shipped behavior opens with data-open-dialog=\"<id>\", closes with data-close-dialog and keeps the trigger's aria-haspopup, aria-controls and aria-expanded in sync. The footer is a stacked column; the section scrolls between fixed header and footer. Use [data-slot=\"close\"] on the corner button, either inside a native form[method=\"dialog\"] or as a direct behavior-backed button, and give icon-only controls an accessible label.",
  spinner:
    "The spinner is a span; add role=\"status\" and a .sr-only label for standalone use. data-size picks sm, default or lg. Motion slows under prefers-reduced-motion.",
  tabs:
    "The shipped behavior switches aria-selected, roving tabindex and the hidden attribute with automatic activation. CSS styles the visual states.",
  toggle:
    "Use a button with aria-pressed=\"true|false\". CSS styles aria-pressed, not a data-state alias. data-variant=\"outline\" and data-size=\"sm|lg\" are optional. Pair an icon with visible text; icon-only toggles need an aria-label and a decorative SVG with aria-hidden=\"true\".",
  "toggle-group":
    "Wrap toggles in role=\"group\" with an accessible label. Each toggle carries its own aria-pressed. Single-choice selection belongs to a radio group. Group data-variant and data-size apply to children without their own attribute; data-spacing=\"joined\" collapses the shared borders and rounds only the outer corners.",
  trace:
    "A native details disclosure. Put the line in summary with data-slot icon, title and status, and the detail in data-slot body. Use data-variant=\"error\" or \"success\" on status; aria-busy=\"true\" marks a running step. Nested traces compose inside the body.",
  tooltip:
    "Wrapper root around the trigger. Put data-tooltip on the wrapper for a text bubble, or a direct [data-slot=\"content\"] child with role=\"tooltip\" and an id, referenced by aria-describedby on the trigger; the child wins when both are present, and empty content does not open. The shipped hover-overlay behavior adds Escape dismissal and aria-hidden state for content children; the data-tooltip shorthand stays CSS-only and visual-only. Placement uses data-side (default top) and data-align (default center); the tail is always rendered. Rich content stays non-interactive and composes with kbd. Disabled triggers are pointer-only.",
  field:
    "Compose one control per .field: label, control, optional p description and a [role=\"alert\"] error. Mark the control aria-invalid=\"true\" to turn the whole field destructive. Use <fieldset class=\"fieldset\"> with a <legend> for related controls and data-slot=\"checkbox-group|radio-group\" for checkbox and radio rows; a label wrapping a .field becomes a selectable card. data-orientation=\"horizontal\" aligns a row and \"responsive\" switches inside a group container at 28rem. Divide sections with .field-separator and an hr.",
  table: "Use aria-selected=\"true\" on selectable rows. Checkbox cells accept a native input[type=\"checkbox\"] or role=\"checkbox\". A row containing an expanded trigger keeps the muted highlight.",
  input:
    "Pair every input with a label; a placeholder is not a label. Use native required and disabled states, aria-invalid=\"true\" for the invalid state and type=\"file\" for uploads; the native file-selector button is styled. Compose labels and descriptions with .field.",
  textarea:
    "Pair every textarea with a label; a placeholder is not a label. Use native required and disabled states and aria-invalid=\"true\" for the invalid state. Compose labels and descriptions with .field. The control grows with its content and resizes vertically by default.",
  toast:
    "Wrap toasts in an <ol class=\"toaster\" role=\"list\" aria-label=\"Notifications\"> and keep template[data-slot=\"toast-template\"] plus one data-toast-icon template per type inside it. The manager augments the ol with addToast, updateToast, closeToast and promiseToast; it clones the template and fills text or Node content without innerHTML. [data-slot=\"content\"] is the live region: role=\"status\" or role=\"alert\" and aria-atomic=\"true\"; it holds the icon, the title/description section, the action and the labelled close. data-open-toast remains for declarative hidden toasts and data-close-toast for authored actions. The behavior auto-dismisses after 5000ms (data-duration overrides it, 0 is persistent), stacks and expands the pile on hover/focus, pauses every timer while the stack is active and swipes to dismiss. Loading toasts are persistent. data-toast-limit caps the stack (3 by default, 0 disables); limited toasts stay mounted, inert and hidden until newer toasts close.",
  message:
    "A presentational row. Avatar, header, content and footer use data-slot; data-align=\"start|end\" controls the side. Compose the surface with bubble and give a message group an accessible name.",
  "message-scroller":
    "The viewport is the scroll container and needs tabindex=\"0\" and an accessible name. The shipped message-scroller behavior tracks whether the user is at the bottom, follows inserted messages, preserves position when they are not following, toggles [data-slot=\"jump\"] and dispatches change with following. It uses one scoped MutationObserver on [data-slot=\"content\"]; the jump button needs an accessible label.",
  "native-select":
    ".native-select is the native select root. Pair it with a label or aria-label; native required and disabled states need no JavaScript, and aria-invalid=\"true\" marks the invalid state. data-size=\"sm\" shrinks the control and optgroup groups options. The custom Select is a separate component with its own install.",
  switch:
    "Use input[type=\"checkbox\"] with role=\"switch\" and the .switch class. Compose rows with .field[data-orientation=\"horizontal\"] and a label; a label wrapping a .field becomes a selectable card. data-size=\"sm\" shrinks the control and aria-invalid=\"true\" marks it invalid. Native checked and disabled states need no JavaScript.",
  questionnaire:
    "A sequence of fieldset steps. The shipped questionnaire behavior owns [data-slot=\"previous\"] and [data-slot=\"next\"], step visibility, aria-current=\"step\", the native progress value/text, disabled end states and focus into the new step. Native radios, checkboxes and inputs hold the answers. Validation, completion and a final submit stay app-owned.",
  radio:
    "The .radio class is required. Use native checked/disabled and aria-invalid=\"true\". Compose rows with .field[data-orientation=\"horizontal\"] and a label; group them with role=\"radiogroup\", using [data-slot=\"radio-group\"] inside a .fieldset.",
  label: "Use .label or a native <label> inside .field. A label wrapping a .field becomes a selectable card.",
  empty:
    "Compose a header with an optional figure, an h2–h4 title and a p description, then a section for actions and a footer for secondary actions. A figure with a single SVG becomes the icon media box; use image, avatar or avatar-group markup for other media. Keep decorative icons and images out of the accessibility tree with aria-hidden or an empty alt. The dashed outline comes from the style layer.",
  item: "Uses figure/section/aside/header/footer structure.",
  kbd:
    "Use <kbd class=\"kbd\"> for each key and .kbd-group to join related keys. Pair the keys with a text label, or set aria-keyshortcuts on the control and mark decorative keys aria-hidden=\"true\". A trailing .kbd or .kbd-group aligns in a menu item, tooltips tint keys inside [data-slot=\"content\"] so they stay legible on the inverted surface, and a key at the end of a .btn can take data-icon=\"inline-end\".",
  skeleton: "Set width and height inline or with your own layout classes.",
  alert:
    "Add role=\"alert\" for messages that appear after load. Mark a decorative direct SVG icon aria-hidden=\"true\". The title accepts h2–h6, strong or [data-slot=\"title\"]; the description is a section or [data-slot=\"description\"], and footer holds the action. Custom colors come from overriding --card, --border and --muted-foreground.",
};

const usageNoteBy: Record<string, string> = {
  toast:
    "Each .toaster is augmented with addToast, updateToast, closeToast and promiseToast. The manager clones [data-slot=\"toast-template\"] and the matching data-toast-icon template, so keep both inside the ol; the Default example above shows the full template. Set data-toast-limit on the ol to change the stack cap (3 by default; 0 disables). Load /behaviors/index.js once per page before calling the methods."
};

const usageBy: Record<string, string> = {
  toast: `// Load /behaviors/index.js once per page before calling these methods.
const toaster = document.getElementById("toaster");

const id = toaster.addToast({
  type: "info",
  title: "Event created",
  description: "Sunday, December 3 at 9:00 AM",
  priority: "high",
  actionProps: {
    children: "Undo",
    onClick() {
      toaster.closeToast(id);
    },
  },
});

toaster.promiseToast(
  new Promise((resolve) => {
    setTimeout(() => resolve({ name: "Event" }), 2000);
  }),
  {
    loading: "Creating event…",
    success: (data) => \`\${data.name} created.\`,
    error: "Could not create event.",
  },
);`
};

const behaviorNoteBy: Record<string, string> = {
  "input-otp":
    "No behavior module. This is one native input with decorative cells; typing, paste, mobile one-time-code autofill and validation stay native. Per-digit focus and auto-advance are intentionally outside the contract.",
  "native-slider":
    "No behavior module. Native input[type=\"range\"] already provides pointer, keyboard and assistive-technology support; use the Slider component for a custom thumb, vertical orientation or multiple thumbs.",
  "scroll-area":
    "No behavior module. This is a native overflow container with native scrollbars and keyboard scrolling; size it and give it an accessible name."
};

export interface ComponentDoc {
  id: string;
  title: string;
  description: string;
  group: ComponentGroup;
  status: string;
  deps: string[];
  optional: string[];
  files: {
    path: string;
    target: string;
    role: string;
    layer: string;
  }[];
  examples: {
    title: string;
    html: string;
  }[];
  behaviors: {
    path: string;
    target: string;
    kind: string;
  }[];
  behaviorNote?: string;
  usageNote?: string;
  usage?: string;
  notes: string[];
}

export const components: ComponentDoc[] = registry.items
  .filter(
    (item) =>
      item.type === "component" &&
      (item.status === "stable" || item.status === "experimental")
  )
  .map((item) => ({
    id: item.name,
    title: item.title,
    description: item.description,
    group: groupBy[item.name] ?? "Surfaces",
    status: item.status,
    deps: item.registryDependencies ?? [],
    optional: item.optionalDependencies ?? [],
    files: item.files,
    examples: examples[item.name] ?? [],
    behaviors: item.behaviors ?? [],
    behaviorNote: behaviorNoteBy[item.name],
    usageNote: usageNoteBy[item.name],
    usage: usageBy[item.name],
    notes: notesBy[item.name] ? [notesBy[item.name]] : []
  }))
  .sort((a, b) => a.title.localeCompare(b.title));

export const stableComponents = components.filter(
  (component) => component.status === "stable"
);

export const experimentalComponents = components.filter(
  (component) => component.status === "experimental"
);

export const componentGroups: ComponentGroup[] = [
  "Forms",
  "Surfaces",
  "Overlays",
  "Disclosure",
  "Navigation",
  "Feedback",
  "Conversation"
];

export function getComponent(id: string): ComponentDoc | undefined {
  return components.find((component) => component.id === id);
}

export function componentsInGroup(group: ComponentGroup): ComponentDoc[] {
  return components.filter((component) => component.group === group);
}

export function stableComponentsInGroup(group: ComponentGroup): ComponentDoc[] {
  return stableComponents.filter((component) => component.group === group);
}
