import packageJson from "../../../../packages/loseta/package.json" with { type: "json" };
import type { Example } from "./types";
import {
  avatarImage,
  bot,
  building,
  chevronDown,
  close,
  creditCard,
  fileText,
  folder,
  grid,
  helpCircle,
  moreHorizontal,
  panelLeft,
  plus,
  search,
  settings,
  terminal,
  user
} from "./icons";

const version = packageJson.version;

const trigger = (panel: string, expanded: boolean) =>
  `<button type="button" class="btn" data-variant="ghost" data-size="icon-sm" data-slot="sidebar-trigger" aria-label="Toggle sidebar" aria-controls="${panel}" aria-expanded="${expanded}">${panelLeft}</button>`;

const row = ({
  icon,
  label,
  current = false,
  action = false,
  badge,
  tooltip = false
}: {
  icon: string;
  label: string;
  current?: boolean;
  action?: boolean;
  badge?: string;
  tooltip?: boolean;
}) => {
  const trailing = [
    action
      ? `<button type="button" data-slot="menu-action" aria-label="More actions for ${label}">${moreHorizontal}</button>`
      : "",
    badge ? `<span data-slot="menu-badge">${badge}</span>` : ""
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<li data-slot="menu-item">
  <a href="#" data-slot="menu-button"${current ? ' aria-current="page"' : ""}${
    tooltip
      ? ` class="tooltip" data-tooltip="${label}" data-side="inline-end"`
      : ""
  }>${icon}<span>${label}</span></a>${trailing ? `\n  ${trailing}` : ""}
</li>`;
};

const userFooter = `<footer>
  <ul data-slot="menu">
    <li data-slot="menu-item">
      <button type="button" data-slot="menu-button" data-size="lg">
        <span class="avatar" data-slot="icon" aria-hidden="true"><img src="${avatarImage}" alt=""></span>
        <span style="display: grid; text-align: start; line-height: 1.15">
          <span style="font-weight: 500">Ada Lovelace</span>
          <span style="font-size: var(--text-xs); color: var(--muted-foreground)">ada@example.com</span>
        </span>
        ${chevronDown}
      </button>
    </li>
  </ul>
</footer>`;

const workspaceButton = (id: string) => `<ul data-slot="menu">
  <li data-slot="menu-item">
    <button type="button" data-slot="menu-button" data-size="lg" id="${id}">
      ${building}
      <span style="display: grid; text-align: start; line-height: 1.15">
        <span style="font-weight: 500">Acme Inc</span>
        <span style="font-size: var(--text-xs); color: var(--muted-foreground)">Enterprise</span>
      </span>
      ${chevronDown}
    </button>
  </li>
</ul>`;

const searchField = (id: string) => `<form role="search" style="position: relative">
  <label class="sr-only" for="${id}">Search navigation</label>
  <input class="input" data-slot="input" id="${id}" type="search" placeholder="Search..." style="padding-inline-start: 2rem">
  <span aria-hidden="true" style="position: absolute; inset-block-start: 50%; inset-inline-start: 0.5rem; translate: 0 -50%; inline-size: 1rem; block-size: 1rem; opacity: 50%; pointer-events: none">${search}</span>
</form>`;

const insetContent = (panel: string, expanded: boolean, title = "Overview") =>
  `<main class="sidebar-inset">
  <header style="display: flex; align-items: center; gap: 0.75rem; min-block-size: 3rem; padding-inline: 1rem; border-block-end: 1px solid var(--border)">
    ${trigger(panel, expanded)}
    <span style="font-size: var(--text-sm); font-weight: 500">${title}</span>
  </header>
  <div style="display: grid; align-content: start; gap: 1rem; flex: 1 1 auto; padding: 1rem">
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem">
      <div style="block-size: 5rem; border-radius: var(--radius-lg); background-color: color-mix(in oklab, var(--muted) 50%, transparent)"></div>
      <div style="block-size: 5rem; border-radius: var(--radius-lg); background-color: color-mix(in oklab, var(--muted) 50%, transparent)"></div>
      <div style="block-size: 5rem; border-radius: var(--radius-lg); background-color: color-mix(in oklab, var(--muted) 50%, transparent)"></div>
    </div>
    <div style="min-block-size: 12rem; border-radius: var(--radius-lg); background-color: color-mix(in oklab, var(--muted) 50%, transparent)"></div>
  </div>
</main>`;

const shell = ({
  id,
  panel,
  height,
  expanded,
  variant,
  collapsible,
  sidebar,
  inset
}: {
  id: string;
  panel: string;
  height: string;
  expanded: boolean;
  variant?: "floating" | "inset";
  collapsible: "offcanvas" | "icon";
  sidebar: string;
  inset: string;
}) => `<div class="sidebar-shell" id="${id}" style="block-size: ${height}" data-collapsible="${collapsible}"${
  variant ? ` data-variant="${variant}"` : ""
} data-state="${expanded ? "expanded" : "collapsed"}">
  <aside class="sidebar" id="${panel}" aria-label="Application sidebar">
${sidebar}
    <button type="button" data-slot="sidebar-rail" aria-label="Toggle sidebar" tabindex="-1"></button>
  </aside>
${inset}
</div>`;

export const sidebarExamples: Example[] = [
  {
    title: "Default",
    html: shell({
      id: "demo-sidebar-default",
      panel: "demo-sidebar-default-panel",
      height: "36rem",
      expanded: true,
      collapsible: "icon",
      sidebar: `    <header>
      ${workspaceButton("demo-sidebar-default-workspace")}
      ${searchField("demo-sidebar-default-search")}
    </header>
    <section>
      <nav data-slot="group" aria-labelledby="demo-sidebar-default-platform">
        <header>
          <h3 data-slot="group-label" id="demo-sidebar-default-platform">Platform</h3>
        </header>
        <ul data-slot="menu">
          ${row({ icon: terminal, label: "Playground", current: true })}
          ${row({ icon: bot, label: "Models" })}
          ${row({ icon: fileText, label: "Documentation" })}
          ${row({ icon: settings, label: "Settings" })}
        </ul>
      </nav>
      <hr class="separator" data-slot="separator">
      <nav data-slot="group" aria-labelledby="demo-sidebar-default-projects">
        <header>
          <h3 data-slot="group-label" id="demo-sidebar-default-projects">Projects</h3>
          <button type="button" data-slot="group-action" aria-label="Add project">${plus}</button>
        </header>
        <ul data-slot="menu">
          ${row({ icon: folder, label: "Design Engineering" })}
          ${row({ icon: folder, label: "Sales &amp; Marketing" })}
          ${row({ icon: folder, label: "Travel" })}
        </ul>
      </nav>
    </section>
    ${userFooter}`,
      inset: insetContent("demo-sidebar-default-panel", true)
    })
  },
  {
    title: "Header",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <header>
    ${workspaceButton("demo-sidebar-header-workspace")}
    ${searchField("demo-sidebar-header-search")}
  </header>
  <section>
    <nav data-slot="group" aria-label="Application">
      <ul data-slot="menu">
        ${row({ icon: terminal, label: "Playground", current: true })}
        ${row({ icon: bot, label: "Models" })}
        ${row({ icon: settings, label: "Settings" })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Footer",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Acme Inc</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-label="Account">
      <ul data-slot="menu">
        ${row({ icon: grid, label: "Overview" })}
        ${row({ icon: user, label: "Members" })}
        ${row({ icon: creditCard, label: "Billing" })}
        ${row({ icon: settings, label: "Settings" })}
      </ul>
    </nav>
  </section>
  ${userFooter}
</aside>`
  },
  {
    title: "Group",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 24rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Acme Inc</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-labelledby="demo-sidebar-group-platform">
      <header><h3 data-slot="group-label" id="demo-sidebar-group-platform">Platform</h3></header>
      <ul data-slot="menu">
        ${row({ icon: terminal, label: "Playground", current: true })}
        ${row({ icon: bot, label: "Models" })}
        ${row({ icon: fileText, label: "Documentation" })}
        ${row({ icon: settings, label: "Settings" })}
      </ul>
    </nav>
    <nav data-slot="group" aria-labelledby="demo-sidebar-group-projects">
      <header><h3 data-slot="group-label" id="demo-sidebar-group-projects">Projects</h3></header>
      <ul data-slot="menu">
        ${row({ icon: folder, label: "Design Engineering" })}
        ${row({ icon: folder, label: "Sales &amp; Marketing" })}
        ${row({ icon: folder, label: "Travel" })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Group Action",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Acme Inc</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-labelledby="demo-sidebar-group-action-projects">
      <header>
        <h3 data-slot="group-label" id="demo-sidebar-group-action-projects">Projects</h3>
        <button type="button" data-slot="group-action" aria-label="Add project">${plus}</button>
      </header>
      <ul data-slot="menu">
        ${row({ icon: folder, label: "Design Engineering", current: true })}
        ${row({ icon: folder, label: "Sales &amp; Marketing" })}
        ${row({ icon: folder, label: "Travel" })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Menu",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <section>
    <nav data-slot="group" aria-label="Application">
      <ul data-slot="menu">
        ${row({ icon: terminal, label: "Playground", current: true })}
        ${row({ icon: bot, label: "Models" })}
        ${row({ icon: fileText, label: "Documentation" })}
        ${row({ icon: settings, label: "Settings" })}
        ${row({ icon: helpCircle, label: "Support" })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Menu Action",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <section>
    <nav data-slot="group" aria-labelledby="demo-sidebar-menu-action-projects">
      <header><h3 data-slot="group-label" id="demo-sidebar-menu-action-projects">Projects</h3></header>
      <ul data-slot="menu">
        ${row({ icon: folder, label: "Design Engineering", current: true, action: true })}
        ${row({ icon: folder, label: "Sales &amp; Marketing", action: true })}
        ${row({ icon: folder, label: "Travel", action: true })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Menu Collapsible",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 26rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Documentation</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-label="Documentation">
      <ul data-slot="menu">
        <li data-slot="menu-item"><a href="#" data-slot="menu-button">${fileText}<span>Getting started</span></a></li>
        <li data-slot="menu-item">
          <details class="collapsible" open>
            <summary data-slot="menu-button">${terminal}<span>Build your application</span>${chevronDown}</summary>
            <ul data-slot="menu-sub">
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Routing</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button" aria-current="page">Data fetching</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Rendering</a></li>
            </ul>
          </details>
        </li>
        <li data-slot="menu-item">
          <details class="collapsible">
            <summary data-slot="menu-button">${fileText}<span>API reference</span>${chevronDown}</summary>
            <ul data-slot="menu-sub">
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Components</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">File conventions</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Functions</a></li>
            </ul>
          </details>
        </li>
        <li data-slot="menu-item"><a href="#" data-slot="menu-button">${grid}<span>Architecture</span></a></li>
      </ul>
    </nav>
  </section>
  ${userFooter}
</aside>`
  },
  {
    title: "Menu Sub",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 24rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${fileText}<span style="font-weight: 500">Documentation</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-label="Documentation">
      <ul data-slot="menu">
        <li data-slot="menu-item">
          <a href="#" data-slot="menu-button">${terminal}<span>Getting started</span></a>
          <ul data-slot="menu-sub">
            <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Installation</a></li>
            <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Project structure</a></li>
          </ul>
        </li>
        <li data-slot="menu-item">
          <a href="#" data-slot="menu-button">${fileText}<span>Build your application</span></a>
          <ul data-slot="menu-sub">
            <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Routing</a></li>
            <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button" aria-current="page">Data fetching</a></li>
            <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">Rendering</a></li>
          </ul>
        </li>
        <li data-slot="menu-item"><a href="#" data-slot="menu-button">${grid}<span>Architecture</span></a></li>
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Menu Badge",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 22rem">
  <section>
    <nav data-slot="group" aria-labelledby="demo-sidebar-menu-badge-projects">
      <header><h3 data-slot="group-label" id="demo-sidebar-menu-badge-projects">Projects</h3></header>
      <ul data-slot="menu">
        ${row({ icon: folder, label: "Design Engineering", current: true, badge: "24" })}
        ${row({ icon: folder, label: "Sales &amp; Marketing", badge: "12" })}
        ${row({ icon: folder, label: "Travel", badge: "3" })}
        ${row({ icon: folder, label: "Support", badge: "21" })}
      </ul>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Group Collapsible",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 26rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Acme Inc</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-label="Platform">
      <details class="collapsible" open>
        <summary data-slot="group-label">Platform ${chevronDown}</summary>
        <ul data-slot="menu">
          ${row({ icon: terminal, label: "Playground", current: true })}
          ${row({ icon: bot, label: "Models" })}
          ${row({ icon: fileText, label: "Documentation" })}
        </ul>
      </details>
    </nav>
    <nav data-slot="group" aria-label="Projects">
      <details class="collapsible">
        <summary data-slot="group-label">Projects ${chevronDown}</summary>
        <ul data-slot="menu">
          ${row({ icon: folder, label: "Design Engineering" })}
          ${row({ icon: folder, label: "Sales &amp; Marketing" })}
          ${row({ icon: folder, label: "Travel" })}
        </ul>
      </details>
    </nav>
  </section>
</aside>`
  },
  {
    title: "Icon",
    html: shell({
      id: "demo-sidebar-icon",
      panel: "demo-sidebar-icon-panel",
      height: "26rem",
      expanded: false,
      collapsible: "icon",
      sidebar: `    <header>
      ${workspaceButton("demo-sidebar-icon-workspace")}
    </header>
    <section>
      <nav data-slot="group" aria-labelledby="demo-sidebar-icon-platform">
        <header><h3 data-slot="group-label" id="demo-sidebar-icon-platform">Platform</h3></header>
        <ul data-slot="menu">
          ${row({ icon: terminal, label: "Playground", current: true, tooltip: true })}
          ${row({ icon: bot, label: "Models", tooltip: true })}
          ${row({ icon: fileText, label: "Documentation", tooltip: true })}
          ${row({ icon: settings, label: "Settings", tooltip: true })}
        </ul>
      </nav>
      <nav data-slot="group" aria-labelledby="demo-sidebar-icon-projects">
        <header><h3 data-slot="group-label" id="demo-sidebar-icon-projects">Projects</h3></header>
        <ul data-slot="menu">
          ${row({ icon: folder, label: "Design Engineering", tooltip: true })}
          ${row({ icon: folder, label: "Sales &amp; Marketing", tooltip: true })}
          ${row({ icon: folder, label: "Travel", tooltip: true })}
        </ul>
      </nav>
    </section>
    ${userFooter}`,
      inset: insetContent("demo-sidebar-icon-panel", false)
    })
  },
  {
    title: "Floating",
    html: shell({
      id: "demo-sidebar-floating",
      panel: "demo-sidebar-floating-panel",
      height: "28rem",
      expanded: true,
      variant: "floating",
      collapsible: "offcanvas",
      sidebar: `    <header>
      ${workspaceButton("demo-sidebar-floating-workspace")}
    </header>
    <section>
      <nav data-slot="group" aria-label="Application">
        <ul data-slot="menu">
          ${row({ icon: terminal, label: "Playground", current: true })}
          ${row({ icon: bot, label: "Models" })}
          ${row({ icon: fileText, label: "Documentation" })}
          ${row({ icon: settings, label: "Settings" })}
        </ul>
      </nav>
    </section>
    ${userFooter}`,
      inset: insetContent("demo-sidebar-floating-panel", true)
    })
  },
  {
    title: "Inset",
    html: shell({
      id: "demo-sidebar-inset",
      panel: "demo-sidebar-inset-panel",
      height: "28rem",
      expanded: true,
      variant: "inset",
      collapsible: "offcanvas",
      sidebar: `    <header>
      ${workspaceButton("demo-sidebar-inset-workspace")}
    </header>
    <section>
      <nav data-slot="group" aria-label="Application">
        <ul data-slot="menu">
          ${row({ icon: grid, label: "Dashboard", current: true })}
          ${row({ icon: terminal, label: "Analytics" })}
          ${row({ icon: user, label: "Customers" })}
          ${row({ icon: settings, label: "Settings" })}
        </ul>
      </nav>
    </section>
    ${userFooter}`,
      inset: insetContent("demo-sidebar-inset-panel", true)
    })
  },
  {
    title: "Mobile",
    html: `<button type="button" class="btn" data-variant="outline" data-open-dialog="demo-sidebar-mobile" aria-haspopup="dialog" aria-controls="demo-sidebar-mobile" aria-expanded="false">
  Open navigation
</button>

<dialog class="sheet" id="demo-sidebar-mobile" data-side="inline-start" data-size="sm" style="--sheet-width: var(--sidebar-mobile-width)" aria-labelledby="demo-sidebar-mobile-brand">
  <div data-slot="sheet-content">
    <aside class="sidebar" aria-label="Mobile navigation" style="inline-size: 100%; border-inline-end-width: 0">
      <header>
        <h3 data-slot="brand" id="demo-sidebar-mobile-brand">Acme Inc</h3>
        <form method="dialog" style="margin-inline-start: auto">
          <button type="submit" class="btn" data-variant="ghost" data-size="icon-sm" data-slot="close" aria-label="Close navigation">${close}</button>
        </form>
      </header>
      <section>
        <nav data-slot="group" aria-label="Application">
          <ul data-slot="menu">
            ${row({ icon: terminal, label: "Playground", current: true })}
            ${row({ icon: bot, label: "Models" })}
            ${row({ icon: fileText, label: "Documentation" })}
            ${row({ icon: settings, label: "Settings" })}
          </ul>
        </nav>
      </section>
      <footer><span>v${version}</span></footer>
    </aside>
  </div>
</dialog>`
  },
  {
    title: "Right-to-left",
    html: `<aside class="sidebar" dir="rtl" lang="ar" aria-label="الشريط الجانبي" style="block-size: 26rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">شركة أكمي</span></a>
      </li>
    </ul>
  </header>
  <section>
    <nav data-slot="group" aria-labelledby="demo-sidebar-rtl-platform">
      <header>
        <h3 data-slot="group-label" id="demo-sidebar-rtl-platform">المنصة</h3>
        <button type="button" data-slot="group-action" aria-label="إضافة مشروع">${plus}</button>
      </header>
      <ul data-slot="menu">
        ${row({ icon: terminal, label: "ملعب", current: true })}
        ${row({ icon: bot, label: "النماذج" })}
        <li data-slot="menu-item">
          <details class="collapsible" open>
            <summary data-slot="menu-button">${fileText}<span>التوثيق</span>${chevronDown}</summary>
            <ul data-slot="menu-sub">
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">مقدمة</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">ابدأ</a></li>
              <li data-slot="menu-sub-item"><a href="#" data-slot="menu-sub-button">الدروس</a></li>
            </ul>
          </details>
        </li>
        ${row({ icon: folder, label: "هندسة التصميم", badge: "٣" })}
      </ul>
    </nav>
  </section>
  <footer><span>الإصدار ${version}</span></footer>
</aside>`
  },
  {
    title: "Scrollable content",
    html: `<aside class="sidebar" aria-label="Sidebar" style="block-size: 16rem">
  <header>
    <ul data-slot="menu">
      <li data-slot="menu-item">
        <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Components</span></a>
      </li>
    </ul>
  </header>
  <section tabindex="0" aria-label="Component navigation">
    <nav data-slot="group" aria-label="Components">
      <ul data-slot="menu">
        ${[
          "Alert",
          "Avatar",
          "Badge",
          "Button",
          "Card",
          "Checkbox",
          "Dialog",
          "Field",
          "Input",
          "Progress",
          "Select",
          "Sidebar",
          "Table",
          "Tabs",
          "Textarea",
          "Toast"
        ]
          .map(
            (label, index) =>
              `<li data-slot="menu-item"><a href="#" data-slot="menu-button"${
                index === 0 ? ' aria-current="page"' : ""
              }><span>${label}</span></a></li>`
          )
          .join("\n        ")}
      </ul>
    </nav>
  </section>
  <footer><span>16 components</span></footer>
</aside>`
  }
];
