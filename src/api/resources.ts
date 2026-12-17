/** Public API of the mittwald CLI for plugins: helpers for API resources. */

import { parseEnvironmentVariables as parseEnvironmentVariablesWithHost } from "../lib/resources/container/containerconfig.js";
import { cliHostAccess } from "../lib/host/host.js";

export { getProjectShortIdFromUuid } from "../lib/resources/project/shortId.js";

/**
 * Parses environment variables from `--env` flags (KEY=VALUE, or KEY to take
 * the value from the process environment) and env files.
 *
 * @param envFlags Array of environment variable strings
 * @param envFiles Array of paths to env files
 * @returns An object containing environment variable key-value pairs
 */
export function parseEnvironmentVariables(
  envFlags: string[] = [],
  envFiles: string[] = [],
): Promise<Record<string, string>> {
  return parseEnvironmentVariablesWithHost(envFlags, envFiles, cliHostAccess);
}
