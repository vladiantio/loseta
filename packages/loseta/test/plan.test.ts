import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { hashContent, writeText } from "../src/fs.js";
import { installItems } from "../src/install.js";
import { mergeItemFiles } from "../src/merge.js";
import {
  applyInstall,
  planBehaviorInstall,
  planInstall
} from "../src/plan.js";
import type {
  InstallOptions,
  InstallPlan,
  PlanFile
} from "../src/plan.js";
import type { LosetaConfig, Manifest } from "../src/types.js";
import { resolveFixture } from "./helpers.js";

const config: LosetaConfig = { cssDir: "styles/loseta", style: "nova" };

function project(): string {
  return mkdtempSync(join(tmpdir(), "loseta-plan-"));
}

function emptyManifest(): Manifest {
  return { items: [] };
}

function snapshot(root: string): string[] {
  const entries: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        entries.push(`${relative(root, full)}:${readFileSync(full, "utf8")}`);
      }
    }
  };
  walk(root);
  return entries.sort();
}

async function optionsFor(
  projectRoot: string,
  names: string[],
  input: {
    style?: string;
    manifest?: Manifest;
    includeBehaviors?: boolean;
    overwrite?: boolean;
  } = {}
): Promise<InstallOptions & { manifest: Manifest }> {
  const style = input.style ?? config.style;
  const { source, catalog, items } = await resolveFixture(names, { style });
  return {
    projectRoot,
    config: { ...config, style },
    registry: catalog,
    registryUrl: source.url,
    build: catalog.build,
    manifest: input.manifest ?? emptyManifest(),
    items,
    ...(input.includeBehaviors !== undefined
      ? { includeBehaviors: input.includeBehaviors }
      : {}),
    ...(input.overwrite !== undefined ? { overwrite: input.overwrite } : {}),
    onConflict: () => "keep"
  };
}

function plannedFile(plan: InstallPlan, suffix: string): PlanFile | undefined {
  return plan.files.find((file) => file.target.endsWith(suffix));
}

async function buttonPayload() {
  const { items } = await resolveFixture(["button"]);
  const button = items.find(({ item }) => item.name === "button")?.item;
  assert.ok(button);
  const base = button.files.find((file) => file.role === "base");
  const style = button.files.find((file) => file.role === "style");
  assert.ok(base);
  assert.ok(style);
  return { button, base, style };
}

function legacyManifest(base: string, style: string): Manifest {
  return {
    items: [
      {
        name: "button",
        files: [
          { path: "components/button.css", hash: hashContent(base) },
          { path: "styles/nova/button.css", hash: hashContent(style) }
        ]
      }
    ]
  };
}

test("plans a component install without writing files", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const options = await optionsFor(projectRoot, ["dialog"]);
  const plan = planInstall(options);

  assert.equal(
    plannedFile(plan, "components/dialog.css")?.action,
    "create"
  );
  assert.equal(
    plannedFile(plan, "primitives/dialog-shell.css")?.action,
    "create"
  );
  assert.equal(plannedFile(plan, "behaviors/dialog.js")?.action, "create");
  assert.equal(plannedFile(plan, "behaviors/core.js")?.action, "create");
  assert.equal(plannedFile(plan, "index.css")?.action, "create");
  assert.equal(plannedFile(plan, "behaviors/index.js")?.action, "create");
  assert.deepEqual(plan.installed, ["dialog-shell", "dialog"]);
  assert.deepEqual(plan.migrated, []);
  assert.deepEqual(
    plan.nextManifest.items.map((item) => item.name),
    ["dialog", "dialog-shell"]
  );

  assert.equal(
    existsSync(join(projectRoot, config.cssDir, "components", "dialog.css")),
    false
  );
  assert.equal(existsSync(join(projectRoot, ".loseta", "manifest.json")), false);
});

test("plan plus apply matches a direct install", async (t) => {
  const plannedRoot = project();
  const installedRoot = project();
  t.after(() => rmSync(plannedRoot, { recursive: true, force: true }));
  t.after(() => rmSync(installedRoot, { recursive: true, force: true }));

  const plannedOptions = await optionsFor(plannedRoot, ["dialog"]);
  const plan = planInstall(plannedOptions);
  await applyInstall(plan, plannedOptions);

  const installedOptions = await optionsFor(installedRoot, ["dialog"]);
  await installItems(installedOptions);

  assert.deepEqual(snapshot(plannedRoot), snapshot(installedRoot));
});

test("distinguishes identical, modified and overwritten files", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const first = await optionsFor(projectRoot, ["button"]);
  const installed = await installItems(first);
  const target = join(projectRoot, config.cssDir, "components", "button.css");

  const identical = planInstall({
    ...first,
    manifest: installed.manifest
  });
  assert.equal(
    plannedFile(identical, "components/button.css")?.action,
    "identical"
  );

  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* local edit */\n`);

  const modified = planInstall({
    ...first,
    manifest: installed.manifest
  });
  assert.equal(
    plannedFile(modified, "components/button.css")?.action,
    "modified"
  );

  const overwritten = planInstall({
    ...first,
    manifest: installed.manifest,
    overwrite: true
  });
  assert.equal(
    plannedFile(overwritten, "components/button.css")?.action,
    "update"
  );
});

test("plans and applies a legacy migration", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const { button, base, style } = await buttonPayload();
  const basePath = join(projectRoot, config.cssDir, base.target);
  const stylePath = join(projectRoot, config.cssDir, style.target);
  writeText(basePath, base.content);
  writeText(stylePath, style.content);

  const options = await optionsFor(projectRoot, ["button"], {
    manifest: legacyManifest(base.content, style.content)
  });
  const plan = planInstall(options);

  assert.deepEqual(plan.migrated, ["button"]);
  assert.equal(plannedFile(plan, "components/button.css")?.action, "update");
  assert.equal(
    plan.files.some(
      (file) =>
        file.action === "delete" &&
        file.target.endsWith("styles/nova/button.css")
    ),
    true
  );
  assert.equal(readFileSync(basePath, "utf8"), base.content);
  assert.equal(existsSync(stylePath), true);

  const result = await applyInstall(plan, options);
  assert.deepEqual(result.migrated, ["button"]);
  assert.equal(readFileSync(basePath, "utf8"), mergeItemFiles(button).content);
  assert.equal(existsSync(stylePath), false);
});

test("plans legacy cleanup for a marked file with delete content", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const { button, base, style } = await buttonPayload();
  const merged = mergeItemFiles(button);
  const basePath = join(projectRoot, config.cssDir, base.target);
  const stylePath = join(projectRoot, config.cssDir, style.target);
  writeText(basePath, merged.content);
  writeText(stylePath, style.content);

  const manifest: Manifest = {
    items: [
      {
        name: "button",
        files: [
          { path: base.target, hash: hashContent(merged.content) },
          { path: style.target, hash: hashContent(style.content) }
        ]
      }
    ]
  };
  const plan = planInstall(
    await optionsFor(projectRoot, ["button"], { manifest })
  );

  assert.equal(
    plannedFile(plan, "components/button.css")?.action,
    "identical"
  );
  const removal = plan.files.find(
    (file) =>
      file.action === "delete" &&
      file.target.endsWith("styles/nova/button.css")
  );
  assert.ok(removal);
  assert.equal(removal.existingContent, style.content);
});

test("plans behavior backfill without touching CSS", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const first = await optionsFor(projectRoot, ["dialog"], {
    includeBehaviors: false
  });
  const installed = await installItems(first);
  const { source, catalog, items } = await resolveFixture(["dialog"]);

  const plan = planBehaviorInstall({
    projectRoot,
    config,
    registry: catalog,
    manifest: installed.manifest,
    items
  });

  assert.equal(plannedFile(plan, "behaviors/dialog.js")?.action, "create");
  assert.equal(plannedFile(plan, "behaviors/core.js")?.action, "create");
  assert.equal(plannedFile(plan, "behaviors/index.js")?.action, "create");
  assert.equal(plannedFile(plan, "components/dialog.css"), undefined);
  assert.deepEqual(plan.behaviors.entries, ["behaviors/dialog.js"]);
  assert.equal(source.url, installed.manifest.registry?.url);
});

test("no-behavior omits behavior files from the plan", async (t) => {
  const projectRoot = project();
  t.after(() => rmSync(projectRoot, { recursive: true, force: true }));

  const plan = planInstall(
    await optionsFor(projectRoot, ["dialog"], { includeBehaviors: false })
  );

  assert.equal(
    plan.files.some((file) => file.kind === "behavior"),
    false
  );
  assert.equal(plannedFile(plan, "behaviors/index.js"), undefined);
  assert.deepEqual(plan.behaviors.installed, []);
  assert.deepEqual(plan.nextManifest.behaviors, []);
});
