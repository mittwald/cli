import { HeadlessInteractionError } from "../../rendering/process/process_headless.js";

export type ParseEnvironmentVariablesOptions = {
  allowHostInput?: boolean;
  flag?: string;
};

/**
 * Parses environment variables from array and strips unnecessary quotes from
 * values.
 *
 * Supports both KEY=VALUE and KEY formats. For KEY entries, values are resolved
 * from sourceEnv (defaults to process.env), matching docker run behavior.
 *
 * @param envFlags Array of environment variable strings in KEY=VALUE or KEY
 *   format
 * @param sourceEnv Source environment for KEY passthrough entries
 * @param options Host input options; set allowHostInput to false to refuse KEY
 *   entries that would read the caller environment
 * @returns An object containing environment variable key-value pairs
 */
export function parseEnvironmentVariablesFromArray(
  envFlags: string[] = [],
  sourceEnv?: NodeJS.ProcessEnv,
  options: ParseEnvironmentVariablesOptions = {},
): Record<string, string> {
  const { allowHostInput = true, flag = "--env" } = options;

  const splitIntoKeyAndValue = (e: string): [string, string] => {
    const index = e.indexOf("=");
    if (index < 0) {
      const key = e.trim();
      if (!key) {
        throw new Error(`Invalid environment variable format: ${e}`);
      }

      if (!allowHostInput) {
        throw new HeadlessInteractionError(
          `Flag ${flag} cannot read ${key} from the caller environment when running headless; pass ${flag} ${key}=<value> instead`,
        );
      }

      const value = (sourceEnv ?? process.env)[key];
      if (value === undefined) {
        throw new Error(
          `Environment variable ${key} is not set in the caller environment. ` +
            `If you are using fish, export it first with: set -x ${key} <value>`,
        );
      }

      return [key, value];
    }

    const key = e.slice(0, index);
    const rawValue = e.slice(index + 1);

    // Remove enclosing quotes (if they exist)
    const isQuoted = rawValue.startsWith('"') && rawValue.endsWith('"');
    const value = isQuoted ? rawValue.slice(1, -1) : rawValue;

    return [key, value];
  };

  return Object.fromEntries(envFlags.map(splitIntoKeyAndValue));
}

/**
 * Parses environment variables from string. Called with .env file content.
 *
 * @param src String describing environment, .env file notation
 * @returns An object containing environment variable key-value pairs
 */
export function parseEnvironmentVariablesFromStr(
  src: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = src.toString().split("\n");
  for (const line of lines) {
    const match = line.match(/^([^=:#]+?)[=:](.*)/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      result[key] = value;
    }
  }
  return result;
}
