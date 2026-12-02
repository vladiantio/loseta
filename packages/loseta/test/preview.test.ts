import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { hashContent, writeText } from "../src/fs.js";
import { installItems } from "../src/install.js";
import { planInstall } from "../src/plan.js";
import type { InstallPlan } from "../src/plan.js";
import { formatPreview } from "../src/preview.js";
import type { LosetaConfig, Manifest } from "../src/types.js";
import { resolveFixture } from "./helpers.js";

const config: LosetaConfig = { cssDir: "styles/loseta", style: "nova" };

function project(): string {
  return mkdtempSync(join(tmpdir(), "loseta-preview-"));
}

function strip(value: string): string {
  return value.replace(/\u001B\[[0-9;]*m/g, "");
}

async function planFor(
  projectRoot: string,
  names: string[],
  manifest: Manifest = { items: [] }
): Promise<InstallPlan> {
  const { source, catalog, items } = await resolveFixture(names);
  return planInstall({
    projectRoot,
    config,
    registry: catalog,
    registryUrl: source.url,
    build: catalog.build,
    manifest,
    items
  });
}

async function legacyManifest(base: string, style: string): Promise<Manifest> {
  const { items } = await resolveFixture(["button"]);
  const button = items.find(({ item }) => item.name === "button")?.item;
  assert.ok(button);
  const baseFile = button.files.find((file) => file.role === "base");
  const styleFile = button.files.find((file) => file.role === "style");
  assert.ok(baseFile);
  assert.ok(styleFile);
  return {
    items: [
      {
        name: "button",
        files: [
          { path: baseFile.target, hash: hashContent(base) },
          { path: styleFile.target, hash: hashContent(style) }
        ]
      }
    ]
  };
}

test("formats a dry-run summary with sections and hints", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = await planFor(projectRoot, ["dialog"]);
  const output = strip(
    formatPreview(plan, { items: ["dialog"], mode: "summary" })
  );

  assert.match(output, /loseta add dialog \(dry run\)/);
  assert.match(output, /Files \(2\)/);
  assert.match(output, /Behavior \(2\)/);
  assert.match(output, /Generated \(2\)/);
  assert.match(output, /components\/dialog\.css\s+create/);
  assert.match(output, /behaviors\/dialog\.js\s+create/);
  assert.match(output, /Manifest/);
  assert.match(output, /Run without --dry-run to apply/);
});

test("caps the overview and points at focused mode", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = await planFor(projectRoot, ["dialog"]);
  const output = strip(
    formatPreview(plan, {
      items: ["dialog"],
      mode: "diff"
    })
  );

  assert.match(output, /Showing 5 of \d+ files\. Use --diff=<path> to focus one\./);
});

test("filters a diff by exact and partial target path", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = await planFor(projectRoot, ["button", "card"]);
  const exact = strip(
    formatPreview(plan, {
      items: ["button", "card"],
      mode: "diff",
      filter: "components/button.css"
    })
  );
  assert.match(exact, /components\/button\.css/);
  assert.doesNotMatch(exact, /components\/card\.css/);

  const partial = strip(
    formatPreview(plan, {
      items: ["button", "card"],
      mode: "diff",
      filter: "button"
    })
  );
  assert.match(partial, /components\/button\.css/);
});

test("reports a missing filter without failing", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = await planFor(projectRoot, ["button"]);
  const output = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "diff",
      filter: "does-not-exist"
    })
  );

  assert.match(output, /No file matching "does-not-exist" found\./);
});

test("shows full file contents in view mode", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = await planFor(projectRoot, ["button"]);
  const output = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "view",
      filter: "components/button.css"
    })
  );

  assert.match(output, /components\/button\.css \(create, \d+ lines\)/);
  assert.match(output, /@layer loseta\.components \{/);
  assert.match(output, /loseta:style styles\/nova\/button\.css/);
});

test("renders a unified diff for a modified file", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const { source, catalog, items } = await resolveFixture(["button"]);
  const options = {
    projectRoot,
    config,
    registry: catalog,
    registryUrl: source.url,
    build: catalog.build,
    manifest: { items: [] },
    items,
    onConflict: () => "keep" as const
  };
  const installed = await installItems(options);
  const target = join(projectRoot, config.cssDir, "components", "button.css");
  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* local edit */\n`);

  const plan = planInstall({ ...options, manifest: installed.manifest });
  const output = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "diff",
      filter: "components/button.css"
    })
  );

  assert.match(output, /--- a\/styles\/loseta\/components\/button\.css/);
  assert.match(output, /\+\+\+ b\/styles\/loseta\/components\/button\.css/);
  assert.match(output, /@@/);
  assert.match(output, /-.*local edit/);
  assert.match(output, /--overwrite replaces them, --yes keeps them/);
});

test("reports no changes for an identical file", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const { source, catalog, items } = await resolveFixture(["button"]);
  const options = {
    projectRoot,
    config,
    registry: catalog,
    registryUrl: source.url,
    build: catalog.build,
    manifest: { items: [] },
    items,
    onConflict: () => "keep" as const
  };
  const installed = await installItems(options);
  const plan = planInstall({ ...options, manifest: installed.manifest });
  const output = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "diff",
      filter: "components/button.css"
    })
  );

  assert.match(output, /No changes\./);
});

test("shows legacy deletions in diff and view modes", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const { items } = await resolveFixture(["button"]);
  const button = items.find(({ item }) => item.name === "button")?.item;
  assert.ok(button);
  const base = button.files.find((file) => file.role === "base");
  const style = button.files.find((file) => file.role === "style");
  assert.ok(base);
  assert.ok(style);

  writeText(join(projectRoot, config.cssDir, base.target), base.content);
  writeText(join(projectRoot, config.cssDir, style.target), style.content);
  const manifest = await legacyManifest(base.content, style.content);

  const plan = await planFor(projectRoot, ["button"], manifest);
  const summary = strip(
    formatPreview(plan, { items: ["button"], mode: "summary" })
  );
  assert.match(summary, /Migration \(1\)/);
  assert.match(summary, /button\s+merged layout/);
  assert.match(summary, /Cleanup \(1\)/);

  const diff = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "diff",
      filter: "styles/nova/button.css"
    })
  );
  assert.match(diff, /styles\/nova\/button\.css \(delete\)/);
  assert.match(diff, /-@layer loseta\.style/);

  const view = strip(
    formatPreview(plan, {
      items: ["button"],
      mode: "view",
      filter: "styles/nova/button.css"
    })
  );
  assert.match(view, /styles\/nova\/button\.css \(delete, \d+ lines\)/);
  assert.match(view, /@layer loseta\.style/);
});
