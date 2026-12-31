#!/usr/bin/env node
/**
 * Validate repository skills without external dependencies.
 *
 * Checks SKILL.md frontmatter, agents/openai.yml interface metadata and
 * relative markdown links. Runs as `pnpm skills:check` in the test gate and CI.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const skillsDir = path.join(root, "skills");
const failures = [];

function fail(message) {
  failures.push(message);
}

function isFile(file) {
  return existsSync(file) && statSync(file).isFile();
}

function isDirectory(dir) {
  return existsSync(dir) && statSync(dir).isDirectory();
}

function parseYamlValue(content, key) {
  const match = new RegExp(`^\\s*${key}:\\s*(.*)$`, "m").exec(content);
  if (!match) return "";
  return match[1]
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2")
    .trim();
}

function parseFrontmatter(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(markdown);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!field) continue;
    fields[field[1]] = field[2]
      .trim()
      .replace(/^(["'])(.*)\1$/, "$2")
      .trim();
  }
  return fields;
}

function markdownFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...markdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

function checkLinks(skillName, skillDir, file) {
  const relativeFile = path.relative(skillDir, file).split(path.sep).join("/");
  const markdown = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
  const linkPattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

  for (const match of markdown.matchAll(linkPattern)) {
    const target = match[1].trim();
    if (!target || target.startsWith("#")) continue;
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(target)) continue;
    if (target.startsWith("/")) {
      fail(`${skillName}/${relativeFile}: link "${target}" must be relative`);
      continue;
    }

    const withoutFragment = target.split(/[?#]/, 1)[0];
    if (!withoutFragment) continue;
    let decoded;
    try {
      decoded = decodeURIComponent(withoutFragment);
    } catch {
      decoded = withoutFragment;
    }

    const resolved = path.resolve(path.dirname(file), decoded);
    const relative = path.relative(skillDir, resolved);
    if (
      relative === ".." ||
      relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative)
    ) {
      fail(`${skillName}/${relativeFile}: link "${target}" escapes the skill`);
      continue;
    }
    if (!isFile(resolved)) {
      fail(`${skillName}/${relativeFile}: broken relative link "${target}"`);
    }
  }
}

function checkSkill(name, dir) {
  const skillFile = path.join(dir, "SKILL.md");
  if (!isFile(skillFile)) {
    fail(`${name}: missing SKILL.md`);
    return;
  }

  const frontmatter = parseFrontmatter(readFileSync(skillFile, "utf8"));
  if (!frontmatter) {
    fail(`${name}: SKILL.md has no frontmatter`);
  } else {
    if (frontmatter.name !== name) {
      fail(`${name}: frontmatter name is "${frontmatter.name ?? ""}"`);
    }
    if (!frontmatter.description) {
      fail(`${name}: frontmatter description is empty`);
    }
  }

  const openaiFile = path.join(dir, "agents", "openai.yml");
  if (!isFile(openaiFile)) {
    fail(`${name}: missing agents/openai.yml`);
  } else {
    const content = readFileSync(openaiFile, "utf8");
    if (!parseYamlValue(content, "display_name")) {
      fail(`${name}: agents/openai.yml is missing display_name`);
    }
    if (!parseYamlValue(content, "short_description")) {
      fail(`${name}: agents/openai.yml is missing short_description`);
    }
  }

  for (const file of markdownFiles(dir)) {
    checkLinks(name, dir, file);
  }
}

let skillCount = 0;
if (!isDirectory(skillsDir)) {
  fail("skills directory not found");
} else {
  const names = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  skillCount = names.length;
  if (names.length === 0) {
    fail("no skills found under skills/");
  }
  for (const name of names) {
    checkSkill(name, path.join(skillsDir, name));
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`skills: ${failure}`);
  process.exit(1);
}

console.log(`skills: validated ${skillCount} skill(s)`);
