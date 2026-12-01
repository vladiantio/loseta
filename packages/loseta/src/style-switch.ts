import { join } from "node:path";
import { writeConfig } from "./config.js";
import { hasFiles, hashFile, readTextIfExists, writeText } from "./fs.js";
import { writeIndex } from "./imports.js";
import type { InstallResult } from "./install.js";
import {
  installedNames,
  upsertManifestItem,
  writeManifest
} from "./manifest.js";
import { hasStyleMarker, mergeItemFiles, replaceStyleRegion } from "./merge.js";
import {
  applyLegacyMigration,
  migrateLegacyItem,
  removeLegacyStyleFiles
} from "./migrate.js";
import { availableStyles, isStyleName } from "./registry.js";
import type { ResolvedRegistryItem } from "./source-types.js";
import type { LosetaConfig, Manifest, Registry, RegistryItem } from "./types.js";

export interface StyleSwitchPlan {
  previous: string;
  nextConfig: LosetaConfig;
  items: RegistryItem[];
}

export type StyleSwitchResolution =
  | { status: "error"; message: string }
  | { status: "noop"; message: string }
  | { status: "switch"; plan: StyleSwitchPlan };

/**
 * Decides whether `loseta style <name>` can run. Pure: no filesystem access,
 * so the command policy is testable without a project.
 */
export function resolveStyleSwitch(
  registry: Registry,
  manifest: Manifest,
  config: LosetaConfig,
  name: string | undefined
): StyleSwitchResolution {
  const available = availableStyles(registry);
  if (!name) {
    return {
      status: "error",
      message: `Usage: loseta style <name>. Available styles: ${available.join(", ")}.`
    };
  }
  if (!isStyleName(registry, name)) {
    return {
      status: "error",
      message: `Unknown style: ${name}. Available styles: ${available.join(", ")}.`
    };
  }
  if (name === config.style) {
    return {
      status: "noop",
      message: `This project already uses the "${name}" style.`
    };
  }

  const installed = installedNames(manifest);
  const items = registry.items.filter(
    (item) =>
      installed.has(item.name) &&
      (item.type === "component" || item.type === "primitive")
  );
  if (items.length === 0) {
    return {
      status: "error",
      message: "No components are installed yet. Run `loseta add <component>` first."
    };
  }

  const urlItems = manifest.items
    .filter((item) => item.source)
    .map((item) => item.name);
  if (urlItems.length > 0) {
    return {
      status: "error",
      message: `Style switching is not available while URL-installed items are present: ${urlItems.join(
        ", "
      )}. Remove them or reinstall them from the official registry first.`
    };
  }

  if (name !== "nova") {
    const experimental = items
      .filter((item) => item.status === "experimental")
      .map((item) => item.name);
    if (experimental.length > 0) {
      return {
        status: "error",
        message: `Experimental components are Nova-only: ${experimental.join(
          ", "
        )}. Delete their files and manifest entries before switching styles, or stay on Nova.`
      };
    }
  }

  return {
    status: "switch",
    plan: {
      previous: config.style,
      nextConfig: { ...config, style: name },
      items
    }
  };
}

export interface StyleSwitchResult {
  result: InstallResult;
  kept: string[];
}

/**
 * Applies a resolved style switch: replaces the marked style region of each
 * merged file, keeps the base region, migrates legacy split installs, and
 * records the new style in loseta.json.
 */
export async function applyStyleSwitch(input: {
  projectRoot: string;
  registry: Registry;
  registryUrl: string;
  build: string;
  manifest: Manifest;
  plan: StyleSwitchPlan;
  items: ResolvedRegistryItem[];
}): Promise<StyleSwitchResult> {
  const kept: string[] = [];
  const written: string[] = [];
  const skipped: string[] = [];
  const migrated: string[] = [];
  const warnings: string[] = [];
  const manifest: Manifest = {
    registry: { url: input.registryUrl, build: input.build },
    items: [...input.manifest.items],
    behaviors: [...(input.manifest.behaviors ?? [])],
    behaviorEntries: [...(input.manifest.behaviorEntries ?? [])]
  };
  const previousConfig: LosetaConfig = {
    ...input.plan.nextConfig,
    style: input.plan.previous
  };

  for (const { item } of input.items) {
    const merged = mergeItemFiles(item);
    const absolute = join(
      input.projectRoot,
      input.plan.nextConfig.cssDir,
      merged.target
    );
    const existing = readTextIfExists(absolute);
    const marker = existing !== undefined && hasStyleMarker(existing);
    const installedItem = input.manifest.items.find(
      (entry) => entry.name === item.name
    );

    if (existing !== undefined && marker) {
      const next = replaceStyleRegion(
        existing,
        merged.stylePath,
        merged.styleContent
      );
      if (next === existing) {
        skipped.push(merged.target);
      } else {
        writeText(absolute, next);
        written.push(merged.target);
      }
      const cleanup = removeLegacyStyleFiles({
        projectRoot: input.projectRoot,
        config: previousConfig,
        installed: installedItem
      });
      if (cleanup.kept.length > 0) {
        warnings.push(
          `Left modified legacy style files in place: ${cleanup.kept.join(", ")}.`
        );
      }
    } else if (
      installedItem &&
      installedItem.layout !== "merged" &&
      existing !== undefined
    ) {
      const migration = migrateLegacyItem({
        projectRoot: input.projectRoot,
        config: previousConfig,
        item,
        installed: installedItem,
        preserveStyle: false
      });
      if (migration) {
        applyLegacyMigration({
          projectRoot: input.projectRoot,
          config: previousConfig,
          migration
        });
        written.push(merged.target);
        migrated.push(item.name);
        warnings.push(...migration.warnings);
      } else {
        kept.push(merged.target);
        continue;
      }
    } else if (existing === undefined) {
      writeText(absolute, merged.content);
      written.push(merged.target);
      const cleanup = removeLegacyStyleFiles({
        projectRoot: input.projectRoot,
        config: previousConfig,
        installed: installedItem
      });
      if (cleanup.kept.length > 0) {
        warnings.push(
          `Left modified legacy style files in place: ${cleanup.kept.join(", ")}.`
        );
      }
    } else {
      kept.push(merged.target);
      continue;
    }

    upsertManifestItem(manifest, {
      name: item.name,
      ...(installedItem?.source ? { source: installedItem.source } : {}),
      layout: "merged",
      files: [{ path: merged.target, hash: hashFile(absolute) }]
    });
  }

  if (hasFiles(join(input.projectRoot, input.plan.nextConfig.cssDir, "styles"))) {
    warnings.push(
      "The styles/ directory still contains untracked files from the split layout; review and remove them."
    );
  }

  writeManifest(input.projectRoot, manifest);
  writeIndex(input.projectRoot, input.plan.nextConfig, manifest, input.registry);
  writeConfig(input.projectRoot, input.plan.nextConfig);

  return {
    result: {
      manifest,
      written,
      skipped,
      installed: input.items.map(({ item }) => item.name),
      behaviorsWritten: [],
      behaviorsSkipped: [],
      migrated,
      warnings
    },
    kept
  };
}
