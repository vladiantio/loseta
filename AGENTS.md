# Agent guide

loseta is a copy-paste registry of native CSS components with a documented
markup contract and optional ESM behavior modules. The authored registry is the
product; the docs build serves it as static JSON for the CLI and renders the
same source files.

For "component examples and fixes" requests, start with `EXAMPLES.md`; it is
the runbook for the workflow, tests and upstream paths.

## Read first

- `GLOSSARY.md` — read when naming a concept, writing docs or choosing an
  attribute. It fixes the project vocabulary; use its terms.
- `DESIGN.md` — read before changing any public class, attribute, token, state
  or layer. It is the v1 contract for layers, tokens, component API,
  accessibility and compatibility. If it disagrees with the registry,
  `packages/loseta/registry/tokens.css` and `registry.json` are authoritative;
  correct the document.
- `packages/loseta/README.md` — read before changing CLI commands, install
  behavior or registry layout.
- `RELEASING.md` — read before changing the package version or claiming a
  release. A version is released only after the Publish workflow succeeds and
  `npm view loseta version` reports it; a version bump, changelog entry, tag,
  GitHub release or merged PR is preparation.
- `STYLE-GUIDE.md` — read before writing or reviewing a style file. It defines
  the per-style geometry, role recipes and reference components.
- `EXAMPLES.md` — read when adding or expanding a component's examples.

CodeGraph covers the CLI, docs site and tests (TypeScript and Astro). Registry
CSS and the design docs (`DESIGN.md`, `STYLE-GUIDE.md`) are found with `grep`
and `read`.

## Non-negotiables

- Native CSS only: no Tailwind, CSS-in-JS, preprocessor or framework
  dependency in the registry.
- CSS never depends on behavior. Behavior modules are optional ESM files:
  plain JavaScript, JSDoc types, no dependencies, no build step, no framework.
  `--no-behavior` must always leave a valid CSS-only install.
- Behavior is source-owned and copy-paste; there is no runtime package. The
  docs must import the shipped modules, not a parallel implementation.
- `.sr-only` is the only utility.
- Class names and tokens are prefix-free.
- The layer order is fixed: `loseta.tokens`, `loseta.reset`, `loseta.base`,
  `loseta.components`, `loseta.style`, `loseta.utilities`.
- Public API changes require updating `DESIGN.md` and the docs that describe
  them. Breaking changes also require a `CHANGELOG.md` entry.

## Layout

- `packages/loseta/registry/` — authored registry source: foundations,
  primitives, components, behavior modules, styles, examples, `registry.json`,
  the wire schemas and the shared validation rules. It is not shipped in the
  npm tarball.
- `packages/loseta/registry/behaviors/` — optional ESM behavior modules.
  `core.js` and `listbox.js` are support modules; the rest are entry modules.
- `packages/loseta/src/` — CLI (`init`, `add`, `list`, `style`, `info`), the
  remote registry source, cache, payload validation and the resolver.
- `packages/loseta/test/` — CLI tests (`node:test`); keep flag and config
  resolution in testable modules rather than prompt handlers.
- `skills/loseta/` — consumer-facing agent skill installed with
  `npx skills add vladiantio/loseta`. `pnpm skills:check` validates its
  frontmatter, OpenAI metadata and relative links; contributors use this guide,
  `DESIGN.md` and `STYLE-GUIDE.md` instead.
- `packages/loseta/experimental/` — uncurated, unpublished drafts. Items become
  installable only after they move into `registry/` and are declared in
  `registry.json`, even while they remain experimental.
- `web/` — Astro docs site; it imports the authored registry CSS directly and
  generates the served registry under `web/public/r/` and
  `web/public/schema/v1/`. Component pages are one dynamic route
  (`web/src/pages/docs/components/[id].astro`); per-item copy lives in
  `web/src/data/components.ts` and example markup in `web/src/data/examples/`.

## Base/style split

Every component and primitive ships two CSS files:

- **Base** (`components/`, `primitives/`): anatomy, layout and behavior hooks.
- **Style** (`styles/<name>/`): color, typography, spacing, radii, surfaces,
  shadows and motion.

The registry source keeps that split. The CLI merges the base and the selected
style into one installed file per item at the base target; `loseta style`
replaces the marked style region.

Items that need interaction also ship behavior modules in
`registry/behaviors/`. Behavior is style-independent: a module is declared once
per item and never duplicated per style. Base files may use tokens for
structural state semantics (for example invalid text or a selected row), but
prefer the style file for visual treatment.
Dark color values and the `.dark` / `.light` contract: see `DESIGN.md`,
"Light and dark". Nova is the default style; Vega, Maia, Lyra, Mira, Luma,
Sera and Rhea ship alongside it.

Stable items ship one style file per declared style. Experimental items ship
exactly one Nova file until they are promoted; the validator enforces both
rules.

## Registry workflow

1. Edit the base and/or style file under `packages/loseta/registry/`. Read the
   matching role recipe in `STYLE-GUIDE.md` before changing a style file.
2. Update the item in `registry.json`: `title`, `description`, `root`, `files`
   (one style file per declared style for stable items, one Nova file for
   experimental items), `behaviors` (entry and support modules), dependencies,
   `status`, `docs` and `examples` as applicable.
3. Edit example markup in `web/src/data/examples/<item>.ts`. Shipped behavior
   uses public ARIA, slots and the dialog action hooks; the generator keeps
   those. Docs-only hooks live in `web/src/scripts/docs-client/demo.ts` for
   components that do not ship behavior yet. `EXAMPLES.md`, "Demo hooks", lists
   the remaining hooks.
4. Run `pnpm registry:examples` to regenerate
   `packages/loseta/registry/examples/` and the `examples` fields.
5. Run `pnpm registry:remote` to generate and validate the served catalog and
   item payloads under `web/public/r/` and `web/public/schema/v1/`.
6. Run `pnpm test` and `pnpm docs:css`. For visual, behavior or docs changes,
   run `pnpm gate:e2e`.

When adding behavior, add the module under `registry/behaviors/`, declare it in
`behaviors` with `kind: "entry"` or `"support"`, include `behaviors/core.js` as
support, and add `web/tests/behaviors/<name>.spec.ts`. The validator requires
the spec and parses every module as ESM. Calendar uses the documented data
attributes and standard day buttons; a calendar with custom day content opts
out. The docs import the shipped entry
modules from `web/src/scripts/docs-client/behaviors.ts`; do not add a parallel
implementation. The fixture route `web/src/pages/fixtures/behaviors.astro`
renders the public examples for Playwright and is excluded from OG generation.

When adding a component, also add its group and any contract note in
`web/src/data/components.ts`. Experimental components are published and
installable with `--experimental`; they stay Nova-only and outside the v1
contract. To promote one, add the seven remaining style files, change
`status` to `stable`, and update `DESIGN.md`, tests and examples. Uncurated
work stays in `packages/loseta/experimental/` until it has base/style files,
registry metadata, an example and docs coverage.

When adding a style, mirror the `styles/nova/` tree under `styles/<name>/`
(including `primitives/`), declare it in the registry `styles` list, and add
its file to every stable component and primitive item. The validator requires
every declared style to be complete for stable items; experimental items stay
Nova-only until they are promoted.

## CSS rules

- Wrap every file in its exact layer: `@layer loseta.<layer> { ... }`.
- State lives in native pseudo-classes and ARIA: `:disabled`, `:checked`,
  `:indeterminate`, `:focus-visible`, `[open]`, `inert`, `aria-invalid`,
  `aria-selected`, `aria-checked`, `aria-pressed`, `aria-current`,
  `aria-disabled`, `aria-expanded`, `aria-hidden`.
- `data-highlighted` (active option), transient `data-copied` (copy feedback),
  `data-limited` on a toast beyond the stack cap and sidebar
  `data-state="expanded|collapsed"` on `.sidebar-shell` are the only public
  data-driven states beyond variant, size, orientation,
  spacing, fit and placement attributes. `data-duration`, `data-type` and
  `data-toast-limit` are toast configuration; `data-open-toast` and
  `data-close-toast` are toast action
  hooks; `[data-slot="toast-template"]`, `data-toast-icon` and the `.toaster`
  manager methods (`addToast`, `updateToast`, `closeToast`, `promiseToast`) are
  the Toast API; calendar `data-selection`, `data-min`, `data-max`,
  `data-unavailable`, `data-month` and `data-date` are configuration and data,
  not visual states. Express everything else with the hooks above.
- Name parts with `data-slot` when no semantic element already carries the
  role; prefer `header`, `section`, `footer`, `figure` and `aside` where the
  anatomy provides them.
- Use logical properties (`margin-inline`, `inset-inline-start`) and logical
  placement values.
- No `!important`. Derive transparency with
  `color-mix(in oklab, var(--token) N%, transparent)`; raw palette colors are
  limited to SVG data URIs and the dialog backdrop.

## Behavior rules

- Plain ESM `.js` with `// @ts-check` and JSDoc. No imports outside
  `registry/behaviors/`, no package imports, no build step, no transpilation.
- Markup is the source of truth at rest; behavior toggles ARIA, focus,
  `tabindex`, `hidden`, `inert`, `data-highlighted`, transient `data-copied` and
  `data-limited`. No `data-state` except the documented sidebar shell, no new
  wrappers, no `innerHTML`. Toast is the one module allowed to create DOM: it
  clones its authored `[data-slot="toast-template"]` and `data-toast-icon`
  templates and fills text or Nodes into them.
- Entry modules call `init()` and self-initialize on import; support modules
  (`core.js`, `listbox.js`) export helpers and never auto-init. Guard SSR with
  `typeof document`.
- Use the delegated dispatcher in `core.js`; do not add per-module document
  listeners. Keep the event contract: `change`, `toggle`, `dismiss`.
- Behavior must not be required to read static content or the page's own
  navigation. Overlay panels and selection widgets may be inert without JS.
- Toast and message-scroller are the only modules allowed a scoped
  `MutationObserver` (inserted toasts and inserted messages). Message-scroller
  observes only `[data-slot="content"]` child additions. No other observers
  without a new decision.
- RTL: horizontal menu and carousel arrows follow computed direction; calendar
  arrows follow the grid direction; context-menu coordinates stay physical.
- Every entry module needs a Playwright spec in `web/tests/behaviors/`.
  Clip-sensitive overlays are tested on the fixture route, not inside
  `.component-preview`.

Behavior-bearing items: the original fifteen plus calendar, carousel,
resizable, slider, questionnaire, message-scroller, tooltip, hover-card and
sidebar. Tooltip and hover-card share `hover-overlay.js`; message-scroller,
sidebar, resizable and slider export `mount(root)` for late-mounted subtrees.
Sidebar toggles trigger and rail,
mirrors `data-state` to ARIA, persists in localStorage only with an id or
`data-storage-key`, and binds Ctrl/Cmd+B to the focused or single shell. Input
OTP, native-slider and scroll-area stay CSS-only by design; do not add modules
for them without revisiting the contract.

## Generated files

Regenerate these; do not edit them by hand:

- `packages/loseta/registry/examples/*.html` from
  `web/src/data/examples/` (`pnpm registry:examples`).
- `web/src/styles/loseta.css` from the stable registry items
  (`pnpm docs:css`, also run by `pnpm web:dev` and `pnpm web:build`).
- `web/public/styles/loseta-experimental.css` from the experimental base and
  Nova style files (`pnpm docs:css`).
- `web/public/styles/<name>.css` from the stable style files
  (`pnpm docs:css`).
- `web/public/r/` and `web/public/schema/v1/` from the authored registry
  (`pnpm registry:remote`, also run by `pnpm web:dev` and `pnpm web:build`).
  These are generated and gitignored; CI validates them instead of diffing.

CI fails when a committed generated artifact differs from its source.
`packages/loseta/dist/` and `web/.astro/` are build output and ignored.

## Verification

`pnpm test` is the default gate: it builds the CLI, validates the registry,
type-checks the behavior modules, generates the remote payloads, installs them
with the built CLI and runs `astro check`. CLI tests serve the authored and
generated registries over local HTTP servers, so the default gate needs no
external network.

```bash
pnpm install
pnpm test
pnpm registry:check      # fast source registry, CSS and behavior validation
pnpm skills:check        # validate skill frontmatter, metadata and relative links
pnpm registry:remote     # generate and validate the served registry payloads
pnpm registry:remote:smoke # install the generated payloads with the built CLI
pnpm --filter loseta behaviors:check # JSDoc type-check of registry/behaviors
pnpm cli:smoke           # interactive init prompt smoke test
pnpm web:dev             # docs at http://localhost:4321
pnpm gate:e2e
```

`pnpm test` runs the default gate through `scripts/gate.mjs`: it prints the
last 40 lines and exits with the command's status; `pnpm test:raw` prints the
full output. `pnpm gate:test` is an alias; `pnpm gate:registry` and
`pnpm gate:e2e` wrap the other gates. Never
pipe a gate into `tail` or `head`; the shell environment runs bash with
`pipefail`, so a pipeline already reports its first failing stage.

`registry:check` enforces schema conformance, file and example existence,
dependency resolution and cycles, exact layer wrapping, forbidden patterns
(including physical left/right spacing and borders in style files), stable
style completeness, the experimental Nova-only rule and CSS parseability. It
also checks example ID and ARIA-reference integrity, the popover dialog
contract, the shared overlay recipe and that every component root used by an
example is declared in `optionalDependencies`. Behavior checks cover target
declarations, ESM parsing, relative imports, unreferenced modules and a
Playwright spec for every entry module. The remote generator additionally
validates the catalog and every item payload against the published JSON
Schemas, checks hashes, layer wrapping, path containment and behavior ESM.
Fix the source rather than bypassing it.

For visual work, use Astro's preview lifecycle instead of keeping a server by
hand: `pnpm --filter web astro preview status`,
`pnpm --filter web astro preview --port 4323 --background`,
`pnpm --filter web astro preview logs --follow` and
`pnpm --filter web astro preview stop`. `--ignore-lock` belongs only in
Playwright's `webServer`; from a shell it starts a second server on the next
free port while scripts keep hitting 4323.

`pnpm --filter web run probe <item>` screenshots the first example preview.
Select one case with `--example "<title>"`, `--style`, `--scheme`, `--width` or
`--html <fixture>`; inspect it with `--eval "<js>"` (binds `el` to the example
root) and `--page` for the whole page. `--shot-el` captures one element; it is
scoped to the selected example with `--example` and inside `#probe-root` with
`--html`. `--all-examples` covers every preview. An element screenshot clips at
the captured box even though `.component-preview` overflows; capture nested
menus with `--page` or an `--html` fixture (see `EXAMPLES.md`, "Overlays and
clipping").
For a contact sheet across styles, use
`pnpm --filter web run styles:review <item> --scheme both`.

Review `git diff` before the full suite. To iterate, build once
(`pnpm --filter web build`) and run
`pnpm --filter web exec playwright test -g <name>`; `pnpm gate:e2e` builds the
site itself, so run it once, after the diff is final.

Before calling a change done, `pnpm test` must pass and `git status` must show
only the intended source and regenerated files. Write docs, comments and commit
messages in English; follow the existing Conventional Commit style
(`feat(scope):`, `fix(scope):`, `docs:`).
