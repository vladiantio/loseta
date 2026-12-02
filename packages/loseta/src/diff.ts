export type DiffLineKind = "context" | "added" | "removed";

export interface DiffEntry {
  kind: DiffLineKind;
  text: string;
}

export interface UnifiedDiffOptions {
  context?: number;
  oldPath?: string;
  newPath?: string;
}

const NO_NEWLINE = "\u0000loseta:no-newline";

/** Splits text into display lines, preserving a missing trailing newline. */
function splitLines(text: string): string[] {
  if (text.length === 0) return [];
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") {
    lines.pop();
  } else {
    lines.push(NO_NEWLINE);
  }
  return lines;
}

function displayLine(line: string): string {
  return line === NO_NEWLINE ? "\\ No newline at end of file" : line;
}

/** Computes a line diff with a bounded LCS and a coarse fallback for huge files. */
export function diffEntries(oldText: string, newText: string): DiffEntry[] {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);
  const n = oldLines.length;
  const m = newLines.length;

  if (n === 0) {
    return newLines.map((text) => ({ kind: "added", text }));
  }
  if (m === 0) {
    return oldLines.map((text) => ({ kind: "removed", text }));
  }

  if (n * m > 4_000_000) {
    return coarseDiff(oldLines, newLines);
  }

  const dp: Uint32Array[] = Array.from(
    { length: n + 1 },
    () => new Uint32Array(m + 1)
  );
  for (let i = 1; i <= n; i += 1) {
    const row = dp[i]!;
    const previous = dp[i - 1]!;
    for (let j = 1; j <= m; j += 1) {
      row[j] =
        oldLines[i - 1] === newLines[j - 1]
          ? previous[j - 1]! + 1
          : Math.max(previous[j]!, row[j - 1]!);
    }
  }

  const entries: DiffEntry[] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (oldLines[i - 1] === newLines[j - 1]) {
      entries.push({ kind: "context", text: oldLines[i - 1]! });
      i -= 1;
      j -= 1;
    } else if (dp[i - 1]![j]! >= dp[i]![j - 1]!) {
      entries.push({ kind: "removed", text: oldLines[i - 1]! });
      i -= 1;
    } else {
      entries.push({ kind: "added", text: newLines[j - 1]! });
      j -= 1;
    }
  }
  while (i > 0) {
    entries.push({ kind: "removed", text: oldLines[i - 1]! });
    i -= 1;
  }
  while (j > 0) {
    entries.push({ kind: "added", text: newLines[j - 1]! });
    j -= 1;
  }

  return orderChanges(entries.reverse());
}

/** Keeps removals before additions within each change group. */
function orderChanges(entries: DiffEntry[]): DiffEntry[] {
  const ordered: DiffEntry[] = [];
  let removed: DiffEntry[] = [];
  let added: DiffEntry[] = [];

  const flush = () => {
    ordered.push(...removed, ...added);
    removed = [];
    added = [];
  };

  for (const entry of entries) {
    if (entry.kind === "context") {
      flush();
      ordered.push(entry);
    } else if (entry.kind === "removed") {
      removed.push(entry);
    } else {
      added.push(entry);
    }
  }
  flush();
  return ordered;
}

function coarseDiff(oldLines: string[], newLines: string[]): DiffEntry[] {
  let start = 0;
  while (
    start < oldLines.length &&
    start < newLines.length &&
    oldLines[start] === newLines[start]
  ) {
    start += 1;
  }

  let oldEnd = oldLines.length;
  let newEnd = newLines.length;
  while (
    oldEnd > start &&
    newEnd > start &&
    oldLines[oldEnd - 1] === newLines[newEnd - 1]
  ) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  return [
    ...oldLines.slice(0, start).map((text) => ({ kind: "context" as const, text })),
    ...oldLines.slice(start, oldEnd).map((text) => ({ kind: "removed" as const, text })),
    ...newLines.slice(start, newEnd).map((text) => ({ kind: "added" as const, text })),
    ...oldLines
      .slice(oldEnd)
      .map((text) => ({ kind: "context" as const, text }))
  ];
}

/** Renders a unified diff, or an empty array when both texts are equal. */
export function unifiedDiff(
  oldText: string,
  newText: string,
  options: UnifiedDiffOptions = {}
): string[] {
  if (oldText === newText) return [];

  const entries = diffEntries(oldText, newText);
  const context = options.context ?? 3;
  const ranges: Array<{ start: number; end: number }> = [];

  for (let index = 0; index < entries.length; index += 1) {
    if (entries[index]!.kind === "context") continue;
    const start = Math.max(0, index - context);
    const end = Math.min(entries.length - 1, index + context);
    const previous = ranges[ranges.length - 1];
    if (previous && start <= previous.end + 1) {
      previous.end = Math.max(previous.end, end);
    } else {
      ranges.push({ start, end });
    }
  }

  if (ranges.length === 0) return [];

  const oldBefore = new Array<number>(entries.length + 1).fill(0);
  const newBefore = new Array<number>(entries.length + 1).fill(0);
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index]!;
    oldBefore[index + 1] = oldBefore[index]! + (entry.kind === "added" ? 0 : 1);
    newBefore[index + 1] =
      newBefore[index]! + (entry.kind === "removed" ? 0 : 1);
  }

  const lines: string[] = [];
  if (options.oldPath) lines.push(`--- ${options.oldPath}`);
  if (options.newPath) lines.push(`+++ ${options.newPath}`);

  for (const range of ranges) {
    const oldCount = oldBefore[range.end + 1]! - oldBefore[range.start]!;
    const newCount = newBefore[range.end + 1]! - newBefore[range.start]!;
    const oldStart =
      oldCount === 0 ? oldBefore[range.start]! : oldBefore[range.start]! + 1;
    const newStart =
      newCount === 0 ? newBefore[range.start]! : newBefore[range.start]! + 1;
    lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`);

    for (let index = range.start; index <= range.end; index += 1) {
      const entry = entries[index]!;
      const prefix =
        entry.kind === "added" ? "+" : entry.kind === "removed" ? "-" : " ";
      lines.push(
        entry.text === NO_NEWLINE
          ? "\\ No newline at end of file"
          : `${prefix}${displayLine(entry.text)}`
      );
    }
  }

  return lines;
}
