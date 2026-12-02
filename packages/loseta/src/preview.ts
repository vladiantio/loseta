import { pc } from "./colors.js";
import { unifiedDiff } from "./diff.js";
import type { InstallPlan, PlanAction, PlanFile } from "./plan.js";

export type PreviewMode = "summary" | "diff" | "view";

export interface PreviewOptions {
  items: string[];
  mode: PreviewMode;
  filter?: string;
  maxOverview?: number;
}

const DEFAULT_MAX_OVERVIEW = 5;

const ACTION_GLYPH: Record<PlanAction, string> = {
  create: "+",
  update: "~",
  identical: "=",
  modified: "!",
  delete: "-"
};

const ACTION_LABEL: Record<PlanAction, string> = {
  create: "create",
  update: "update",
  identical: "identical",
  modified: "modified",
  delete: "delete"
};

const ACTION_ORDER: Record<PlanAction, number> = {
  create: 0,
  modified: 1,
  update: 2,
  delete: 3,
  identical: 4
};

function actionColor(action: PlanAction, value: string): string {
  switch (action) {
    case "create":
      return pc.green(value);
    case "update":
      return pc.cyan(value);
    case "modified":
      return pc.yellow(value);
    case "delete":
      return pc.red(value);
    case "identical":
      return pc.dim(value);
  }
}

function header(items: string[]): string {
  return `loseta add ${items.length > 0 ? items.join(" ") : "<items>"} (dry run)`;
}

function contentLines(content: string | undefined): string[] {
  if (!content) return [];
  const lines = content.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function collectWarnings(plan: InstallPlan): string[] {
  return [
    ...new Set([
      ...plan.warnings,
      ...plan.cleanupWarnings,
      ...plan.legacyWarnings
    ])
  ];
}

function modifiedNote(plan: InstallPlan): string | undefined {
  return plan.files.some((file) => file.action === "modified")
    ? "Files marked modified prompt on apply; --overwrite replaces them, --yes keeps them."
    : undefined;
}

function formatFileLine(
  file: PlanFile,
  maxPathLength: number
): string {
  const path = file.action === "identical" ? pc.dim(file.target) : file.target;
  const padding = " ".repeat(
    Math.max(1, maxPathLength - file.target.length + 2)
  );
  return `  ${actionColor(file.action, ACTION_GLYPH[file.action])} ${path}${padding}${actionColor(
    file.action,
    ACTION_LABEL[file.action]
  )}`;
}

function formatSection(title: string, files: PlanFile[]): string[] {
  if (files.length === 0) return [];
  const maxPathLength = Math.max(...files.map((file) => file.target.length));
  return [
    pc.bold(`${title} (${files.length})`),
    ...files.map((file) => formatFileLine(file, maxPathLength)),
    ""
  ];
}

function formatSummary(
  plan: InstallPlan,
  items: string[]
): string[] {
  const lines: string[] = [header(items), ""];
  const files = plan.files;

  if (files.length === 0) {
    lines.push("No changes.", "");
  } else {
    lines.push(
      ...formatSection(
        "Files",
        files.filter((file) => file.kind === "css")
      ),
      ...formatSection(
        "Behavior",
        files.filter((file) => file.kind === "behavior")
      ),
      ...formatSection(
        "Generated",
        files.filter((file) => file.kind === "generated")
      ),
      ...formatSection(
        "Cleanup",
        files.filter((file) => file.kind === "legacy")
      )
    );
  }

  if (plan.migrated.length > 0) {
    lines.push(pc.bold(`Migration (${plan.migrated.length})`));
    for (const name of plan.migrated) {
      lines.push(`  ${pc.cyan("~")} ${name}  merged layout`);
    }
    lines.push("");
  }

  lines.push(
    pc.bold("Manifest"),
    `  ${plan.installed.length} item(s), ${plan.behaviors.installed.length} behavior(s)`,
    ""
  );

  const warnings = collectWarnings(plan);
  if (warnings.length > 0) {
    lines.push(pc.bold("Warnings"));
    for (const warning of warnings) {
      lines.push(`  ${pc.yellow("▲")} ${warning}`);
    }
    lines.push("");
  }

  const note = modifiedNote(plan);
  if (note) {
    lines.push(note, "");
  }

  lines.push(
    pc.dim("Run without --dry-run to apply."),
    pc.dim("Use --diff or --view for details."),
    ""
  );
  return lines;
}

function selectFiles(
  files: PlanFile[],
  filter: string | undefined
): PlanFile[] {
  if (!filter) return files;
  const normalized = filter.split("\\").join("/");
  const exact = files.filter((file) => file.target === normalized);
  if (exact.length > 0) return exact;
  return files.filter((file) => file.target.includes(normalized));
}

function overviewFiles(files: PlanFile[], limit: number): PlanFile[] {
  return [...files]
    .sort((a, b) => ACTION_ORDER[a.action] - ACTION_ORDER[b.action])
    .slice(0, limit);
}

function colorDiffLine(line: string): string {
  if (line.startsWith("@@")) return pc.cyan(line);
  if (line.startsWith("---") || line.startsWith("+++")) return pc.dim(line);
  if (line.startsWith("+")) return pc.green(line);
  if (line.startsWith("-")) return pc.red(line);
  if (line.startsWith("\\")) return pc.yellow(line);
  return pc.dim(line);
}

function formatDiffFile(file: PlanFile): string[] {
  const lines: string[] = [
    `  ${actionColor(file.action, ACTION_GLYPH[file.action])} ${pc.bold(
      file.target
    )} (${actionColor(file.action, ACTION_LABEL[file.action])})`
  ];

  if (file.action === "identical") {
    lines.push(`  ${pc.dim("No changes.")}`, "");
    return lines;
  }

  if (file.action === "create") {
    for (const line of contentLines(file.content)) {
      lines.push(pc.green(`+${line}`));
    }
    lines.push("");
    return lines;
  }

  if (file.action === "delete") {
    for (const line of contentLines(file.existingContent)) {
      lines.push(pc.red(`-${line}`));
    }
    lines.push("");
    return lines;
  }

  const diff = unifiedDiff(file.existingContent ?? "", file.content ?? "", {
    oldPath: `a/${file.target}`,
    newPath: `b/${file.target}`
  });
  for (const line of diff) lines.push(colorDiffLine(line));
  lines.push("");
  return lines;
}

function formatViewFile(file: PlanFile): string[] {
  const content =
    file.action === "delete" ? file.existingContent : file.content;
  const lines = [
    `  ${actionColor(file.action, ACTION_GLYPH[file.action])} ${pc.bold(
      file.target
    )} (${actionColor(file.action, ACTION_LABEL[file.action])}, ${
      contentLines(content).length
    } lines)`
  ];
  const body = contentLines(content);
  if (body.length === 0) {
    lines.push(`  ${pc.dim("(empty)")}`);
  } else {
    lines.push(...body);
  }
  lines.push("");
  return lines;
}

function formatFiltered(
  plan: InstallPlan,
  items: string[],
  mode: "diff" | "view",
  filter: string,
  matches: PlanFile[]
): string[] {
  const lines: string[] = [header(items), ""];
  if (matches.length === 0) {
    lines.push(
      `  ${pc.yellow(`No file matching "${filter}" found.`)}`,
      ""
    );
  } else {
    for (const file of matches) {
      lines.push(
        ...(mode === "diff" ? formatDiffFile(file) : formatViewFile(file))
      );
    }
  }

  const warnings = collectWarnings(plan);
  if (warnings.length > 0) {
    lines.push(pc.bold("Warnings"));
    for (const warning of warnings) {
      lines.push(`  ${pc.yellow("▲")} ${warning}`);
    }
    lines.push("");
  }

  const note = modifiedNote(plan);
  if (note) lines.push(note, "");

  lines.push(
    pc.dim("Run without --dry-run, --diff or --view to apply."),
    ""
  );
  return lines;
}

function formatOverview(
  plan: InstallPlan,
  items: string[],
  mode: "diff" | "view",
  limit: number
): string[] {
  const files = overviewFiles(plan.files, limit);
  const lines: string[] = [header(items), ""];

  if (files.length === 0) {
    lines.push("No changes.", "");
  } else {
    for (const file of files) {
      lines.push(
        ...(mode === "diff" ? formatDiffFile(file) : formatViewFile(file))
      );
    }
  }

  if (plan.files.length > files.length) {
    lines.push(
      pc.dim(
        `Showing ${files.length} of ${plan.files.length} files. Use --${mode}=<path> to focus one.`
      ),
      ""
    );
  }

  const warnings = collectWarnings(plan);
  if (warnings.length > 0) {
    lines.push(pc.bold("Warnings"));
    for (const warning of warnings) {
      lines.push(`  ${pc.yellow("▲")} ${warning}`);
    }
    lines.push("");
  }

  const note = modifiedNote(plan);
  if (note) lines.push(note, "");

  lines.push(
    pc.dim("Run without --dry-run, --diff or --view to apply."),
    ""
  );
  return lines;
}

/** Formats a plan for the terminal. */
export function formatPreview(
  plan: InstallPlan,
  options: PreviewOptions
): string {
  const maxOverview = options.maxOverview ?? DEFAULT_MAX_OVERVIEW;
  if (options.mode === "summary") {
    return `${formatSummary(plan, options.items).join("\n")}\n`;
  }

  const matches = selectFiles(plan.files, options.filter);
  const lines = options.filter
    ? formatFiltered(plan, options.items, options.mode, options.filter, matches)
    : formatOverview(plan, options.items, options.mode, maxOverview);
  return `${lines.join("\n")}\n`;
}
