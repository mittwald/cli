import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { createApiClient } from "../apiutil/createApiClient.js";
import { markHeadlessConfig } from "./config.js";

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
  headlessResult(): Promise<unknown>;
  injectApiClient(client: MittwaldAPIV2Client): void;
};

type HeadlessCommandConstructor = {
  new (argv: string[], config: Config): HeadlessCommandInstance;
  prototype: HeadlessCommandInstance;
  headless?: boolean;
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

  if (flag.default !== undefined) {
    mapped.default = flag.default;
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

  if (arg.default !== undefined) {
    mapped.default = arg.default;
  }

  return mapped;
}

function isHeadlessCapable(commandClass: HeadlessCommandConstructor): boolean {
  return (
    commandClass.headless !== false &&
    typeof commandClass.prototype.headlessResult === "function"
  );
}

const headlessIgnoredFlags: Record<string, true> = {
  token: true,
  output: true,
  extended: true,
  "no-header": true,
  "no-truncate": true,
  "no-relative-dates": true,
  "csv-separator": true,
  quiet: true,
  "message-from": true,
  editor: true,
};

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

    const flags = Object.fromEntries(
      Object.entries(loadable.flags)
        .filter(([name]) => !(name in headlessIgnoredFlags))
        .map(([name, flag]) => [name, mapFlag(flag)]),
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
    });
  }

  return commands.sort((a, b) => a.id.localeCompare(b.id));
}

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
  await command.init();
  return await command.headlessResult();
}
