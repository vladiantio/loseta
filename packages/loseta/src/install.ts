import {
  applyBehaviorInstall,
  applyInstall,
  planBehaviorInstall,
  planInstall
} from "./plan.js";
import type {
  BehaviorInstallOptions,
  BehaviorInstallResult,
  InstallOptions,
  InstallResult
} from "./plan.js";

export type {
  BehaviorInstallOptions,
  BehaviorInstallResult,
  ConflictResolution,
  InstallOptions,
  InstallResult
} from "./plan.js";

/**
 * Writes the resolved item payloads, updates the manifest and regenerates
 * index.css. Identical files are skipped without consulting onConflict; a
 * conflict is a target whose hash differs from the registry payload.
 */
export async function installItems(
  options: InstallOptions
): Promise<InstallResult> {
  return applyInstall(planInstall(options), options);
}

/** Backfills behavior files for items that are already tracked. */
export async function installBehaviors(
  options: BehaviorInstallOptions
): Promise<BehaviorInstallResult> {
  return applyBehaviorInstall(planBehaviorInstall(options), options);
}
