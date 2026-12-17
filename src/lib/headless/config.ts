import { Config } from "@oclif/core";

const headlessConfigs = new WeakSet<Config>();

export function markHeadlessConfig(config: Config): void {
  headlessConfigs.add(config);
}

export function isHeadlessConfig(config: Config): boolean {
  return headlessConfigs.has(config);
}

export const HEADLESS_MAX_CONTENT_LENGTH = 16 * 1024 * 1024;
