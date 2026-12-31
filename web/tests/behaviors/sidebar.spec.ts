import { expect, test, type Page } from "@playwright/test";

function example(page: Page, title: string) {
  return page.locator(
    `[data-fixture="sidebar"] [data-example="${title}"]`
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/fixtures/behaviors");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("sidebar icon toggle syncs state, aria and localStorage", async ({
  page
}) => {
  const root = example(page, "Default");
  const shell = root.locator(".sidebar-shell");
  const panel = root.locator("#demo-sidebar-default-panel");
  const trigger = root.locator("[data-slot='sidebar-trigger']");
  const rail = root.locator("[data-slot='sidebar-rail']");

  await expect(shell).toHaveAttribute("data-state", "expanded");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute(
    "aria-controls",
    "demo-sidebar-default-panel"
  );
  await expect(panel).toHaveCSS("width", "256px");

  await trigger.click();
  await expect(shell).toHaveAttribute("data-state", "collapsed");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveCSS("width", "48px");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("loseta:sidebar:demo-sidebar-default")
    )
  ).toBe("collapsed");

  await rail.click();
  await expect(shell).toHaveAttribute("data-state", "expanded");
  await expect(panel).toHaveCSS("width", "256px");

  await page.reload();
  await expect(shell).toHaveAttribute("data-state", "expanded");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("loseta:sidebar:demo-sidebar-default")
    )
  ).toBe("expanded");
});

test("sidebar offcanvas toggle makes the panel inert and moves focus", async ({
  page
}) => {
  const root = example(page, "Floating");
  const shell = root.locator(".sidebar-shell");
  const panel = root.locator("#demo-sidebar-floating-panel");
  const trigger = root.locator("[data-slot='sidebar-trigger']");

  await expect(shell).toHaveAttribute("data-state", "expanded");
  await expect(panel).not.toHaveAttribute("inert", "");

  await trigger.click();
  await expect(shell).toHaveAttribute("data-state", "collapsed");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("inert", "");

  await trigger.click();
  await expect(shell).toHaveAttribute("data-state", "expanded");
  await expect(panel).not.toHaveAttribute("inert", "");

  await panel.getByRole("link", { name: "Playground" }).focus();
  await page.keyboard.press("Control+b");

  await expect(shell).toHaveAttribute("data-state", "collapsed");
  await expect(trigger).toBeFocused();
});

test("sidebar shortcut skips editable fields and collapsible=none", async ({
  page
}) => {
  const root = example(page, "Default");
  const shell = root.locator(".sidebar-shell");
  const trigger = root.locator("[data-slot='sidebar-trigger']");
  const search = root.getByLabel("Search navigation");

  await search.focus();
  await page.keyboard.press("Control+b");
  await expect(shell).toHaveAttribute("data-state", "expanded");

  await shell.evaluate((element) => {
    element.setAttribute("data-collapsible", "none");
  });
  await trigger.click();
  await expect(shell).toHaveAttribute("data-state", "expanded");
});

test("sidebar emits toggle with the next state", async ({ page }) => {
  const root = example(page, "Inset");
  const shell = root.locator(".sidebar-shell");
  const trigger = root.locator("[data-slot='sidebar-trigger']");

  await shell.evaluate((element) => {
    (window as Window & { __sidebarToggle?: unknown }).__sidebarToggle =
      undefined;
    element.addEventListener("toggle", (event) => {
      if (event.target === element) {
        (window as Window & { __sidebarToggle?: unknown }).__sidebarToggle = (
          event as CustomEvent
        ).detail;
      }
    });
  });

  await trigger.click();
  expect(await page.evaluate(() => (window as any).__sidebarToggle)).toEqual({
    open: false,
    state: "collapsed"
  });
});

test("sidebar icon mode reveals tooltips only while collapsed", async ({
  page
}) => {
  const root = example(page, "Icon");
  const shell = root.locator(".sidebar-shell");
  const panel = root.locator("#demo-sidebar-icon-panel");
  const trigger = root.locator("[data-slot='sidebar-trigger']");
  const link = panel.getByRole("link", { name: "Playground" });

  await expect(shell).toHaveAttribute("data-state", "collapsed");
  await expect(panel).toHaveCSS("width", "48px");

  await link.hover();
  await expect
    .poll(() =>
      link.evaluate(
        (element) => getComputedStyle(element, "::before").visibility
      )
    )
    .toBe("visible");

  const tooltip = await link.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    const panel = element.closest(".sidebar")!;
    const start =
      Number.parseFloat(style.left) +
      Number.parseFloat(style.marginInlineStart || "0");
    return {
      position: style.position,
      end: start + Number.parseFloat(style.width),
      panelEnd: panel.getBoundingClientRect().right
    };
  });
  expect(tooltip.position).toBe("fixed");
  expect(tooltip.end).toBeGreaterThan(tooltip.panelEnd);

  await trigger.click();
  await expect(shell).toHaveAttribute("data-state", "expanded");
  await link.hover();
  await expect
    .poll(() =>
      link.evaluate(
        (element) => getComputedStyle(element, "::before").content
      )
    )
    .toBe("none");
});
