import type { Example } from "./types";

export const sliderExamples: Example[] = [
    {
      title: "Default",
      html: `<div class="slider" id="demo-slider-default" data-step="1" style="margin-inline: auto; max-width: 20rem">
  <div data-slot="control">
    <div data-slot="track">
      <div data-slot="range"></div>
    </div>
    <div data-slot="thumb" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="75" tabindex="0"></div>
  </div>
</div>`
    },
    {
      title: "Range",
      html: `<div class="slider" id="demo-slider-range" data-step="5" style="margin-inline: auto; max-width: 20rem">
  <div data-slot="control">
    <div data-slot="track">
      <div data-slot="range"></div>
    </div>
    <div data-slot="thumb" role="slider" aria-label="Minimum" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25" tabindex="0"></div>
    <div data-slot="thumb" role="slider" aria-label="Maximum" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="0"></div>
  </div>
</div>`
    },
    {
      title: "Multiple Thumbs",
      html: `<div class="slider" id="demo-slider-multiple" data-step="10" style="margin-inline: auto; max-width: 20rem">
  <div data-slot="control">
    <div data-slot="track">
      <div data-slot="range"></div>
    </div>
    <div data-slot="thumb" role="slider" aria-label="Minimum" aria-valuemin="0" aria-valuemax="100" aria-valuenow="10" tabindex="0"></div>
    <div data-slot="thumb" role="slider" aria-label="Middle" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20" tabindex="0"></div>
    <div data-slot="thumb" role="slider" aria-label="Maximum" aria-valuemin="0" aria-valuemax="100" aria-valuenow="70" tabindex="0"></div>
  </div>
</div>`
    },
    {
      title: "Vertical",
      html: `<div style="display: flex; align-items: center; justify-content: center; gap: 1.5rem; margin-inline: auto; max-width: 20rem">
  <div class="slider" id="demo-slider-vertical-1" data-orientation="vertical" data-step="1" style="block-size: 10rem">
    <div data-slot="control">
      <div data-slot="track">
        <div data-slot="range"></div>
      </div>
      <div data-slot="thumb" role="slider" aria-label="Volume" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="0"></div>
    </div>
  </div>
  <div class="slider" id="demo-slider-vertical-2" data-orientation="vertical" data-step="1" style="block-size: 10rem">
    <div data-slot="control">
      <div data-slot="track">
        <div data-slot="range"></div>
      </div>
      <div data-slot="thumb" role="slider" aria-label="Brightness" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25" tabindex="0"></div>
    </div>
  </div>
</div>`
    },
    {
      title: "Controlled",
      html: `<div data-demo-slider style="display: grid; gap: 0.75rem; margin-inline: auto; max-width: 20rem; width: 100%">
  <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem">
    <span class="label">Temperature</span>
    <span data-demo-slider-values style="color: var(--muted-foreground); font-size: var(--text-sm); font-variant-numeric: tabular-nums">0.3, 0.7</span>
  </div>
  <div class="slider" id="demo-slider-temperature" data-step="0.1">
    <div data-slot="control">
      <div data-slot="track">
        <div data-slot="range"></div>
      </div>
      <div data-slot="thumb" role="slider" aria-label="Minimum temperature" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0.3" tabindex="0"></div>
      <div data-slot="thumb" role="slider" aria-label="Maximum temperature" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0.7" tabindex="0"></div>
    </div>
  </div>
</div>`
    },
    {
      title: "Disabled",
      html: `<div class="slider" id="demo-slider-disabled" aria-disabled="true" data-step="1" style="margin-inline: auto; max-width: 20rem">
  <div data-slot="control">
    <div data-slot="track">
      <div data-slot="range"></div>
    </div>
    <div data-slot="thumb" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="-1"></div>
  </div>
</div>`
    },
    {
      title: "Right-to-left",
      html: `<div class="slider" id="demo-slider-rtl" dir="rtl" lang="ar" data-step="1" style="margin-inline: auto; max-width: 20rem">
  <div data-slot="control">
    <div data-slot="track">
      <div data-slot="range"></div>
    </div>
    <div data-slot="thumb" role="slider" aria-label="مستوى الصوت" aria-valuemin="0" aria-valuemax="100" aria-valuenow="75" tabindex="0"></div>
  </div>
</div>`
    }
];
