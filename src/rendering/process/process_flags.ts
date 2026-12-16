import { ProcessRenderer } from "./process.js";
import { FancyProcessRenderer } from "./process_fancy.js";
import { Config, Flags } from "@oclif/core";
import { SilentProcessRenderer } from "./process_quiet.js";
import { InferredFlags } from "@oclif/core/interfaces";
import { SimpleProcessRenderer } from "./process_simple.js";
import { HeadlessProcessRenderer } from "./process_headless.js";
import { isHeadlessConfig } from "../../lib/headless/config.js";

export const processFlags = {
  quiet: Flags.boolean({
    char: "q",
    summary:
      "suppress process output and only display a machine-readable summary",
    description:
      "This flag controls if you want to see the process output or only a summary. When using <%= config.bin %> non-interactively (e.g. in scripts), you can use this flag to easily get the IDs of created resources for further processing.",
  }),
};

export type ProcessFlags = InferredFlags<typeof processFlags>;

/**
 * Create a ProcessRenderer based on the given flags and configuration. The
 * renderer is chosen in this order:
 *
 * - `HeadlessProcessRenderer` for headless invocations
 * - `SilentProcessRenderer` when the `quiet` flag is set
 * - `SimpleProcessRenderer` for non-interactive, non-TTY output
 * - `FancyProcessRenderer` for interactive terminal output
 *
 * Callers inside commands pass `this.config` so that headless invocations are
 * detected.
 *
 * @param flags
 * @param title
 * @param config
 */
export const makeProcessRenderer = (
  flags: ProcessFlags,
  title: string,
  config?: Config,
): ProcessRenderer => {
  if (config !== undefined && isHeadlessConfig(config)) {
    return new HeadlessProcessRenderer();
  }

  if (flags.quiet) {
    return new SilentProcessRenderer();
  }

  if (!process.stdout.isTTY) {
    return new SimpleProcessRenderer(title, process.stdout);
  }

  return new FancyProcessRenderer(title);
};
