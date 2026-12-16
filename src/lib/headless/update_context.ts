import type { Config } from "@oclif/core";
import { HeadlessInteractionError } from "../../rendering/process/process_headless.js";
import { isHeadlessConfig } from "./config.js";

export function assertUpdateContextAllowed(
  config: Config,
  updateContext: boolean | undefined,
): void {
  if (isHeadlessConfig(config) && updateContext) {
    throw new HeadlessInteractionError(
      "Flag --update-context is not available when running headless",
    );
  }
}
