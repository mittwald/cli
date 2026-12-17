import { Flags, Interfaces } from "@oclif/core";
import { getTokenFilename, readApiToken } from "../auth/token.js";
import { CoreBaseCommand } from "./CoreBaseCommand.js";
import { createApiClient } from "../apiutil/createApiClient.js";
import { configureAxiosBaseURL } from "../apiutil/api_baseurl.js";
import NoTokenFoundError from "../error/NoTokenFoundError.js";
import { isHeadlessConfig } from "../headless/config.js";
import { headlessFlagBehavior, withHeadless } from "../headless/flags.js";
import {
  HeadlessInteractionError,
  type HeadlessInteraction,
} from "../../rendering/process/process_headless.js";
import {
  makeProcessRenderer,
  type ProcessFlags,
} from "../../rendering/process/process_flags.js";
import type { ProcessRenderer } from "../../rendering/process/process.js";

function headlessParserFlags<T extends Record<string, unknown>>(
  flags: T | undefined,
): T | undefined {
  if (flags === undefined) {
    return undefined;
  }

  const projected: Record<string, unknown> = {};
  for (const [name, flag] of Object.entries(flags)) {
    const behavior = headlessFlagBehavior(flag);
    if (behavior === "reject") {
      continue;
    }

    if (
      typeof flag === "object" &&
      flag !== null &&
      ("env" in flag || typeof behavior === "object")
    ) {
      const parserFlag: Record<string, unknown> = {
        ...flag,
        ...(typeof behavior === "object" && behavior),
      };
      delete parserFlag.env;
      projected[name] = parserFlag;
    } else {
      projected[name] = flag;
    }
  }

  return projected as T;
}

function hasFlagValue(value: unknown): boolean {
  return value !== undefined && value !== false && value !== "";
}

/** Base command class for authenticated commands that includes the --token flag. */
export abstract class BaseCommand extends CoreBaseCommand {
  static baseFlags = {
    token: withHeadless(
      Flags.string({
        description:
          "API token to use for authentication (overrides environment and config file). NOTE: watch out that tokens passed via this flag might be logged in your shell history.",
        required: false,
        helpGroup: "AUTHENTICATION",
      }),
      "ignore",
    ),
  };

  private parsedFlags: Record<string, unknown> | undefined;
  private interaction: HeadlessInteraction | undefined;

  protected override async parse<
    F extends Record<string, unknown>,
    B extends Record<string, unknown>,
    A extends Record<string, unknown>,
  >(
    options?: Interfaces.Input<F, B, A>,
    argv?: string[],
  ): Promise<Interfaces.ParserOutput<F, B, A>> {
    let result: Interfaces.ParserOutput<F, B, A>;
    if (!isHeadlessConfig(this.config)) {
      result = await super.parse(options, argv);
    } else {
      const input = (options ?? this.ctor) as Interfaces.Input<F, B, A>;
      result = await super.parse(
        {
          ...input,
          flags: headlessParserFlags(input.flags),
          baseFlags: headlessParserFlags(input.baseFlags),
        },
        argv,
      );
    }

    this.parsedFlags = result.flags as Record<string, unknown>;
    return result;
  }

  public injectInteraction(interaction: HeadlessInteraction | undefined): void {
    this.interaction = interaction;
  }

  protected makeProcessRenderer(
    title: string,
    options: { quiet?: boolean } = {},
  ): ProcessRenderer {
    return makeProcessRenderer(
      {
        quiet: options.quiet ?? this.parsedFlags?.quiet === true,
      } as ProcessFlags,
      title,
      this.config,
      this.interaction,
    );
  }

  public async validateHeadlessFlags(): Promise<void> {
    const ctor = this.ctor as unknown as {
      baseFlags?: Record<string, unknown>;
      flags?: Record<string, unknown>;
    };
    const definitions = {
      ...ctor.baseFlags,
      ...ctor.flags,
    };
    const checks = Object.entries(definitions)
      .map(([name, flag]) => ({ name, behavior: headlessFlagBehavior(flag) }))
      .filter(
        ({ behavior }) => behavior !== undefined && behavior !== "ignore",
      );
    if (checks.length === 0) {
      return;
    }

    const { flags } = await this.parse(this.ctor);
    const values = flags as Record<string, unknown>;
    for (const { name, behavior } of checks) {
      if (behavior === "required" && !hasFlagValue(values[name])) {
        throw new HeadlessInteractionError(
          `Flag --${name} is required headless`,
        );
      }
      if (
        typeof behavior === "object" &&
        !behavior.exactlyOne.some((option) => hasFlagValue(values[option]))
      ) {
        const options = behavior.exactlyOne
          .map((option) => `--${option}`)
          .join(", ");
        throw new HeadlessInteractionError(
          `Exactly one of the following must be provided: ${options}`,
        );
      }
    }
  }

  public async init(): Promise<void> {
    const injected = this.apiClient !== undefined;
    await super.init();
    // Override the parent's auth behavior to include --token flag support
    if (!injected && this.authenticationRequired) {
      const { flags } = await this.parse();
      const token = await this.getEffectiveTokenWithFlag(flags);
      if (token === undefined) {
        throw new NoTokenFoundError(getTokenFilename(this.config));
      }

      this.apiClient = createApiClient({
        token,
        userAgent: `mittwald-cli/${this.config.version}`,
      });

      // Allow overriding API base URL for local testing/mocking.
      // NOTE: This is intentionally dangerous; be careful not to leak tokens
      // to unintended hosts via a leftover environment variable.
      const rawBaseUrlEnv = process.env.MITTWALD_API_BASE_URL;
      const overriddenBaseUrl =
        typeof rawBaseUrlEnv === "string" ? rawBaseUrlEnv.trim() : "";
      if (overriddenBaseUrl) {
        try {
          const parsed = new URL(overriddenBaseUrl);
          // Warn the user that requests (including tokens) will be sent to a non-default host.
          this.warn(
            `Using overridden API base URL from MITTWALD_API_BASE_URL (host: ${parsed.host}).`,
          );
          configureAxiosBaseURL(this.apiClient.axios, overriddenBaseUrl);
        } catch {
          this.warn(
            "Ignoring MITTWALD_API_BASE_URL because it is not a valid URL.",
          );
        }
      }
    }
  }

  public override log(message?: string, ...args: unknown[]): void {
    if (isHeadlessConfig(this.config)) {
      return;
    }
    super.log(message, ...args);
  }

  public override warn(input: Error | string): Error | string {
    if (isHeadlessConfig(this.config)) {
      return input;
    }
    return super.warn(input);
  }

  public override logToStderr(message?: string, ...args: unknown[]): void {
    if (isHeadlessConfig(this.config)) {
      return;
    }
    super.logToStderr(message, ...args);
  }

  private async getEffectiveTokenWithFlag(flags: {
    token?: string;
    [key: string]: unknown;
  }): Promise<string | undefined> {
    // 1. Check --token flag first (highest precedence)
    if (flags.token) {
      return flags.token;
    }
    // 2. Fall back to existing readApiToken logic (env then file)
    return await readApiToken(this.config);
  }
}
