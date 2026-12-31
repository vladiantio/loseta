import { defineCommand } from "../command.js";
import { pc } from "../colors.js";
import {
  behaviorDir,
  behaviorDirPath,
  behaviorIndexPath,
  configPath,
  fromProjectRoot,
  indexCssPath,
  readConfig
} from "../config.js";
import { REGISTRY_SCHEMA_URL } from "../constants.js";
import { manifestPath, readManifest } from "../manifest.js";
import { resolveRegistryUrl } from "../registry-url.js";
import type { LosetaConfig, Manifest, ManifestRegistry } from "../types.js";

export interface ProjectInfo {
  config: {
    style: string;
    cssDir: string;
    behaviorDir: string;
    entrypoint: string | null;
    registry: string;
  } | null;
  paths: {
    cwd: string;
    config: string;
    manifest: string;
    cssDir: string;
    indexCss: string;
    behaviorDir: string;
    behaviorIndex: string;
  } | null;
  items: string[];
  behaviors: string[];
  behaviorEntries: string[];
  registry: ManifestRegistry | null;
  links: {
    docs: string;
    components: string;
    schema: string;
  };
}

const LINKS = {
  docs: "https://loseta.vladiantio.com/docs",
  components: "https://loseta.vladiantio.com/docs/components",
  schema: REGISTRY_SCHEMA_URL
};

function sortStrings(values: string[] | undefined): string[] {
  return [...(values ?? [])].sort();
}

function configInfo(config: LosetaConfig): NonNullable<ProjectInfo["config"]> {
  const registry = resolveRegistryUrl({
    env: process.env.LOSETA_REGISTRY || undefined,
    config: config.registry
  });
  return {
    style: config.style,
    cssDir: config.cssDir,
    behaviorDir: behaviorDir(config),
    entrypoint: config.entrypoint ?? null,
    registry
  };
}

function pathsInfo(projectRoot: string, config: LosetaConfig): NonNullable<ProjectInfo["paths"]> {
  return {
    cwd: projectRoot,
    config: configPath(projectRoot),
    manifest: manifestPath(projectRoot),
    cssDir: fromProjectRoot(projectRoot, config.cssDir),
    indexCss: indexCssPath(projectRoot, config),
    behaviorDir: behaviorDirPath(projectRoot, config),
    behaviorIndex: behaviorIndexPath(projectRoot, config)
  };
}

/** Reads the local project contract without contacting the registry. */
export function collectInfo(projectRoot: string): ProjectInfo {
  const config = readConfig(projectRoot);
  if (!config) {
    return {
      config: null,
      paths: null,
      items: [],
      behaviors: [],
      behaviorEntries: [],
      registry: null,
      links: LINKS
    };
  }

  const manifest: Manifest | undefined = readManifest(projectRoot);
  return {
    config: configInfo(config),
    paths: pathsInfo(projectRoot, config),
    items: sortStrings(manifest?.items.map((item) => item.name)),
    behaviors: sortStrings(manifest?.behaviors),
    behaviorEntries: sortStrings(manifest?.behaviorEntries),
    registry: manifest?.registry ?? null,
    links: LINKS
  };
}

function printEntries(entries: Array<[string, string]>): void {
  const width = Math.max(...entries.map(([label]) => label.length));
  for (const [label, value] of entries) {
    console.log(`  ${pc.dim(label.padEnd(width))}  ${value}`);
  }
}

function printInfo(info: ProjectInfo): void {
  if (!info.config || !info.paths) {
    console.log("No loseta project found. Run `loseta init` to set up this project.");
    return;
  }

  console.log(pc.bold("Configuration"));
  printEntries([
    ["style", info.config.style],
    ["cssDir", info.config.cssDir],
    ["behaviorDir", info.config.behaviorDir],
    ["entrypoint", info.config.entrypoint ?? "-"],
    ["registry", info.config.registry]
  ]);

  console.log(`\n${pc.bold("Installed items")}`);
  console.log(info.items.length > 0 ? `  ${info.items.join(", ")}` : "  None.");

  console.log(`\n${pc.bold("Behaviors")}`);
  if (info.behaviors.length > 0) {
    const entries = new Set(info.behaviorEntries);
    for (const behavior of info.behaviors) {
      const kind = entries.has(behavior) ? "entry" : "support";
      console.log(`  ${behavior} ${pc.dim(`(${kind})`)}`);
    }
  } else {
    console.log("  None.");
  }

  console.log(`\n${pc.bold("Paths")}`);
  printEntries([
    ["cwd", info.paths.cwd],
    ["config", info.paths.config],
    ["manifest", info.paths.manifest],
    ["cssDir", info.paths.cssDir],
    ["indexCss", info.paths.indexCss],
    ["behaviorDir", info.paths.behaviorDir],
    ["behaviorIndex", info.paths.behaviorIndex]
  ]);
}

export const infoCommand = defineCommand({
  meta: {
    name: "info",
    description: "Show project configuration and installed items."
  },
  args: {
    json: {
      type: "boolean",
      description: "Print project information as JSON"
    }
  },
  run({ args }) {
    let info: ProjectInfo;
    try {
      info = collectInfo(process.cwd());
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
      return;
    }

    if (args.json) {
      console.log(JSON.stringify(info, null, 2));
      return;
    }
    printInfo(info);
  }
});
