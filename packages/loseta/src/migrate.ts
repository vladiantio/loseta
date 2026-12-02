import { dirname, join } from "node:path";
import {
  exists,
  hashFile,
  readTextIfExists,
  removeEmptyParents,
  removeFile,
  writeText
} from "./fs.js";
import { hasStyleLayer, hasStyleMarker, mergeLegacyFile } from "./merge.js";
import type {
  LosetaConfig,
  ManifestItem,
  RegistryItemPayload
} from "./types.js";

export interface LegacyMigration {
  target: string;
  content: string;
  /** Absolute paths of the legacy style files to remove. */
  remove: string[];
  warnings: string[];
}

/** Returns true when the manifest entry still tracks a split install. */
export function isLegacyManifestItem(item: ManifestItem | undefined): boolean {
  return Boolean(
    item &&
      item.layout !== "merged" &&
      item.files.some((file) => file.path.startsWith("styles/"))
  );
}

/**
 * Plans the migration of a split install into one merged file.
 *
 * Unmodified files are taken from the current payload; locally modified files
 * are preserved unless `overwrite` is set. A file that already contains a
 * style layer or the style marker is not treated as legacy.
 */
export function migrateLegacyItem(input: {
  projectRoot: string;
  config: LosetaConfig;
  item: RegistryItemPayload;
  installed: ManifestItem;
  overwrite?: boolean;
  preserveStyle?: boolean;
}): LegacyMigration | undefined {
  const { projectRoot, config, item, installed } = input;
  const baseFile = installed.files.find((file) => !file.path.startsWith("styles/"));
  if (!baseFile) return undefined;

  const baseAbsolute = join(projectRoot, config.cssDir, baseFile.path);
  const baseLocal = readTextIfExists(baseAbsolute);
  if (
    baseLocal !== undefined &&
    (hasStyleMarker(baseLocal) || hasStyleLayer(baseLocal))
  ) {
    return undefined;
  }

  const payloadBase = item.files.find((file) => file.role === "base");
  const payloadStyle = item.files.find((file) => file.role === "style");
  if (!payloadBase || !payloadStyle) return undefined;

  const styleFiles = installed.files.filter((file) =>
    file.path.startsWith("styles/")
  );
  const currentStyleFile =
    styleFiles.find((file) => file.path.startsWith(`styles/${config.style}/`)) ??
    styleFiles[0];
  const currentStyleAbsolute = currentStyleFile
    ? join(projectRoot, config.cssDir, currentStyleFile.path)
    : undefined;
  const currentStyleLocal =
    currentStyleAbsolute !== undefined
      ? readTextIfExists(currentStyleAbsolute)
      : undefined;

  const baseModified =
    baseLocal !== undefined && hashFile(baseAbsolute) !== baseFile.hash;
  const styleModified =
    currentStyleFile !== undefined &&
    currentStyleAbsolute !== undefined &&
    currentStyleLocal !== undefined &&
    hashFile(currentStyleAbsolute) !== currentStyleFile.hash;

  const preserve = !input.overwrite;
  const warnings: string[] = [];

  let baseContent = payloadBase.content;
  if (preserve && baseModified && baseLocal !== undefined) {
    baseContent = baseLocal;
    warnings.push(`Kept locally modified base in ${baseFile.path}.`);
  }

  let styleContent = payloadStyle.content;
  if (
    input.preserveStyle &&
    preserve &&
    styleModified &&
    currentStyleLocal !== undefined
  ) {
    styleContent = currentStyleLocal;
    warnings.push(
      `Kept locally modified style in ${currentStyleFile!.path}.`
    );
  } else if (!input.preserveStyle && styleModified) {
    warnings.push(
      `Discarded local style edits in ${currentStyleFile!.path}.`
    );
  }
  if (input.overwrite && (baseModified || styleModified)) {
    warnings.push(`Replaced locally modified files in ${baseFile.path}.`);
  }

  const remove: string[] = [];
  for (const file of styleFiles) {
    const absolute = join(projectRoot, config.cssDir, file.path);
    const modified = exists(absolute) && hashFile(absolute) !== file.hash;
    if (file === currentStyleFile || !modified) {
      remove.push(absolute);
    } else {
      warnings.push(`Left modified legacy style file in place: ${file.path}.`);
    }
  }

  return {
    target: baseFile.path,
    content: mergeLegacyFile(
      baseContent,
      payloadStyle.path,
      styleContent,
      payloadBase.path
    ),
    remove,
    warnings
  };
}

/** Writes a planned migration and removes the legacy style files. */
export function applyLegacyMigration(input: {
  projectRoot: string;
  config: LosetaConfig;
  migration: LegacyMigration;
}): void {
  const target = join(
    input.projectRoot,
    input.config.cssDir,
    input.migration.target
  );
  writeText(target, input.migration.content);
  const stop = join(input.projectRoot, input.config.cssDir);
  for (const path of input.migration.remove) {
    removeFile(path);
    removeEmptyParents(dirname(path), stop);
  }
}

export interface LegacyStyleRemovalPlan {
  /** Files that can be removed, with their manifest-relative paths. */
  remove: Array<{ path: string; absolute: string }>;
  /** Modified files that must stay on disk. */
  kept: string[];
}

/** Plans removal of the legacy style files tracked for an installed item. */
export function planLegacyStyleRemoval(input: {
  projectRoot: string;
  config: LosetaConfig;
  installed: ManifestItem | undefined;
}): LegacyStyleRemovalPlan {
  const remove: Array<{ path: string; absolute: string }> = [];
  const kept: string[] = [];
  for (const file of input.installed?.files ?? []) {
    if (!file.path.startsWith("styles/")) continue;
    const absolute = join(input.projectRoot, input.config.cssDir, file.path);
    if (exists(absolute) && hashFile(absolute) !== file.hash) {
      kept.push(file.path);
      continue;
    }
    remove.push({ path: file.path, absolute });
  }
  return { remove, kept };
}

/** Removes the files from a legacy cleanup plan and prunes empty parents. */
export function applyLegacyStyleRemoval(input: {
  projectRoot: string;
  config: LosetaConfig;
  plan: LegacyStyleRemovalPlan;
}): string[] {
  const stop = join(input.projectRoot, input.config.cssDir);
  const removed: string[] = [];
  for (const file of input.plan.remove) {
    removeFile(file.absolute);
    removeEmptyParents(dirname(file.absolute), stop);
    removed.push(file.path);
  }
  return removed;
}

/**
 * Removes the legacy style files tracked for an installed item. Modified files
 * are left in place so the caller can warn about them.
 */
export function removeLegacyStyleFiles(input: {
  projectRoot: string;
  config: LosetaConfig;
  installed: ManifestItem | undefined;
}): { removed: string[]; kept: string[] } {
  const plan = planLegacyStyleRemoval(input);
  return {
    removed: applyLegacyStyleRemoval({ ...input, plan }),
    kept: plan.kept
  };
}
