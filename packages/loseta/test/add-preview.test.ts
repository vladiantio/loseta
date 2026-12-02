import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { hashContent } from "../src/fs.js";
import { startTestRegistry } from "./registry-server.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tsxBin = join(
  packageRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsx.cmd" : "tsx"
);
const cliPath = join(packageRoot, "src", "cli.ts");

function project(): string {
  return mkdtempSync(join(tmpdir(), "loseta-add-preview-"));
}

function snapshot(root: string): string[] {
  const entries: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        entries.push(
          `${relative(root, full)}:${hashContent(readFileSync(full))}`
        );
      }
    }
  };
  walk(root);
  return entries.sort();
}

function runCli(
  cwd: string,
  args: string[],
  registryUrl: string
): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(tsxBin, [cliPath, ...args], {
      cwd,
      shell: process.platform === "win32",
      env: {
        ...process.env,
        LOSETA_REGISTRY: registryUrl,
        NO_COLOR: "1"
      }
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`CLI timed out: loseta ${args.join(" ")}`));
    }, 30_000);
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolvePromise({ status, stdout, stderr });
    });
  });
}

async function initializedProject(
  t: { after(fn: () => void | Promise<void>): void },
  registryUrl: string
): Promise<string> {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = await runCli(
    root,
    ["init", "--yes", "--css-dir", "styles/loseta", "--registry", registryUrl],
    registryUrl
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return root;
}

test("dry-run previews a component without writing files", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);
  const before = snapshot(root);

  const result = await runCli(
    root,
    ["add", "button", "--dry-run", "--registry", server.url],
    server.url
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /loseta add button \(dry run\)/);
  assert.match(result.stdout, /components\/button\.css\s+create/);
  assert.match(result.stdout, /Run without --dry-run to apply\./);
  assert.deepEqual(snapshot(root), before);
});

test("dry-run reports modified files and overwrite reclassifies them", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const installed = await runCli(
    root,
    ["add", "button", "--yes", "--registry", server.url],
    server.url
  );
  assert.equal(installed.status, 0, installed.stderr);

  const target = join(root, "styles/loseta/components/button.css");
  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* local edit */\n`);

  const modified = await runCli(
    root,
    ["add", "button", "--dry-run", "--registry", server.url],
    server.url
  );
  assert.equal(modified.status, 0, modified.stderr);
  assert.match(modified.stdout, /modified/);
  assert.match(modified.stdout, /--overwrite replaces them, --yes keeps them/);

  const overwritten = await runCli(
    root,
    ["add", "button", "--dry-run", "--overwrite", "--registry", server.url],
    server.url
  );
  assert.equal(overwritten.status, 0, overwritten.stderr);
  assert.match(overwritten.stdout, /\bupdate\b/);
  assert.doesNotMatch(overwritten.stdout, /\bmodified\b/);
  assert.match(readFileSync(target, "utf8"), /local edit/);

  const yes = await runCli(
    root,
    ["add", "button", "--dry-run", "--yes", "--registry", server.url],
    server.url
  );
  assert.match(yes.stdout, /modified/);
});

test("diff and view focus a file and dry-run wins over writing", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const installed = await runCli(
    root,
    ["add", "button", "--yes", "--registry", server.url],
    server.url
  );
  assert.equal(installed.status, 0, installed.stderr);

  const target = join(root, "styles/loseta/components/button.css");
  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* local edit */\n`);
  const before = snapshot(root);

  const diff = await runCli(
    root,
    [
      "add",
      "button",
      "--diff=components/button.css",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.equal(diff.status, 0, diff.stderr);
  assert.match(diff.stdout, /--- a\/styles\/loseta\/components\/button\.css/);
  assert.match(diff.stdout, /\+\+\+ b\/styles\/loseta\/components\/button\.css/);
  assert.match(diff.stdout, /@@/);
  assert.match(diff.stdout, /-.*local edit/);

  const view = await runCli(
    root,
    [
      "add",
      "button",
      "--view=components/button.css",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.equal(view.status, 0, view.stderr);
  assert.match(view.stdout, /components\/button\.css \(modified, \d+ lines\)/);
  assert.match(view.stdout, /loseta:style styles\/nova\/button\.css/);

  const missing = await runCli(
    root,
    ["add", "button", "--diff=missing.css", "--registry", server.url],
    server.url
  );
  assert.equal(missing.status, 0, missing.stderr);
  assert.match(missing.stdout, /No file matching "missing\.css" found\./);
  assert.deepEqual(snapshot(root), before);
});

test("diff wins when both preview modes are present", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const installed = await runCli(
    root,
    ["add", "button", "--yes", "--registry", server.url],
    server.url
  );
  assert.equal(installed.status, 0, installed.stderr);

  const target = join(root, "styles/loseta/components/button.css");
  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* local edit */\n`);

  const result = await runCli(
    root,
    [
      "add",
      "button",
      "--diff=components/button.css",
      "--view=components/button.css",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /@@/);
  assert.doesNotMatch(result.stdout, /\(modified, \d+ lines\)/);
});

test("preview ignores --html with a warning", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const result = await runCli(
    root,
    ["add", "button", "--dry-run", "--html", "--registry", server.url],
    server.url
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /`--html` is ignored in preview mode\./);
  assert.doesNotMatch(result.stdout, /<!-- button:/);
});

test("behavior previews and --no-behavior omission", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const dialog = await runCli(
    root,
    ["add", "dialog", "--dry-run", "--registry", server.url],
    server.url
  );
  assert.equal(dialog.status, 0, dialog.stderr);
  assert.match(dialog.stdout, /behaviors\/dialog\.js\s+create/);

  const noBehavior = await runCli(
    root,
    [
      "add",
      "dialog",
      "--dry-run",
      "--no-behavior",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.equal(noBehavior.status, 0, noBehavior.stderr);
  assert.doesNotMatch(noBehavior.stdout, /behaviors\/dialog\.js/);

  const installed = await runCli(
    root,
    [
      "add",
      "dialog",
      "--yes",
      "--no-behavior",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.equal(installed.status, 0, installed.stderr);

  const backfill = await runCli(
    root,
    ["add", "dialog", "--behavior", "--dry-run", "--registry", server.url],
    server.url
  );
  assert.equal(backfill.status, 0, backfill.stderr);
  assert.match(backfill.stdout, /behaviors\/dialog\.js\s+create/);
});

test("URL previews warn about replacing an installed source", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const installed = await runCli(
    root,
    ["add", "button", "--yes", "--registry", server.url],
    server.url
  );
  assert.equal(installed.status, 0, installed.stderr);

  const url = `${server.url}/external/button.json`;
  const result = await runCli(
    root,
    ["add", url, "--dry-run", "--registry", server.url],
    server.url
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /already installed from/);
  assert.match(result.stdout, /applying would ask to replace it with/);

  const yes = await runCli(
    root,
    ["add", url, "--dry-run", "--yes", "--registry", server.url],
    server.url
  );
  assert.match(yes.stdout, /applying requires --overwrite/);

  const overwritten = await runCli(
    root,
    [
      "add",
      url,
      "--dry-run",
      "--yes",
      "--overwrite",
      "--registry",
      server.url
    ],
    server.url
  );
  assert.doesNotMatch(overwritten.stdout, /already installed from/);
});

test("URL previews skip the install confirmation", async (t) => {
  const server = await startTestRegistry();
  t.after(() => server.close());
  const root = await initializedProject(t, server.url);

  const url = `${server.url}/external/button.json`;
  const result = await runCli(
    root,
    ["add", url, "--dry-run", "--registry", server.url],
    server.url
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /URL install: button/);
  assert.match(result.stdout, /components\/button\.css\s+create/);
});
