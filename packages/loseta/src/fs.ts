import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  rmdirSync,
  writeFileSync
} from "node:fs";
import { dirname, join, sep } from "node:path";

export function exists(path: string): boolean {
  return existsSync(path);
}

export function ensureDir(path: string): void {
  mkdirSync(path, { recursive: true });
}

export function readText(path: string): string {
  return readFileSync(path, "utf8");
}

export function readTextIfExists(path: string): string | undefined {
  return existsSync(path) ? readText(path) : undefined;
}

export function writeText(path: string, content: string): void {
  ensureDir(dirname(path));
  writeFileSync(path, content, "utf8");
}

export function copyFile(from: string, to: string): void {
  ensureDir(dirname(to));
  copyFileSync(from, to);
}

export function hashContent(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

export function hashFile(path: string): string {
  return hashContent(readFileSync(path));
}

/** Returns true when the directory exists and contains at least one file. */
export function hasFiles(path: string): boolean {
  if (!existsSync(path)) return false;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isFile()) return true;
    if (entry.isDirectory() && hasFiles(join(path, entry.name))) return true;
  }
  return false;
}

/** Removes a file when present. */
export function removeFile(path: string): void {
  rmSync(path, { force: true });
}

/**
 * Removes empty directories from `start` up to, but not including, `stop`.
 * Stops at the first directory that is not empty.
 */
export function removeEmptyParents(start: string, stop: string): void {
  let current = start;
  while (current !== stop && current.startsWith(`${stop}${sep}`)) {
    try {
      rmdirSync(current);
    } catch {
      return;
    }
    current = dirname(current);
  }
}
