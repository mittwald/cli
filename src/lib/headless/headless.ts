import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { createApiClient } from "../apiutil/createApiClient.js";
import Duration from "../units/Duration.js";
import ByteQuantity from "../units/ByteQuantity.js";
import { markHeadlessConfig } from "./config.js";
import { type HostAccess, headlessHostAccess } from "../host/host.js";
import { headlessFlagMode } from "./flags.js";
import type { HeadlessHints } from "./hints.js";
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

function readOperation(request: unknown): HeadlessOperation {
  if (
    typeof request === "object" &&
    request !== null &&
    "operationDescriptor" in request
  ) {
    const descriptor = request.operationDescriptor;
    if (
      typeof descriptor === "object" &&
      descriptor !== null &&
      "operationId" in descriptor &&
      typeof descriptor.operationId === "string" &&
      "method" in descriptor &&
      typeof descriptor.method === "string" &&
      "path" in descriptor &&
      typeof descriptor.path === "string"
    ) {
      return {
        operationId: descriptor.operationId,
        method: descriptor.method,
        path: descriptor.path,
      };
    }
  }

  throw new Error("Request has no operation descriptor");
}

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
  flags?: Record<string, unknown>;
  baseFlags?: Record<string, unknown>;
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

const authHeaderNames: Record<string, true> = {
  authorization: true,
  "x-access-token": true,
};

function containsToken(value: unknown, token: string): boolean {
  if (token.length === 0) {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((entry) => containsToken(entry, token));
  }

  if (typeof value === "string") {
    return value.includes(token);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).includes(token);
  }

  return false;
}

function scrubHeaders(headers: unknown, token: string): void {
  if (typeof headers !== "object" || headers === null) {
    return;
  }

  const record = headers as Record<string, unknown>;
  const remove = record.delete;
  for (const name of Object.keys(record)) {
    if (
      authHeaderNames[name.toLowerCase()] === true ||
      containsToken(record[name], token)
    ) {
      if (typeof remove === "function") {
        remove.call(record, name);
      } else {
        delete record[name];
      }
    }
  }
}

function scrubError(
  error: unknown,
  token: string,
  seen = new WeakSet<object>(),
): void {
  if (typeof error !== "object" || error === null || seen.has(error)) {
    return;
  }
  seen.add(error);

  const record = error as Record<string, unknown>;
  const config = record.config;
  if (typeof config === "object" && config !== null) {
    scrubHeaders((config as Record<string, unknown>).headers, token);
  }

  const response = record.response;
  if (typeof response === "object" && response !== null) {
    const responseRecord = response as Record<string, unknown>;
    const responseConfig = responseRecord.config;
    if (typeof responseConfig === "object" && responseConfig !== null) {
      scrubHeaders((responseConfig as Record<string, unknown>).headers, token);
    }
    delete responseRecord.request;
  }

  delete record.request;

  if ("cause" in record) {
    scrubError(record.cause, token, seen);
  }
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
          mode: headlessFlagMode(rawFlags[name]),
        }))
        .filter(({ mode }) => mode !== "ignore" && mode !== "reject")
        .map(({ name, flag, mode }) => {
          const mapped = mapFlag(flag);
          if (mode === "required") {
            mapped.required = true;
          }
          return [name, mapped];
        }),
    );
    const args = Object.fromEntries(
      Object.entries(loadable.args).map(([name, arg]) => [name, mapArg(arg)]),
    );

    commands.push({
      id: loadable.id,
      summary: loadable.summary,
      description: loadable.description,
      flags,
      args,
      hints: loaded.headlessHints as HeadlessHints,
    });
  }

  return commands.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Run a command in headless mode and return its result.
 *
 * The results of list and get commands are the API objects they fetch. The
 * results of all other commands are the internal `exec()` result of the
 * command, whose shape may change in any release and is not covered by semantic
 * versioning.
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
  if (opts.onRequest !== undefined) {
    const onRequest = opts.onRequest;
    client.defaultRequestOptions.onBeforeRequest = (request) => {
      let veto: { error: unknown } | undefined;
      try {
        const result: unknown = onRequest(readOperation(request));
        if (isThenable(result)) {
          Promise.resolve(result).catch(() => {});
          veto = { error: new Error("onRequest must be synchronous") };
        }
      } catch (error) {
        veto = {
          error: error ?? new Error("onRequest rejected the request"),
        };
      }

      if (veto !== undefined) {
        const { error } = veto;
        request.requestConfig.adapter = () => Promise.reject(error);
      }
    };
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
    scrubError(error, opts.token);
    throw error;
  }
}
