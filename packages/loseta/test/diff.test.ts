import assert from "node:assert/strict";
import { test } from "node:test";
import { diffEntries, unifiedDiff } from "../src/diff.js";

test("identical content produces no diff", () => {
  assert.deepEqual(unifiedDiff("a\nb\n", "a\nb\n"), []);
});

test("renders a unified diff with headers and hunks", () => {
  const lines = unifiedDiff("a\nb\nc\n", "a\nB\nc\n", {
    oldPath: "a/file.css",
    newPath: "b/file.css"
  });

  assert.deepEqual(lines.slice(0, 3), [
    "--- a/file.css",
    "+++ b/file.css",
    "@@ -1,3 +1,3 @@"
  ]);
  assert.ok(lines.includes("-b"));
  assert.ok(lines.includes("+B"));
  assert.ok(lines.includes(" a"));
  assert.ok(lines.includes(" c"));
});

test("new files are all additions and deleted files are all removals", () => {
  assert.deepEqual(diffEntries("", "a\nb\n"), [
    { kind: "added", text: "a" },
    { kind: "added", text: "b" }
  ]);
  assert.deepEqual(diffEntries("a\nb\n", ""), [
    { kind: "removed", text: "a" },
    { kind: "removed", text: "b" }
  ]);
});

test("keeps three lines of context and merges close hunks", () => {
  const oldText = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`)
    .join("\n")
    .concat("\n");
  const changed = oldText
    .replace("line 5", "line five")
    .replace("line 6", "line six");

  const lines = unifiedDiff(oldText, changed);
  assert.equal(lines.filter((line) => line.startsWith("@@")).length, 1);
  assert.ok(lines.includes("-line 5"));
  assert.ok(lines.includes("+line five"));
  assert.ok(lines.includes(" line 7"));
  assert.ok(lines.includes(" line 8"));
  assert.ok(lines.includes(" line 9"));
  assert.ok(!lines.includes(" line 10"));
});

test("splits distant changes into separate hunks", () => {
  const oldText = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`)
    .join("\n")
    .concat("\n");
  const changed = oldText
    .replace("line 3", "line three")
    .replace("line 28", "line twenty-eight");

  const lines = unifiedDiff(oldText, changed);
  assert.equal(lines.filter((line) => line.startsWith("@@")).length, 2);
  assert.ok(lines.some((line) => line.startsWith("@@ -1,")));
  assert.ok(lines.some((line) => line.startsWith("@@ -25,")));
});

test("marks a missing trailing newline", () => {
  const lines = unifiedDiff("a\nb", "a\nb\n");
  assert.ok(lines.includes("\\ No newline at end of file"));
});

test("handles a large file with the coarse fallback", () => {
  const oldText = Array.from({ length: 2100 }, (_, index) => `old ${index}`)
    .join("\n")
    .concat("\n");
  const newText = Array.from({ length: 2100 }, (_, index) => `new ${index}`)
    .join("\n")
    .concat("\n");

  const entries = diffEntries(oldText, newText);
  assert.ok(entries.length > 0);
  assert.ok(entries.some((entry) => entry.kind === "removed"));
  assert.ok(entries.some((entry) => entry.kind === "added"));
});
