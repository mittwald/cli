import { Config } from "@oclif/core";

const headlessConfigs = new WeakSet<Config>();

export function markHeadlessConfig(config: Config): void {
  headlessConfigs.add(config);
}

export function isHeadlessConfig(config: Config): boolean {
  return headlessConfigs.has(config);
}
