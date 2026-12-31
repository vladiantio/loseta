import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { DEFAULT_REGISTRY_URL, REGISTRY_SCHEMA_URL } from "../src/constants.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tsxBin = join(
  packageRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsx.cmd" : "tsx"
);
const cliPath = join(packageRoot, "src", "cli.ts");

const LINKS = {
  docs: "https://loseta.vladiantio.com/docs",
  components: "https://loseta.vladiantio.com/docs/components",
  schema: REGISTRY_SCHEMA_URL
};

function makeProject(t: { after(fn: () => void): void }): string {
  const project = mkdtempSync(join(tmpdir(), "loseta-info-"));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  return project;
}

function writeJson(file: string, value: unknown): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function runCli(
  cwd: string,
  args: string[],
  env: Record<string, string> = {}
) {
  const nextEnv: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: "1" };
  delete nextEnv.LOSETA_REGISTRY;
  Object.assign(nextEnv, env);
  const result = spawnSync(tsxBin, [cliPath, ...args], {
    cwd,
    encoding: "utf8",
    env: nextEnv,
    timeout: 10_000
  });
  if (result.error) throw result.error;
  return result;
}

test("info --help prints its options", (t) => {
  const project = makeProject(t);
  const result = runCli(project, ["info", "--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage: loseta info \[options\]/);
  assert.match(result.stdout, /--json\s+Print project information as JSON/);
});

test("info --json reports the initialized project contract", (t) => {
  const project = makeProject(t);
  writeJson(join(project, "loseta.json"), {
    cssDir: "styles/ui",
    style: "vega",
    entrypoint: "src/styles/global.css",
    registry: "https://mirror.example.com/r"
  });
  writeJson(join(project, ".loseta", "manifest.json"), {
    registry: { url: "https://mirror.example.com/r", build: "abc123" },
    items: [
      { name: "tokens", files: [] },
      { name: "button", files: [] }
    ],
    behaviors: ["core.js", "dialog.js"],
    behaviorEntries: ["dialog.js"]
  });

  const result = runCli(project, ["info", "--json"]);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");

  assert.deepEqual(JSON.parse(result.stdout), {
    config: {
      style: "vega",
      cssDir: "styles/ui",
      behaviorDir: "behaviors",
      entrypoint: "src/styles/global.css",
      registry: "https://mirror.example.com/r"
    },
    paths: {
      cwd: resolve(project),
      config: join(project, "loseta.json"),
      manifest: join(project, ".loseta", "manifest.json"),
      cssDir: join(project, "styles/ui"),
      indexCss: join(project, "styles/ui", "index.css"),
      behaviorDir: join(project, "behaviors"),
      behaviorIndex: join(project, "behaviors", "index.js")
    },
    items: ["button", "tokens"],
    behaviors: ["core.js", "dialog.js"],
    behaviorEntries: ["dialog.js"],
    registry: { url: "https://mirror.example.com/r", build: "abc123" },
    links: LINKS
  });
});

test("info prints a readable summary", (t) => {
  const project = makeProject(t);
  writeJson(join(project, "loseta.json"), {
    cssDir: "src/styles/loseta",
    style: "nova"
  });
  writeJson(join(project, ".loseta", "manifest.json"), {
    items: [{ name: "button", files: [] }],
    behaviors: ["core.js", "dialog.js"],
    behaviorEntries: ["dialog.js"]
  });

  const result = runCli(project, ["info"]);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  assert.match(result.stdout, /Configuration/);
  assert.match(result.stdout, /nova/);
  assert.match(result.stdout, /Installed items/);
  assert.match(result.stdout, /button/);
  assert.match(result.stdout, /Behaviors/);
  assert.match(result.stdout, /core\.js \(support\)/);
  assert.match(result.stdout, /dialog\.js \(entry\)/);
  assert.match(result.stdout, /Paths/);
  assert.ok(
    result.stdout.includes(join(project, "src", "styles", "loseta", "index.css"))
  );
});

test("info defaults the registry and tolerates a missing manifest", (t) => {
  const project = makeProject(t);
  writeJson(join(project, "loseta.json"), {
    cssDir: "src/styles/loseta",
    behaviorDir: "scripts/behavior",
    style: "nova"
  });

  const result = runCli(project, ["info", "--json"]);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");

  const info = JSON.parse(result.stdout);
  assert.deepEqual(info.config, {
    style: "nova",
    cssDir: "src/styles/loseta",
    behaviorDir: "scripts/behavior",
    entrypoint: null,
    registry: DEFAULT_REGISTRY_URL
  });
  assert.equal(info.paths.behaviorDir, join(project, "scripts", "behavior"));
  assert.equal(info.paths.behaviorIndex, join(project, "scripts", "behavior", "index.js"));
  assert.deepEqual(info.items, []);
  assert.deepEqual(info.behaviors, []);
  assert.deepEqual(info.behaviorEntries, []);
  assert.equal(info.registry, null);
  assert.deepEqual(info.links, LINKS);
});

test("info resolves the registry URL from the environment before the config", (t) => {
  const project = makeProject(t);
  writeJson(join(project, "loseta.json"), {
    cssDir: "src/styles/loseta",
    style: "nova",
    registry: "https://config.example.com/r"
  });

  const result = runCli(project, ["info", "--json"], {
    LOSETA_REGISTRY: "http://localhost:4010/r"
  });
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).config.registry, "http://localhost:4010/r");
});

test("info succeeds outside a project", (t) => {
  const project = makeProject(t);

  const json = runCli(project, ["info", "--json"]);
  assert.equal(json.status, 0);
  assert.equal(json.stderr, "");
  assert.deepEqual(JSON.parse(json.stdout), {
    config: null,
    paths: null,
    items: [],
    behaviors: [],
    behaviorEntries: [],
    registry: null,
    links: LINKS
  });

  const human = runCli(project, ["info"]);
  assert.equal(human.status, 0);
  assert.match(human.stdout, /No loseta project found\. Run `loseta init`/);
});

test("info fails with a config or manifest error on stderr", (t) => {
  const brokenConfig = makeProject(t);
  writeJson(join(brokenConfig, "loseta.json"), { theme: "nova" });
  const configResult = runCli(brokenConfig, ["info", "--json"]);
  assert.equal(configResult.status, 1);
  assert.equal(configResult.stdout, "");
  assert.match(configResult.stderr, /removed "theme" key/);

  const invalidJson = makeProject(t);
  writeFileSync(join(invalidJson, "loseta.json"), "{");
  const invalidResult = runCli(invalidJson, ["info"]);
  assert.equal(invalidResult.status, 1);
  assert.equal(invalidResult.stdout, "");
  assert.notEqual(invalidResult.stderr.trim(), "");

  const brokenManifest = makeProject(t);
  writeJson(join(brokenManifest, "loseta.json"), {
    cssDir: "src/styles/loseta",
    style: "nova"
  });
  mkdirSync(join(brokenManifest, ".loseta"), { recursive: true });
  writeFileSync(join(brokenManifest, ".loseta", "manifest.json"), "{");
  const manifestResult = runCli(brokenManifest, ["info", "--json"]);
  assert.equal(manifestResult.status, 1);
  assert.equal(manifestResult.stdout, "");
  assert.notEqual(manifestResult.stderr.trim(), "");
});
