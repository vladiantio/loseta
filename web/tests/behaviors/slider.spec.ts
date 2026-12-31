import { expect, test } from "@playwright/test";

function fixture(page: import("@playwright/test").Page, title: string) {
  return page.locator(
    `[data-fixture="slider"] [data-example="${title}"]`
  );
}

function thumb(root: import("@playwright/test").Locator, index = 0) {
  return root.locator(":scope > [data-slot='control'] > [data-slot='thumb']").nth(index);
}

function values(root: import("@playwright/test").Locator) {
  return root.evaluate((element) => {
    const thumbs = [
      ...element.querySelectorAll(
        ":scope > [data-slot='control'] > [data-slot='thumb']"
      )
    ];
    return thumbs.map((item) =>
      Number.parseFloat(item.getAttribute("aria-valuenow") ?? "")
    );
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/fixtures/behaviors");
});

test("slider drags, clicks the track and changes with the keyboard", async ({
  page
}) => {
  const root = fixture(page, "Default").locator("#demo-slider-default");
  const handle = thumb(root);
  const control = root.locator(":scope > [data-slot='control']");

  await expect(handle).toHaveAttribute("aria-valuenow", "75");
  await expect(handle).toHaveAttribute("aria-orientation", "horizontal");

  await root.evaluate((element) => {
    (window as any).__sliderChange = null;
    element.addEventListener("change", (event) => {
      if (event.target === element) {
        (window as any).__sliderChange = (event as CustomEvent).detail;
      }
    });
  });

  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  if (!box) throw new Error("missing slider thumb");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2);
  await page.mouse.up();

  const dragged = Number(await handle.getAttribute("aria-valuenow"));
  expect(dragged).toBeGreaterThan(75);
  const detail = await page.evaluate(() => (window as any).__sliderChange);
  expect(detail.values).toEqual([dragged]);
  await expect(handle).toBeFocused();

  await handle.press("ArrowLeft");
  await expect(handle).toHaveAttribute("aria-valuenow", String(dragged - 1));
  await handle.press("Home");
  await expect(handle).toHaveAttribute("aria-valuenow", "0");
  await handle.press("PageUp");
  await expect(handle).toHaveAttribute("aria-valuenow", "10");
  await handle.press("End");
  await expect(handle).toHaveAttribute("aria-valuenow", "100");
  await handle.press("ArrowDown");
  await expect(handle).toHaveAttribute("aria-valuenow", "99");

  const controlBox = await control.boundingBox();
  if (!controlBox) throw new Error("missing slider control");
  await control.click({
    position: { x: controlBox.width * 0.25, y: controlBox.height / 2 }
  });
  await expect(handle).toHaveAttribute("aria-valuenow", "25");
  const clicked = await page.evaluate(() => (window as any).__sliderChange);
  expect(clicked.values).toEqual([25]);
});

test("slider range and multiple thumbs stay ordered and never cross", async ({
  page
}) => {
  const range = fixture(page, "Range").locator("#demo-slider-range");
  const first = thumb(range, 0);
  const second = thumb(range, 1);

  await range.evaluate((element) => {
    element.addEventListener("change", (event) => {
      (window as any).__sliderRange = (event as CustomEvent).detail;
    });
  });

  await first.focus();
  await first.press("ArrowRight");
  await expect(first).toHaveAttribute("aria-valuenow", "30");
  await first.press("End");
  await expect(first).toHaveAttribute("aria-valuenow", "50");
  await expect(second).toHaveAttribute("aria-valuenow", "50");
  expect(await page.evaluate(() => (window as any).__sliderRange.values)).toEqual([
    50, 50
  ]);

  await second.focus();
  await second.press("ArrowRight");
  await expect(second).toHaveAttribute("aria-valuenow", "55");
  expect(await page.evaluate(() => (window as any).__sliderRange.values)).toEqual([
    50, 55
  ]);

  const multiple = fixture(page, "Multiple Thumbs").locator(
    "#demo-slider-multiple"
  );
  const middle = thumb(multiple, 1);
  const last = thumb(multiple, 2);
  await middle.focus();
  await middle.press("ArrowRight");
  await expect(middle).toHaveAttribute("aria-valuenow", "30");
  await middle.press("End");
  await expect(middle).toHaveAttribute("aria-valuenow", "70");
  await expect(last).toHaveAttribute("aria-valuenow", "70");
  await last.press("End");
  expect(await values(multiple)).toEqual([10, 70, 100]);
});

test("slider supports vertical orientation, RTL and decimals", async ({
  page
}) => {
  const vertical = fixture(page, "Vertical").locator("#demo-slider-vertical-1");
  const verticalThumb = thumb(vertical);
  await expect(verticalThumb).toHaveAttribute("aria-orientation", "vertical");
  await verticalThumb.focus();
  await verticalThumb.press("ArrowUp");
  await expect(verticalThumb).toHaveAttribute("aria-valuenow", "51");
  await verticalThumb.press("ArrowDown");
  await expect(verticalThumb).toHaveAttribute("aria-valuenow", "50");
  await verticalThumb.press("PageUp");
  await expect(verticalThumb).toHaveAttribute("aria-valuenow", "60");

  await verticalThumb.scrollIntoViewIfNeeded();
  const box = await verticalThumb.boundingBox();
  if (!box) throw new Error("missing vertical thumb");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 40);
  await page.mouse.up();
  expect(Number(await verticalThumb.getAttribute("aria-valuenow"))).toBeGreaterThan(
    60
  );

  const rtl = fixture(page, "Right-to-left").locator("#demo-slider-rtl");
  const rtlThumb = thumb(rtl);
  await expect(rtl).toHaveCSS("direction", "rtl");
  await rtlThumb.focus();
  await rtlThumb.press("ArrowLeft");
  await expect(rtlThumb).toHaveAttribute("aria-valuenow", "76");
  await rtlThumb.press("ArrowRight");
  await expect(rtlThumb).toHaveAttribute("aria-valuenow", "75");

  const controlled = fixture(page, "Controlled").locator(
    "#demo-slider-temperature"
  );
  const low = thumb(controlled, 0);
  await low.focus();
  await low.press("ArrowRight");
  await expect(low).toHaveAttribute("aria-valuenow", "0.4");
});

test("disabled slider ignores pointer and keyboard input", async ({ page }) => {
  const root = fixture(page, "Disabled").locator("#demo-slider-disabled");
  const handle = thumb(root);
  const control = root.locator(":scope > [data-slot='control']");

  await expect(root).toHaveAttribute("aria-disabled", "true");
  await expect(handle).toHaveAttribute("aria-disabled", "true");
  await expect(handle).toHaveAttribute("tabindex", "-1");
  await expect(control).toHaveCSS("opacity", "0.5");
  await expect(handle).toHaveCSS("pointer-events", "none");

  const box = await control.boundingBox();
  if (!box) throw new Error("missing disabled control");
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height / 2);
  await expect(handle).toHaveAttribute("aria-valuenow", "50");

  await handle.focus();
  await handle.press("ArrowRight");
  await expect(handle).toHaveAttribute("aria-valuenow", "50");
});
