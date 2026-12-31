# CLI Reference

Requires Node 22+. Use `npx loseta@latest`, `pnpm dlx loseta@latest`, or `bunx --bun loseta@latest` based on the project's package manager. Examples below use `npx loseta@latest`.

## Commands

| Command | Purpose |
| --- | --- |
| `loseta info [--json]` | Read the local project configuration, paths, installed items, behaviors and links without network access. |
| `loseta init` | Create `loseta.json`, install the foundation files and generate `index.css`. |
| `loseta add <items...>` | Install components or primitives as merged CSS files plus dependencies and behavior modules. |
| `loseta add <url>` | Install one public item payload from a URL. |
| `loseta add all` | Install every stable component. |
| `loseta add <item> --html` | Install the item and print its example markup. |
| `loseta add <item> --dry-run` | Preview the install plan without writing or prompting. |
| `loseta add <item> --diff[=<path>]` | Show a unified diff of the install. Implies `--dry-run`. |
| `loseta add <item> --view[=<path>]` | Show final file contents. Implies `--dry-run`. |
| `loseta add <item> --no-behavior` | Keep the CSS-only install for that run. |
| `loseta add <item> --behavior` | Backfill missing behavior modules for installed items. |
| `loseta add <item> --experimental` | Install a Nova-only experimental component outside the v1 contract. |
| `loseta style <name>` | Replace the marked style region of installed merged files. |
| `loseta list` | List stable components. |
| `loseta list --json` | Print catalog item metadata as JSON. |
| `loseta list --experimental` | Include experimental components. |
| `loseta list --all` | Include experimental, primitive and foundation items. |

## `loseta info [--json]`

`info` is a read-only local command. It reads `loseta.json` and `.loseta/manifest.json` and never contacts the registry. It accepts only `--json`; there is no `--cwd`, `--registry` or cache flag.

`loseta info --json` prints exactly one JSON document to stdout:

```json
{
  "config": {
    "style": "nova",
    "cssDir": "src/styles/loseta",
    "behaviorDir": "behaviors",
    "entrypoint": "src/styles/global.css",
    "registry": "https://loseta.vladiantio.com/r"
  },
  "paths": {
    "cwd": "/abs/project",
    "config": "/abs/project/loseta.json",
    "manifest": "/abs/project/.loseta/manifest.json",
    "cssDir": "/abs/project/src/styles/loseta",
    "indexCss": "/abs/project/src/styles/loseta/index.css",
    "behaviorDir": "/abs/project/behaviors",
    "behaviorIndex": "/abs/project/behaviors/index.js"
  },
  "items": ["base", "button", "dialog", "reset", "tokens", "utilities"],
  "behaviors": ["core.js", "dialog.js"],
  "behaviorEntries": ["dialog.js"],
  "registry": { "url": "https://loseta.vladiantio.com/r", "build": "abc123" },
  "links": {
    "docs": "https://loseta.vladiantio.com/docs",
    "components": "https://loseta.vladiantio.com/docs/components",
    "schema": "https://loseta.vladiantio.com/schema/v1/registry.json"
  }
}
```

Semantics:

- `config.registry` is the effective URL from `LOSETA_REGISTRY`, then the config `registry` field, then the default `https://loseta.vladiantio.com/r`.
- `config.entrypoint` is `null` when no entrypoint is configured.
- `config.behaviorDir` is the effective directory (default `behaviors`).
- `paths` are absolute and present even when optional files do not exist yet.
- `items`, `behaviors` and `behaviorEntries` are sorted arrays of names/files. `behaviorEntries` is the subset imported by `behaviors/index.js`.
- `registry` is the manifest's recorded `{ url, build }`, or `null`. It may be absent even when `config` exists, for example before a manifest is written.
- **No `loseta.json`:** exits 0 with `config: null`, `paths: null`, empty arrays, `registry: null` and `links` present so context injection never breaks.
- **Config without a manifest:** exits 0 with `config` and `paths` present, empty arrays and `registry: null`.
- **Invalid `loseta.json` or manifest:** exits 1 with the error on stderr and nothing on stdout. This includes the removed `theme` key and malformed JSON.
- Human mode prints `Configuration`, `Installed items`, `Behaviors` (entries marked `entry`, support files marked `support`) and `Paths`, or a message telling the user to run `loseta init` outside a project.

## `loseta init`

Creates `loseta.json`, writes the foundation (`tokens`, `reset`, `base`, `utilities`), generates `index.css`, writes `.loseta/manifest.json`, and optionally adds an `@import` to the configured CSS entrypoint.

Flags: `--css-dir`, `--entrypoint`, `--style`, `--import`, `--yes`/`-y`, `--registry`, `--no-cache`.

- Defaults: `cssDir` is `src/styles/loseta`, `behaviorDir` is `behaviors`, style is `nova`.
- Detected entrypoint candidates include `src/styles/global.css`, `src/app/globals.css`, `app/globals.css`, `src/index.css`, `styles/global.css` and `styles.css`.
- `--import` adds `@import` to the detected or configured entrypoint without prompting. Without it in an interactive session, `init` asks before editing the entrypoint.
- In an agent session, pass `--yes` with explicit `--style`, `--css-dir` and `--entrypoint` (and `--import` when the entrypoint should be edited) to avoid prompts. Ask the user when those choices matter.
- Re-running `init` resets `.loseta/manifest.json` to the foundation and regenerates `index.css`. Installed component files stay on disk but are no longer tracked; the CLI warns when that happens. Run `loseta add all` to restore stable components, and re-add experimental items by name with `--experimental`.

`loseta.json` records the configuration:

```json
{
  "cssDir": "src/styles/loseta",
  "behaviorDir": "behaviors",
  "style": "nova",
  "entrypoint": "src/styles/global.css"
}
```

The optional `registry` field is written when the configured URL differs from the default.

## `loseta add`

`add` is the install and update path. It loads the catalog, resolves the selected style, installs hard `registryDependencies`, merges the base and style CSS into one file per item, writes behavior modules, updates `.loseta/manifest.json`, and regenerates `index.css` and `behaviors/index.js`.

Flags: `--overwrite`/`-o`, `--no-deps`, `--behavior`, `--no-behavior`, `--experimental`, `--html`, `--style`, `--yes`/`-y`, `--registry`, `--no-cache`, `--dry-run`, `--diff[=<path>]`, `--view[=<path>]`.

- Without item names, `loseta add` prints the available stable components and returns.
- Hard dependencies install automatically. `--no-deps` skips them and warns about missing dependencies; the component may not work.
- `optionalDependencies` are composition hints only and are never installed automatically.
- `--no-behavior` skips behavior files and does not update `behaviors/index.js`. `--behavior` is the backfill path for already-installed items; `--behavior` and `--no-behavior` cannot be combined.
- `--experimental` installs experimental components. They are Nova-only and outside the v1 contract; `add all` installs stable components only.
- `--style` must match the style in `loseta.json`.
- `--html` installs the item and prints every example with a comment title. It is not a preview; in preview mode it is ignored with a warning.
- Conflicts are detected by file hash. Identical files are skipped; locally modified targets prompt before overwriting. `--overwrite` overwrites without asking; `--yes` skips prompts and keeps modified files untouched unless `--overwrite` is also present. Never use `--overwrite` without user approval.
- When the registry build changed since the project was installed, `add` warns that registry content changed. Modified files are kept unless the user chooses to overwrite them.
- URL installs accept component and primitive payloads only. The payload must declare the project style; bare registry dependencies resolve against the official registry and external dependencies must be absolute URLs. Behavior modules from URL payloads execute in the page; the CLI lists files and asks for confirmation unless `--yes` is passed. The manifest records each URL item's source, and `loseta style` refuses to switch while URL-installed items exist.

### Preview modes

`--dry-run` prints the install plan; `--diff` and `--view` imply `--dry-run`. Preview modes never write project files or prompt, and require both `loseta.json` and `.loseta/manifest.json`.

- Without a path, `--diff` and `--view` show the first five files. Use `--diff=<path>` or `--view=<path>` to focus one target (for example `--diff=components/button.css`).
- The plan covers merged CSS, behavior modules, generated `index.css` and `behaviors/index.js`, and legacy cleanup.
- `--overwrite` reclassifies locally modified files as updates in the preview summary. If a source would be replaced from a different registry, the summary warns that applying requires `--overwrite`.
- The registry cache may still be refreshed unless `--no-cache` is passed.

## `loseta style <name>`

Replaces only the style region after the `loseta:style` marker in each installed merged component and primitive file, preserves the base region, updates `loseta.json`, and regenerates `index.css`.

Flags: `--registry`, `--no-cache`.

- Fails when no components are installed, when the style name is unknown, when URL-installed items are present, or when switching away from Nova while experimental items are installed.
- Asking for the style already in use is a no-op.
- Files without a `loseta:style` marker are kept with a warning. Legacy split installs migrate where possible; unmodified legacy style files are removed and modified ones are preserved with a warning.

## `loseta list`

Loads the registry catalog through the network or cache.

Flags: `--all`/`-a`, `--experimental`/`-e`, `--json`, `--registry`, `--no-cache`.

- Default: stable components.
- `--experimental`: stable plus experimental components.
- `--all`: every catalog item, including experimental, primitives and foundation.
- `--json`: prints an array of catalog metadata entries with fields such as `name`, `type`, `status`, `title`, `description`, `docs`, `root`, dependencies, `files`, `behaviors` and `examples` paths. It does not include CSS content or rendered example HTML.
- JSON mode sends warnings to stderr so stdout remains valid JSON.

## Registry URL and cache

The registry base URL resolves from `--registry`, `LOSETA_REGISTRY`, the `registry` field in `loseta.json`, then the default `https://loseta.vladiantio.com/r`.

- Registry and item URLs must use HTTPS; HTTP is allowed only for localhost. Credentials are rejected.
- Responses are cached under the XDG cache directory. `--no-cache` bypasses the cache.
- Requests time out after ten seconds and retry once on network or 5xx errors. On Node 24 set `NODE_USE_ENV_PROXY=1` to use an environment proxy. Cold installs require network access.
- The catalog is revalidated on every command. Item payloads are reused from the cache when their catalog hash matches and are verified after download. A hash mismatch is refused, so a mirror must serve the generated bytes unchanged.
- A catalog that requires a newer schema or CLI fails with an upgrade message rather than installing a partial payload.

## Installed layout

```text
loseta.json
.loseta/manifest.json
src/styles/loseta/
  tokens.css
  reset.css
  base.css
  utilities.css
  index.css
  primitives/                # merged base + selected style CSS
  components/                # merged base + selected style CSS
behaviors/                   # only when behavior is installed
  index.js                   # generated from entry modules
  core.js
  dialog.js
  ...
```

Each merged component or primitive file contains both authored blocks:

```css
/* Generated by loseta from components/button.css. The style source is marked below. */

@layer loseta.components {
  /* structure, layout and behavior hooks */
}

/* loseta:style styles/nova/button.css */
@layer loseta.style {
  /* color, typography, spacing, radii and motion */
}
```

`index.css` declares the fixed layer order and imports one file per installed item. `loseta style <name>` replaces only the region after the `loseta:style` marker. Projects installed with an older split layout keep `styles/` until `add`, `add all` or `style` migrates the touched items; the manifest records `layout: "merged"` or `"split"`.

`.loseta/manifest.json` records the registry `{ url, build }`, each item's optional source URL and file hashes, the installed behavior files, and the installed behavior entry modules. Do not edit it by hand.

Behavior files live under `behaviorDir` (default `behaviors`; configurable in `loseta.json`). `behaviors/index.js` imports the installed entry modules. Load it once per page:

```html
<script type="module" src="/behaviors/index.js"></script>
```

If `behaviorDir` is customized, update the script URL accordingly. See [behaviors.md](./behaviors.md) for mounting and events.
