import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { createApiClient } from "../apiutil/createApiClient.js";
import Duration from "../units/Duration.js";
import ByteQuantity from "../units/ByteQuantity.js";
import { HEADLESS_MAX_CONTENT_LENGTH, markHeadlessConfig } from "./config.js";
import { type HostAccess, headlessHostAccess } from "../host/host.js";
import { headlessFlagMetadata } from "./flags.js";
import { resolveOperation } from "./operations.js";
import { toHeadlessError } from "./errors.js";
import { type HeadlessHints, requireHints } from "./hints.js";
export type { HeadlessHints } from "./hints.js";
import type { HeadlessInteraction } from "../../rendering/process/process_headless.js";

export type HeadlessFlag = {
  name: string;
  type: "boolean" | "option";
  char?: string;
  summary?: string;
  description?: string;
  required: boolean;
  multiple: boolean;
  options?: string[];
  default?: unknown;
  dependsOn?: string[];
  exclusive?: string[];
  exactlyOne?: string[];
  relationships?: {
    type: NonNullable<Command.Flag["relationships"]>[number]["type"];
    flags: string[];
  }[];
};

export type HeadlessArg = {
  name: string;
  description?: string;
  required: boolean;
  options?: string[];
  default?: unknown;
};

export type HeadlessCommand = {
  id: string;
  summary?: string;
  description?: string;
  flags: Record<string, HeadlessFlag>;
  args: Record<string, HeadlessArg>;
  hints: HeadlessHints;
};

export type HeadlessOperation = {
  operationId: string;
  method: string;
  path: string;
};

export type HeadlessInvokeOptions = {
  token: string;
  userAgent: string;
  signal?: AbortSignal;
  onRequest?: (operation: HeadlessOperation) => void;
  interaction?: HeadlessInteraction;
};

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "then" in value &&
    typeof value.then === "function"
  );
}

type HeadlessCommandInstance = {
  init(): Promise<void>;
  validateHeadlessFlags(): Promise<void>;
  headlessResult(): Promise<unknown>;
  injectApiClient(client: MittwaldAPIV2Client): void;
  injectHost(host: HostAccess): void;
  injectInteraction(interaction: HeadlessInteraction | undefined): void;
};

type HeadlessCommandConstructor = {
  new (argv: string[], config: Config): HeadlessCommandInstance;
  prototype: HeadlessCommandInstance;
  headless?: boolean;
  headlessHints?: HeadlessHints;
  flags?: Record<string, Command.Flag>;
  baseFlags?: Record<string, Command.Flag>;
};

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

let configPromise: Promise<Config> | undefined;

export function loadCliConfig(): Promise<Config> {
  configPromise ??= Config.load({
    root: packageRoot,
    userPlugins: false,
    devPlugins: false,
  }).then((config) => {
    markHeadlessConfig(config);
    return config;
  });
  return configPromise;
}

function toHeadlessDefault(value: unknown): unknown {
  if (value instanceof Duration || value instanceof ByteQuantity) {
    return value.toString();
  }

  return value;
}

function mapFlag(flag: Command.Flag.Cached): HeadlessFlag {
  const mapped: HeadlessFlag = {
    name: flag.name,
    type: flag.type,
    required: flag.required ?? false,
    multiple: flag.type === "option" && flag.multiple === true,
  };

  if (flag.char !== undefined) {
    mapped.char = flag.char;
  }

  if (flag.summary !== undefined) {
    mapped.summary = flag.summary;
  }

  if (flag.description !== undefined) {
    mapped.description = flag.description;
  }

  if (flag.type === "option" && flag.options !== undefined) {
    mapped.options = [...flag.options];
  }

  if (flag.default !== undefined && typeof flag.default !== "function") {
    mapped.default = toHeadlessDefault(flag.default);
  }

  return mapped;
}

function mapFlagRelationships(
  target: HeadlessFlag,
  definition: Command.Flag,
  isAvailable: (name: string) => boolean,
): void {
  for (const [key, flags] of [
    ["dependsOn", definition.dependsOn],
    ["exclusive", definition.exclusive],
    ["exactlyOne", definition.exactlyOne],
  ] as const) {
    const available = flags?.filter(isAvailable);
    if (available?.length) {
      target[key] = available;
    }
  }

  for (const relation of definition.relationships ?? []) {
    if (!relation.flags.every((flag) => typeof flag === "string")) {
      continue;
    }
    const available = relation.flags.filter(isAvailable);
    if (available.length) {
      (target.relationships ??= []).push({
        type: relation.type,
        flags: available,
      });
    }
  }
}

function mapArg(arg: Command.Arg.Cached): HeadlessArg {
  const mapped: HeadlessArg = {
    name: arg.name,
    required: arg.required ?? false,
  };

  if (arg.description !== undefined) {
    mapped.description = arg.description;
  }

  if (arg.options !== undefined) {
    mapped.options = [...arg.options];
  }

  if (arg.default !== undefined && typeof arg.default !== "function") {
    mapped.default = toHeadlessDefault(arg.default);
  }

  return mapped;
}

function isHeadlessCapable(commandClass: HeadlessCommandConstructor): boolean {
  return (
    commandClass.headless !== false &&
    typeof commandClass.prototype.headlessResult === "function"
  );
}

export async function listHeadlessCommands(): Promise<HeadlessCommand[]> {
  const config = await loadCliConfig();
  const canonical = config.commands.filter(
    (c) =>
      c.pluginName === config.name &&
      !c.aliases.includes(c.id) &&
      !c.hiddenAliases.includes(c.id),
  );
  const commands: HeadlessCommand[] = [];

  for (const loadable of canonical) {
    if (loadable.hidden) {
      continue;
    }

    const loaded =
      (await loadable.load()) as unknown as HeadlessCommandConstructor;
    if (!isHeadlessCapable(loaded)) {
      continue;
    }

    const rawFlags = {
      ...loaded.baseFlags,
      ...loaded.flags,
    };
    const flags = Object.fromEntries(
      Object.entries(loadable.flags)
        .map(([name, flag]) => ({
          name,
          flag,
          metadata: headlessFlagMetadata(rawFlags[name]),
        }))
        .filter(
          ({ metadata }) =>
            metadata?.mode !== "ignore" && metadata?.mode !== "reject",
        )
        .map(({ name, flag, metadata }) => {
          const mapped = mapFlag(flag);
          if (metadata?.mode === "required") {
            mapped.required = true;
          }
          if (metadata?.description !== undefined) {
            mapped.description = metadata.description;
          }
          return [name, mapped];
        }),
    );
    const isAvailable = (name: string) => Object.hasOwn(flags, name);
    for (const [name, flag] of Object.entries(flags)) {
      const definition = rawFlags[name];
      if (definition !== undefined) {
        mapFlagRelationships(flag, definition, isAvailable);
      }
    }
    const args = Object.fromEntries(
      Object.entries(loadable.args).map(([name, arg]) => [name, mapArg(arg)]),
    );

    commands.push({
      id: loadable.id,
      summary: loadable.summary,
      description: loadable.description,
      flags,
      args,
      hints: requireHints(loadable.id, loaded.headlessHints),
    });
  }

  return commands.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Run a command in headless mode and return its result.
 *
 * List commands resolve with the data `--output json` shows, which some
 * commands enrich with related objects; get commands resolve with the API
 * object. `ExecRenderBaseCommand` commands resolve with their internal `exec()`
 * result, and commands with their own `headlessResult()` resolve with what that
 * method documents. Only get results follow the API as is; the shapes of all
 * other results may change in any release and are not covered by semantic
 * versioning.
 *
 * Without an `interaction` handler, every confirmation, input and selection
 * rejects with `HeadlessInteractionError` naming the replacing flag. With a
 * handler, the renderer passes the question and `{ replacedBy, mask }` to
 * `confirm`, `input` or `select`, and a confirmation the handler declines
 * rejects with `HeadlessConfirmationDeclinedError`.
 *
 * API failures reject with `HeadlessApiError`, which has `status`, `code`,
 * `message` and `body`, or carry it as the `cause` of a command's own error;
 * the axios error is never exposed. Transport failures of the HTTP/2 logs
 * request reject with the Node error. With `onRequest`, redirects are not
 * followed, so every request that leaves the process went through `onRequest`
 * first.
 */
export async function invokeCommand(
  commandId: string,
  argv: string[],
  opts: HeadlessInvokeOptions,
): Promise<unknown> {
  const config = await loadCliConfig();
  const loadable = config.findCommand(commandId);

  if (loadable === undefined || loadable.hidden) {
    throw new Error(`Command "${commandId}" is not available headless`);
  }

  const commandClass =
    (await loadable.load()) as unknown as HeadlessCommandConstructor;
  if (!isHeadlessCapable(commandClass)) {
    throw new Error(`Command "${commandId}" is not available headless`);
  }

  const client = createApiClient({
    token: opts.token,
    userAgent: opts.userAgent,
  });
  client.axios.defaults.maxContentLength = HEADLESS_MAX_CONTENT_LENGTH;
  if (opts.onRequest !== undefined) {
    const onRequest = opts.onRequest;
    client.axios.defaults.maxRedirects = 0;
    client.axios.interceptors.request.use(
      (requestConfig) => {
        const method = (requestConfig.method ?? "GET").toUpperCase();
        const operation = resolveOperation(
          method,
          client.axios.getUri(requestConfig),
        );
        if (operation === undefined) {
          throw new Error("Request does not match a known API operation");
        }

        let result: unknown;
        try {
          result = onRequest(operation);
        } catch (error) {
          throw error ?? new Error("onRequest rejected the request");
        }
        if (isThenable(result)) {
          Promise.resolve(result).catch(() => {});
          throw new Error("onRequest must be synchronous");
        }

        return requestConfig;
      },
      undefined,
      { synchronous: true },
    );
  }
  const signal = opts.signal;
  if (signal !== undefined) {
    client.axios.interceptors.request.use((requestConfig) => {
      requestConfig.signal = signal;
      return requestConfig;
    });
  }

  const command = new commandClass(argv, config);
  command.injectApiClient(client);
  command.injectHost(headlessHostAccess);
  command.injectInteraction(opts.interaction);
  try {
    await command.init();
    await command.validateHeadlessFlags();
    return await command.headlessResult();
  } catch (error) {
    throw toHeadlessError(error);
  }
}
