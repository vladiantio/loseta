import {
  avatarImage,
  building,
  chevronDown,
  folder,
  grid,
  helpCircle,
  settings,
  terminal,
  user
} from "../examples/icons";

export const sidebar01Html = `<div style="inline-size: 100%; min-inline-size: 0; min-block-size: 40rem; display: grid; place-items: center; padding: 1rem">
  <aside class="sidebar" aria-label="Workspace navigation" style="inline-size: min(100%, 18rem); block-size: 34rem">
    <header>
      <ul data-slot="menu">
        <li data-slot="menu-item">
          <a href="#" data-slot="menu-button" data-size="lg">${building}<span style="font-weight: 500">Northstar</span></a>
        </li>
      </ul>
    </header>
    <section>
      <nav data-slot="group" aria-label="Application">
        <ul data-slot="menu">
          <li data-slot="menu-item"><a href="#" data-slot="menu-button" aria-current="page">${grid}<span>Overview</span></a></li>
          <li data-slot="menu-item"><a href="#" data-slot="menu-button">${terminal}<span>Analytics</span></a></li>
          <li data-slot="menu-item"><a href="#" data-slot="menu-button">${user}<span>Customers</span></a></li>
          <li data-slot="menu-item"><a href="#" data-slot="menu-button">${settings}<span>Settings</span></a></li>
        </ul>
      </nav>

      <nav data-slot="group" aria-label="Projects">
        <details class="collapsible" open>
          <summary data-slot="group-label">Projects ${chevronDown}</summary>
          <ul data-slot="menu">
            <li data-slot="menu-item"><a href="#" data-slot="menu-button">${folder}<span>Design engineering</span></a></li>
            <li data-slot="menu-item"><a href="#" data-slot="menu-button">${folder}<span>Sales &amp; marketing</span></a></li>
            <li data-slot="menu-item"><a href="#" data-slot="menu-button">${folder}<span>Customer support</span></a></li>
          </ul>
        </details>
      </nav>

      <nav data-slot="group" aria-label="Support resources">
        <details class="collapsible">
          <summary data-slot="group-label">Support ${chevronDown}</summary>
          <ul data-slot="menu">
            <li data-slot="menu-item"><a href="#" data-slot="menu-button">${helpCircle}<span>Help center</span></a></li>
            <li data-slot="menu-item"><a href="#" data-slot="menu-button">${settings}<span>Workspace settings</span></a></li>
          </ul>
        </details>
      </nav>
    </section>

    <footer>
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
    </footer>
  </aside>
</div>`;
