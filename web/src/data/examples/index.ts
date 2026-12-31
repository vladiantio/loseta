import type { Example } from "./types";
import { alertExamples } from "./alert";
import { alertDialogExamples } from "./alert-dialog";
import { badgeExamples } from "./badge";
import { buttonExamples } from "./button";
import { buttonGroupExamples } from "./button-group";
import { cardExamples } from "./card";
import { checkboxExamples } from "./checkbox";
import { codeBlockExamples } from "./code-block";
import { dialogExamples } from "./dialog";
import { dropdownMenuExamples } from "./dropdown-menu";
import { emptyExamples } from "./empty";
import { fieldExamples } from "./field";
import { inputExamples } from "./input";
import { itemExamples } from "./item";
import { kbdExamples } from "./kbd";
import { labelExamples } from "./label";
import { nativeSelectExamples } from "./native-select";
import { sliderExamples } from "./slider";
import { popoverExamples } from "./popover";
import { radioExamples } from "./radio";
import { skeletonExamples } from "./skeleton";
import { switchExamples } from "./switch";
import { tableExamples } from "./table";
import { tabsExamples } from "./tabs";
import { textareaExamples } from "./textarea";
import { tooltipExamples } from "./tooltip";
import { accordionExamples } from "./accordion";
import { aspectRatioExamples } from "./aspect-ratio";
import { avatarExamples } from "./avatar";
import { breadcrumbExamples } from "./breadcrumb";
import { paginationExamples } from "./pagination";
import { progressExamples } from "./progress";
import { separatorExamples } from "./separator";
import { spinnerExamples } from "./spinner";
import { toggleExamples } from "./toggle";
import { toggleGroupExamples } from "./toggle-group";
import { contextMenuExamples } from "./context-menu";
import { drawerExamples } from "./drawer";
import { hoverCardExamples } from "./hover-card";
import { menubarExamples } from "./menubar";
import { navigationMenuExamples } from "./navigation-menu";
import { sheetExamples } from "./sheet";
import { collapsibleExamples } from "./collapsible";
import { inputGroupExamples } from "./input-group";
import { inputOtpExamples } from "./input-otp";
import { scrollAreaExamples } from "./scroll-area";
import { nativeSliderExamples } from "./native-slider";
import { selectExamples } from "./select";
import { comboboxExamples } from "./combobox";
import { commandExamples } from "./command";
import { calendarExamples } from "./calendar";
import { carouselExamples } from "./carousel";
import { chartExamples } from "./chart";
import { resizableExamples } from "./resizable";
import { sidebarExamples } from "./sidebar";
import { toastExamples } from "./toast";
import { messageExamples } from "./message";
import { bubbleExamples } from "./bubble";
import { markerExamples } from "./marker";
import { attachmentExamples } from "./attachment";
import { questionnaireExamples } from "./questionnaire";
import { traceExamples } from "./trace";
import { messageScrollerExamples } from "./message-scroller";

export type { Example } from "./types";

export const examples: Record<string, Example[]> = {
  alert: alertExamples,
  "alert-dialog": alertDialogExamples,
  badge: badgeExamples,
  button: buttonExamples,
  "button-group": buttonGroupExamples,
  card: cardExamples,
  checkbox: checkboxExamples,
  "code-block": codeBlockExamples,
  dialog: dialogExamples,
  "dropdown-menu": dropdownMenuExamples,
  empty: emptyExamples,
  field: fieldExamples,
  input: inputExamples,
  item: itemExamples,
  kbd: kbdExamples,
  label: labelExamples,
  "native-select": nativeSelectExamples,
  popover: popoverExamples,
  radio: radioExamples,
  skeleton: skeletonExamples,
  switch: switchExamples,
  table: tableExamples,
  tabs: tabsExamples,
  textarea: textareaExamples,
  tooltip: tooltipExamples,
  accordion: accordionExamples,
  "aspect-ratio": aspectRatioExamples,
  avatar: avatarExamples,
  breadcrumb: breadcrumbExamples,
  pagination: paginationExamples,
  progress: progressExamples,
  separator: separatorExamples,
  spinner: spinnerExamples,
  toggle: toggleExamples,
  "toggle-group": toggleGroupExamples,
  "context-menu": contextMenuExamples,
  drawer: drawerExamples,
  "hover-card": hoverCardExamples,
  menubar: menubarExamples,
  "navigation-menu": navigationMenuExamples,
  sheet: sheetExamples,
  collapsible: collapsibleExamples,
  "input-group": inputGroupExamples,
  "input-otp": inputOtpExamples,
  "scroll-area": scrollAreaExamples,
  "native-slider": nativeSliderExamples,
  slider: sliderExamples,
  select: selectExamples,
  combobox: comboboxExamples,
  command: commandExamples,
  calendar: calendarExamples,
  carousel: carouselExamples,
  chart: chartExamples,
  resizable: resizableExamples,
  sidebar: sidebarExamples,
  toast: toastExamples,
  message: messageExamples,
  bubble: bubbleExamples,
  marker: markerExamples,
  attachment: attachmentExamples,
  questionnaire: questionnaireExamples,
  trace: traceExamples,
  "message-scroller": messageScrollerExamples,
};
