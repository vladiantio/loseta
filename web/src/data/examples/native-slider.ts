import type { Example } from "./types";
import { volumeHigh, volumeLow } from "./icons";

export const nativeSliderExamples: Example[] = [
    {
      title: "Default",
      html: `<input class="native-slider" type="range" min="0" max="100" value="60" aria-label="Volume">`
    },
    {
      title: "With label and value",
      html: `<div class="field" style="max-width: 24rem">
  <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 1rem">
    <label class="label" for="demo-native-slider-temperature">Temperature</label>
    <output for="demo-native-slider-temperature" style="color: var(--muted-foreground); font-variant-numeric: tabular-nums">21°C</output>
  </div>
  <input class="native-slider" type="range" id="demo-native-slider-temperature" min="0" max="40" value="21">
  <p>Set the target temperature for this room.</p>
</div>`
    },
    {
      title: "Step interval",
      html: `<div class="field" style="max-width: 24rem">
  <label class="label" for="demo-native-slider-step">Opacity</label>
  <input class="native-slider" type="range" id="demo-native-slider-step" min="0" max="100" step="10" value="40">
  <p>Changes in increments of 10.</p>
</div>`
    },
    {
      title: "With icons",
      html: `<div style="display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.75rem; inline-size: 100%; max-width: 24rem; color: var(--muted-foreground)">
  ${volumeLow}
  <input class="native-slider" type="range" min="0" max="100" value="60" aria-label="Volume">
  ${volumeHigh}
</div>`
    },
    {
      title: "Sizes",
      html: `<div style="display: grid; gap: 0.75rem; inline-size: 100%; max-width: 24rem">
  <div class="field">
    <label class="label" for="demo-native-slider-sm">Small</label>
    <input class="native-slider" data-size="sm" type="range" id="demo-native-slider-sm" min="0" max="100" value="30">
  </div>
  <div class="field">
    <label class="label" for="demo-native-slider-default">Default</label>
    <input class="native-slider" type="range" id="demo-native-slider-default" min="0" max="100" value="60">
  </div>
  <div class="field">
    <label class="label" for="demo-native-slider-lg">Large</label>
    <input class="native-slider" data-size="lg" type="range" id="demo-native-slider-lg" min="0" max="100" value="70">
  </div>
</div>`
    },
    {
      title: "Disabled",
      html: `<div class="field" style="max-width: 24rem">
  <label class="label" for="demo-native-slider-disabled">Volume</label>
  <input class="native-slider" type="range" id="demo-native-slider-disabled" min="0" max="100" value="50" disabled>
  <p>Disabled sliders keep their value but cannot be changed.</p>
</div>`
    },
    {
      title: "Right-to-left",
      html: `<div class="field" dir="rtl" lang="ar" style="max-width: 24rem">
  <label class="label" for="demo-native-slider-rtl">مستوى الصوت</label>
  <input class="native-slider" type="range" id="demo-native-slider-rtl" min="0" max="100" value="60">
  <p>يمتلئ المسار من اليمين إلى اليسار.</p>
</div>`
    }
];
