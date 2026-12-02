import { basename, dirname, join, relative, sep } from "node:path";
import {
  behaviorDirPath,
  behaviorIndexPath,
  indexCssPath
} from "./config.js";
import {
  exists,
  hashContent,
  hashFile,
  hasFiles,
  readTextIfExists,
  removeEmptyParents,
  removeFile,
  writeText
} from "./fs.js";
import {
  generateBehaviorIndex,
  generateIndex,
  writeBehaviorIndex,
  writeIndex
} from "./imports.js";
import { upsertManifestItem, writeManifest } from "./manifest.js";
import { hasStyleMarker, mergeItemFiles } from "./merge.js";
import {
  applyLegacyStyleRemoval,
  isLegacyManifestItem,
  migrateLegacyItem,
  planLegacyStyleRemoval
} from "./migrate.js";
import type { ResolvedRegistryItem } from "./source-types.js";
import type {
  InstallableFile,
  LosetaConfig,
  Manifest,
  ManifestFile,
  ManifestItem,
  Registry,
  RegistryBehavior,
  RegistryItemPayload
} from "./types.js";

export type ConflictResolution = "overwrite" | "keep";

export interface InstallOptions {
  projectRoot: string;
  config: LosetaConfig;
  /** Catalog used for diagnostics; files come from the payloads. */
  registry: Registry;
  /** Base URL recorded on the manifest. */
  registryUrl: string;
  /** Registry build recorded on the manifest. */
  build: string;
  manifest: Manifest;
  items: ResolvedRegistryItem[];
  /** Skip behavior files and the generated behavior index. */
  includeBehaviors?: boolean;
  /** Replace local edits during legacy migration instead of preserving them. */
  overwrite?: boolean;
  onConflict(
    file: InstallableFile,
    item: RegistryItemPayload
  ): ConflictResolution | Promise<ConflictResolution>;
}

export interface InstallResult {
  manifest: Manifest;
  written: string[];
  skipped: string[];
  installed: string[];
  behaviorsWritten: string[];
  behaviorsSkipped: string[];
  /** Items migrated from the split layout to the merged layout. */
  migrated: string[];
  warnings: string[];
}

export interface BehaviorInstallOptions {
  projectRoot: string;
  config: LosetaConfig;
  registry: Registry;
  manifest: Manifest;
  items: ResolvedRegistryItem[];
  /** Preview only: reclassify modified files as updates. */
  overwrite?: boolean;
  onConflict(
    file: RegistryBehavior,
    item: RegistryItemPayload
  ): ConflictResolution | Promise<ConflictResolution>;
}

export interface BehaviorInstallResult {
  manifest: Manifest;
  written: string[];
  skipped: string[];
}

export type PlanAction =
  | "create"
  | "update"
  | "identical"
  | "modified"
  | "delete";

export type PlanFileKind = "css" | "behavior" | "generated" | "legacy";

export interface PlanFile {
  /** Project-relative POSIX path used by previews and filters. */
  target: string;
  absolute: string;
  kind: PlanFileKind;
  action: PlanAction;
  /** Target reported by InstallResult and passed to onConflict. */
  installTarget: string;
  content?: string;
  existingContent?: string;
  item?: string;
  conflict?: InstallableFile;
  payload?: RegistryItemPayload;
  /** Write without asking; legacy migration already resolved its edits. */
  forceWrite?: boolean;
  /** Bound for removeEmptyParents when the file is deleted. */
  removeStop?: string;
}

export interface PlanItemFile {
  /** Target relative to the CSS directory, as recorded in the manifest. */
  target: string;
  absolute: string;
  plan: PlanFile;
}

export interface PlanItem {
  name: string;
  source?: string;
  installed?: ManifestItem;
  kind: "merged" | "files";
  merged?: {
    target: string;
    absolute: string;
    plan: PlanFile;
    marker: boolean;
    migration: boolean;
  };
  files?: PlanItemFile[];
}

export interface InstallPlan {
  files: PlanFile[];
  items: PlanItem[];
  installed: string[];
  migrated: string[];
  warnings: string[];
  /** Warnings emitted when a legacy cleanup would keep modified files. */
  cleanupWarnings: string[];
  /** Warnings about items still using the split layout. */
  legacyWarnings: string[];
  nextManifest: Manifest;
  includeBehaviors: boolean;
  behaviors: { installed: string[]; entries: string[] };
  behaviorOnly: boolean;
}

export type PlanInstallOptions = Omit<InstallOptions, "onConflict">;
export type PlanBehaviorOptions = Omit<BehaviorInstallOptions, "onConflict">;

type Outcome = "written" | "kept" | "identical";

function toPosix(path: string): string {
  return path.split(sep).join("/");
}

function projectRelative(projectRoot: string, absolute: string): string {
  return toPosix(relative(projectRoot, absolute));
}

function cssPath(projectRoot: string, config: LosetaConfig, target: string): string {
  return join(projectRoot, config.cssDir, target);
}

function behaviorTargetPath(
  projectRoot: string,
  config: LosetaConfig,
  behavior: RegistryBehavior
): string {
  return join(behaviorDirPath(projectRoot, config), basename(behavior.target));
}

/** Resolves the behavior entry set, tolerating manifests without the field. */
export function initialBehaviorEntries(
  manifest: Manifest,
  registry: Registry
): Set<string> {
  if (manifest.behaviorEntries) {
    return new Set(manifest.behaviorEntries);
  }
  const installed = new Set(manifest.behaviors ?? []);
  const entries = new Set<string>();
  for (const item of registry.items) {
    for (const behavior of item.behaviors ?? []) {
      if (behavior.kind === "entry" && installed.has(behavior.target)) {
        entries.add(behavior.target);
      }
    }
  }
  return entries;
}

function manifestHashes(manifest: Manifest): Map<string, string> {
  const hashes = new Map<string, string>();
  for (const item of manifest.items) {
    for (const file of item.files) hashes.set(file.path, file.hash);
  }
  return hashes;
}

function contentAction(input: {
  existing: string | undefined;
  content: string;
  manifestHash: string | undefined;
  overwrite: boolean;
}): PlanAction {
  if (input.existing === undefined) return "create";
  if (input.existing === input.content) return "identical";
  if (input.overwrite) return "update";
  if (
    input.manifestHash !== undefined &&
    hashContent(input.existing) === input.manifestHash
  ) {
    return "update";
  }
  return "modified";
}

function generatedAction(
  existing: string | undefined,
  content: string
): PlanAction {
  if (existing === undefined) return "create";
  return existing === content ? "identical" : "update";
}

function planFile(input: {
  projectRoot: string;
  absolute: string;
  kind: PlanFileKind;
  action: PlanAction;
  installTarget: string;
  content?: string;
  existingContent?: string;
  item?: string;
  conflict?: InstallableFile;
  payload?: RegistryItemPayload;
  forceWrite?: boolean;
}): PlanFile {
  return {
    target: projectRelative(input.projectRoot, input.absolute),
    absolute: input.absolute,
    kind: input.kind,
    action: input.action,
    installTarget: input.installTarget,
    ...(input.content !== undefined ? { content: input.content } : {}),
    ...(input.existingContent !== undefined
      ? { existingContent: input.existingContent }
      : {}),
    ...(input.item ? { item: input.item } : {}),
    ...(input.conflict ? { conflict: input.conflict } : {}),
    ...(input.payload ? { payload: input.payload } : {}),
    ...(input.forceWrite ? { forceWrite: true } : {})
  };
}

function mergedManifestItem(
  name: string,
  source: string | undefined,
  target: string,
  hash: string
): ManifestItem {
  return {
    name,
    ...(source ? { source } : {}),
    layout: "merged",
    files: [{ path: target, hash }]
  };
}

/** Warnings for items that still use the split layout. */
export function collectLegacyWarnings(
  manifest: Manifest,
  projectRoot: string,
  config: LosetaConfig
): string[] {
  const warnings: string[] = [];
  const legacyInstalled = manifest.items.filter((entry) =>
    isLegacyManifestItem(entry)
  );
  const legacyRegistry = legacyInstalled.filter((entry) => !entry.source);
  const legacyUrl = legacyInstalled.filter((entry) => entry.source);
  if (legacyRegistry.length > 0) {
    const names = legacyRegistry.slice(0, 5).map((entry) => entry.name);
    const extra =
      legacyRegistry.length > names.length
        ? ` and ${legacyRegistry.length - names.length} more`
        : "";
    warnings.push(
      `${legacyRegistry.length} item(s) still use the split layout: ${names.join(", ")}${extra}. Run \`loseta add all\` to migrate.`
    );
  }
  if (legacyUrl.length > 0) {
    const names = legacyUrl.slice(0, 5).map((entry) => entry.name);
    const extra =
      legacyUrl.length > names.length
        ? ` and ${legacyUrl.length - names.length} more`
        : "";
    warnings.push(
      `${legacyUrl.length} URL-installed item(s) still use the split layout: ${names.join(", ")}${extra}. Re-add them from their URL to migrate.`
    );
  }
  if (
    legacyInstalled.length === 0 &&
    hasFiles(join(projectRoot, config.cssDir, "styles"))
  ) {
    warnings.push(
      "The styles/ directory still contains untracked files from the split layout; review and remove them."
    );
  }
  return warnings;
}

function planBehaviorFiles(input: {
  projectRoot: string;
  config: LosetaConfig;
  items: ResolvedRegistryItem[];
  installed: Set<string>;
  entries: Set<string>;
  overwrite: boolean;
  files: PlanFile[];
  planned: Map<string, string>;
}): void {
  for (const { item } of input.items) {
    for (const behavior of item.behaviors ?? []) {
      const content = behavior.content;
      if (content === undefined) {
        throw new Error(`${item.name}: behavior ${behavior.path} has no content`);
      }
      input.installed.add(behavior.target);
      if (behavior.kind === "entry") {
        input.entries.add(behavior.target);
      }

      const absolute = behaviorTargetPath(input.projectRoot, input.config, behavior);
      const previous = input.planned.get(absolute);
      if (previous !== undefined) {
        if (previous !== content) {
          throw new Error(
            `Conflicting behavior content for ${behavior.target}.`
          );
        }
        continue;
      }
      input.planned.set(absolute, content);

      const existing = readTextIfExists(absolute);
      const action = contentAction({
        existing,
        content,
        manifestHash: undefined,
        overwrite: input.overwrite
      });
      input.files.push(
        planFile({
          projectRoot: input.projectRoot,
          absolute,
          kind: "behavior",
          action,
          installTarget: behavior.target,
          content,
          ...(existing !== undefined ? { existingContent: existing } : {}),
          item: item.name,
          conflict: behavior,
          payload: item
        })
      );
    }
  }
}

/**
 * Plans an install without writing files or asking for conflict decisions.
 * The apply step replays the plan and preserves the existing install behavior.
 */
export function planInstall(input: PlanInstallOptions): InstallPlan {
  const {
    projectRoot,
    config,
    registry,
    registryUrl,
    build,
    manifest: currentManifest,
    items,
    includeBehaviors = true,
    overwrite = false
  } = input;

  const entries = initialBehaviorEntries(currentManifest, registry);
  const manifest: Manifest = {
    registry: { url: registryUrl, build },
    items: [...currentManifest.items],
    behaviors: [...(currentManifest.behaviors ?? [])],
    behaviorEntries: [...entries]
  };
  const hashes = manifestHashes(currentManifest);
  const files: PlanFile[] = [];
  const planItems: PlanItem[] = [];
  const migrated: string[] = [];
  const warnings: string[] = [];
  const cleanupWarnings: string[] = [];

  for (const resolved of items) {
    const item = resolved.item;
    const installedItem = currentManifest.items.find(
      (entry) => entry.name === item.name
    );
    const isStyleBearing =
      item.type === "component" || item.type === "primitive";

    if (isStyleBearing) {
      const merged = mergeItemFiles(item);
      const absolute = cssPath(projectRoot, config, merged.target);
      const existing = readTextIfExists(absolute);
      const marker = existing !== undefined && hasStyleMarker(existing);
      const stop = join(projectRoot, config.cssDir);

      if (installedItem && installedItem.layout !== "merged" && !marker) {
        const migration = migrateLegacyItem({
          projectRoot,
          config,
          item,
          installed: installedItem,
          overwrite,
          preserveStyle: true
        });
        if (migration) {
          const file = planFile({
            projectRoot,
            absolute,
            kind: "css",
            action: "update",
            installTarget: merged.target,
            content: migration.content,
            ...(existing !== undefined ? { existingContent: existing } : {}),
            item: item.name,
            conflict: { target: merged.target, role: "merged" },
            payload: item,
            forceWrite: true
          });
          files.push(file);
          for (const path of migration.remove) {
            const existingContent = readTextIfExists(path);
            files.push({
              target: projectRelative(projectRoot, path),
              absolute: path,
              kind: "legacy",
              action: "delete",
              installTarget: toPosix(relative(stop, path)),
              item: item.name,
              removeStop: stop,
              ...(existingContent !== undefined ? { existingContent } : {})
            });
          }
          migrated.push(item.name);
          warnings.push(...migration.warnings);
          upsertManifestItem(
            manifest,
            mergedManifestItem(
              item.name,
              resolved.source,
              merged.target,
              hashContent(migration.content)
            )
          );
          planItems.push({
            name: item.name,
            ...(resolved.source ? { source: resolved.source } : {}),
            ...(installedItem ? { installed: installedItem } : {}),
            kind: "merged",
            merged: {
              target: merged.target,
              absolute,
              plan: file,
              marker,
              migration: true
            }
          });
          continue;
        }
      }

      const action = contentAction({
        existing,
        content: merged.content,
        manifestHash: hashes.get(merged.target),
        overwrite
      });
      const file = planFile({
        projectRoot,
        absolute,
        kind: "css",
        action,
        installTarget: merged.target,
        content: merged.content,
        ...(existing !== undefined ? { existingContent: existing } : {}),
        item: item.name,
        conflict: { target: merged.target, role: "merged" },
        payload: item
      });
      files.push(file);

      const cleanup =
        action !== "identical" || marker
          ? planLegacyStyleRemoval({
              projectRoot,
              config,
              installed: installedItem
            })
          : undefined;
      if (cleanup) {
        for (const removed of cleanup.remove) {
          const existingContent = readTextIfExists(removed.absolute);
          files.push({
            target: projectRelative(projectRoot, removed.absolute),
            absolute: removed.absolute,
            kind: "legacy",
            action: "delete",
            installTarget: removed.path,
            removeStop: stop,
            ...(existingContent !== undefined ? { existingContent } : {})
          });
        }
        if (cleanup.kept.length > 0) {
          cleanupWarnings.push(
            `Left modified legacy style files in place: ${cleanup.kept.join(", ")}.`
          );
        }
      }

      planItems.push({
        name: item.name,
        ...(resolved.source ? { source: resolved.source } : {}),
        ...(installedItem ? { installed: installedItem } : {}),
        kind: "merged",
        merged: {
          target: merged.target,
          absolute,
          plan: file,
          marker,
          migration: false
        }
      });

      if (action === "identical" && !marker) {
        const installedFiles = installedItem
          ? installedItem.files.map((entry) =>
              entry.path === merged.target
                ? { path: entry.path, hash: hashContent(existing ?? "") }
                : entry
            )
          : [];
        if (!installedFiles.some((entry) => entry.path === merged.target)) {
          installedFiles.push({
            path: merged.target,
            hash: hashContent(existing ?? "")
          });
        }
        upsertManifestItem(manifest, {
          name: item.name,
          ...(installedItem?.source ? { source: installedItem.source } : {}),
          ...(installedItem?.layout ? { layout: installedItem.layout } : {}),
          files: installedFiles
        });
      } else {
        upsertManifestItem(
          manifest,
          mergedManifestItem(
            item.name,
            resolved.source,
            merged.target,
            hashContent(merged.content)
          )
        );
      }
      continue;
    }

    const itemFiles: PlanItemFile[] = [];
    for (const file of item.files) {
      const content = file.content;
      if (content === undefined) {
        throw new Error(`${item.name}: file ${file.path} has no content`);
      }
      const absolute = cssPath(projectRoot, config, file.target);
      const existing = readTextIfExists(absolute);
      const action = contentAction({
        existing,
        content,
        manifestHash: hashes.get(file.target),
        overwrite
      });
      const planned = planFile({
        projectRoot,
        absolute,
        kind: "css",
        action,
        installTarget: file.target,
        content,
        ...(existing !== undefined ? { existingContent: existing } : {}),
        item: item.name,
        conflict: file,
        payload: item
      });
      files.push(planned);
      itemFiles.push({ target: file.target, absolute, plan: planned });
    }

    planItems.push({
      name: item.name,
      ...(resolved.source ? { source: resolved.source } : {}),
      ...(installedItem ? { installed: installedItem } : {}),
      kind: "files",
      files: itemFiles
    });
    upsertManifestItem(manifest, {
      name: item.name,
      ...(resolved.source ? { source: resolved.source } : {}),
      files: itemFiles.map((entry) => ({
        path: entry.target,
        hash: hashContent(entry.plan.content ?? "")
      }))
    });
  }

  const installedBehaviors = new Set(manifest.behaviors ?? []);
  if (includeBehaviors) {
    planBehaviorFiles({
      projectRoot,
      config,
      items,
      installed: installedBehaviors,
      entries,
      overwrite,
      files,
      planned: new Map()
    });
    manifest.behaviors = [...installedBehaviors].sort();
    manifest.behaviorEntries = [...entries].sort();

    if (entries.size > 0) {
      const absolute = behaviorIndexPath(projectRoot, config);
      const content = generateBehaviorIndex(entries);
      const existing = readTextIfExists(absolute);
      files.push(
        planFile({
          projectRoot,
          absolute,
          kind: "generated",
          action: generatedAction(existing, content),
          installTarget: projectRelative(projectRoot, absolute),
          content,
          ...(existing !== undefined ? { existingContent: existing } : {})
        })
      );
    }
  }

  const legacyWarnings = collectLegacyWarnings(manifest, projectRoot, config);

  const indexAbsolute = indexCssPath(projectRoot, config);
  const indexContent = generateIndex(manifest, config.style, registry);
  const indexExisting = readTextIfExists(indexAbsolute);
  files.push(
    planFile({
      projectRoot,
      absolute: indexAbsolute,
      kind: "generated",
      action: generatedAction(indexExisting, indexContent),
      installTarget: projectRelative(projectRoot, indexAbsolute),
      content: indexContent,
      ...(indexExisting !== undefined ? { existingContent: indexExisting } : {})
    })
  );

  return {
    files,
    items: planItems,
    installed: items.map(({ item }) => item.name),
    migrated,
    warnings,
    cleanupWarnings,
    legacyWarnings,
    nextManifest: manifest,
    includeBehaviors,
    behaviors: {
      installed: [...installedBehaviors].sort(),
      entries: [...entries].sort()
    },
    behaviorOnly: false
  };
}

/** Plans a behavior-only backfill without writing files. */
export function planBehaviorInstall(input: PlanBehaviorOptions): InstallPlan {
  const {
    projectRoot,
    config,
    registry,
    manifest: currentManifest,
    items,
    overwrite = false
  } = input;

  const entries = initialBehaviorEntries(currentManifest, registry);
  const manifest: Manifest = {
    ...(currentManifest.registry ? { registry: currentManifest.registry } : {}),
    items: [...currentManifest.items],
    behaviors: [...(currentManifest.behaviors ?? [])],
    behaviorEntries: [...entries]
  };
  const files: PlanFile[] = [];
  const installed = new Set(manifest.behaviors ?? []);

  planBehaviorFiles({
    projectRoot,
    config,
    items,
    installed,
    entries,
    overwrite,
    files,
    planned: new Map()
  });

  manifest.behaviors = [...installed].sort();
  manifest.behaviorEntries = [...entries].sort();

  if (entries.size > 0) {
    const absolute = behaviorIndexPath(projectRoot, config);
    const content = generateBehaviorIndex(entries);
    const existing = readTextIfExists(absolute);
    files.push(
      planFile({
        projectRoot,
        absolute,
        kind: "generated",
        action: generatedAction(existing, content),
        installTarget: projectRelative(projectRoot, absolute),
        content,
        ...(existing !== undefined ? { existingContent: existing } : {})
      })
    );
  }

  return {
    files,
    items: [],
    installed: items.map(({ item }) => item.name),
    migrated: [],
    warnings: [],
    cleanupWarnings: [],
    legacyWarnings: [],
    nextManifest: manifest,
    includeBehaviors: true,
    behaviors: {
      installed: [...installed].sort(),
      entries: [...entries].sort()
    },
    behaviorOnly: true
  };
}

interface AppliedFiles {
  written: string[];
  skipped: string[];
  behaviorsWritten: string[];
  behaviorsSkipped: string[];
  outcomes: Map<string, Outcome>;
}

async function applyPlanFiles(
  plan: InstallPlan,
  onConflict: InstallOptions["onConflict"]
): Promise<AppliedFiles> {
  const written: string[] = [];
  const skipped: string[] = [];
  const behaviorsWritten: string[] = [];
  const behaviorsSkipped: string[] = [];
  const outcomes = new Map<string, Outcome>();

  for (const file of plan.files) {
    if (file.kind === "generated" || file.kind === "legacy") continue;

    if (file.action === "identical") {
      outcomes.set(file.absolute, "identical");
      skipped.push(file.installTarget);
      if (file.kind === "behavior") behaviorsSkipped.push(file.installTarget);
      continue;
    }

    if (file.action === "create") {
      writeText(file.absolute, file.content ?? "");
      outcomes.set(file.absolute, "written");
      written.push(file.installTarget);
      if (file.kind === "behavior") behaviorsWritten.push(file.installTarget);
      continue;
    }

    const resolution =
      file.forceWrite
        ? "overwrite"
        : file.conflict && file.payload
          ? await onConflict(file.conflict, file.payload)
          : "keep";
    if (resolution === "overwrite") {
      writeText(file.absolute, file.content ?? "");
      outcomes.set(file.absolute, "written");
      written.push(file.installTarget);
      if (file.kind === "behavior") behaviorsWritten.push(file.installTarget);
    } else {
      outcomes.set(file.absolute, "kept");
      skipped.push(file.installTarget);
      if (file.kind === "behavior") behaviorsSkipped.push(file.installTarget);
    }
  }

  return { written, skipped, behaviorsWritten, behaviorsSkipped, outcomes };
}

function removePlannedFile(file: PlanFile): void {
  removeFile(file.absolute);
  if (file.removeStop) {
    removeEmptyParents(dirname(file.absolute), file.removeStop);
  }
}

function finalizeManifest(
  plan: InstallPlan,
  input: InstallOptions,
  outcomes: Map<string, Outcome>
): Manifest {
  const manifest: Manifest = {
    registry: { url: input.registryUrl, build: input.build },
    items: [...input.manifest.items],
    behaviors: [...(input.manifest.behaviors ?? [])],
    behaviorEntries: [...initialBehaviorEntries(input.manifest, input.registry)]
  };

  for (const item of plan.items) {
    if (item.kind === "merged" && item.merged) {
      const merged = item.merged;
      if (merged.migration) {
        upsertManifestItem(
          manifest,
          mergedManifestItem(
            item.name,
            item.source,
            merged.target,
            hashFile(merged.absolute)
          )
        );
        continue;
      }

      const outcome = outcomes.get(merged.absolute) ?? "kept";
      if (outcome === "written" || merged.marker) {
        upsertManifestItem(
          manifest,
          mergedManifestItem(
            item.name,
            item.source,
            merged.target,
            hashFile(merged.absolute)
          )
        );
      } else {
        const files: ManifestFile[] = item.installed
          ? item.installed.files.map((file) =>
              file.path === merged.target
                ? { path: file.path, hash: hashFile(merged.absolute) }
                : file
            )
          : [];
        if (!files.some((file) => file.path === merged.target)) {
          files.push({
            path: merged.target,
            hash: hashFile(merged.absolute)
          });
        }
        upsertManifestItem(manifest, {
          name: item.name,
          ...(item.installed?.source ? { source: item.installed.source } : {}),
          ...(item.installed?.layout ? { layout: item.installed.layout } : {}),
          files
        });
      }
      continue;
    }

    if (item.kind === "files" && item.files) {
      upsertManifestItem(manifest, {
        name: item.name,
        ...(item.source ? { source: item.source } : {}),
        files: item.files.map((file) => ({
          path: file.target,
          hash: hashFile(file.absolute)
        }))
      });
    }
  }

  if (plan.includeBehaviors) {
    manifest.behaviors = [...plan.behaviors.installed].sort();
    manifest.behaviorEntries = [...plan.behaviors.entries].sort();
  }

  return manifest;
}

/** Applies a planned behavior backfill without touching CSS files. */
export async function applyBehaviorInstall(
  plan: InstallPlan,
  input: BehaviorInstallOptions
): Promise<BehaviorInstallResult> {
  const applied = await applyPlanFiles(plan, input.onConflict);
  writeManifest(input.projectRoot, plan.nextManifest);
  writeBehaviorIndex(
    input.projectRoot,
    input.config,
    plan.nextManifest.behaviorEntries ?? []
  );
  return {
    manifest: plan.nextManifest,
    written: applied.written,
    skipped: applied.skipped
  };
}

/** Applies a planned install, asking for conflict decisions as it writes. */
export async function applyInstall(
  plan: InstallPlan,
  input: InstallOptions
): Promise<InstallResult> {
  const applied = await applyPlanFiles(plan, input.onConflict);
  const cleanupWarnings: string[] = [];

  for (const item of plan.items) {
    if (item.kind !== "merged" || !item.merged) continue;
    const merged = item.merged;
    if (merged.migration) {
      for (const file of plan.files) {
        if (
          file.kind === "legacy" &&
          file.item === item.name &&
          file.action === "delete"
        ) {
          removePlannedFile(file);
        }
      }
      continue;
    }

    const outcome = applied.outcomes.get(merged.absolute) ?? "kept";
    if (outcome === "written" || merged.marker) {
      const cleanup = planLegacyStyleRemoval({
        projectRoot: input.projectRoot,
        config: input.config,
        installed: item.installed
      });
      applyLegacyStyleRemoval({
        projectRoot: input.projectRoot,
        config: input.config,
        plan: cleanup
      });
      if (cleanup.kept.length > 0) {
        cleanupWarnings.push(
          `Left modified legacy style files in place: ${cleanup.kept.join(", ")}.`
        );
      }
    }
  }

  const manifest = finalizeManifest(plan, input, applied.outcomes);
  const legacyWarnings = collectLegacyWarnings(
    manifest,
    input.projectRoot,
    input.config
  );
  const warnings = [
    ...plan.warnings,
    ...cleanupWarnings,
    ...legacyWarnings
  ];

  writeManifest(input.projectRoot, manifest);
  writeIndex(input.projectRoot, input.config, manifest, input.registry);
  if (plan.includeBehaviors) {
    writeBehaviorIndex(
      input.projectRoot,
      input.config,
      manifest.behaviorEntries ?? []
    );
  }

  return {
    manifest,
    written: applied.written,
    skipped: applied.skipped,
    installed: plan.installed,
    behaviorsWritten: applied.behaviorsWritten,
    behaviorsSkipped: applied.behaviorsSkipped,
    migrated: plan.migrated,
    warnings
  };
}
