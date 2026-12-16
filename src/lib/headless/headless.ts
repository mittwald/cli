import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { createApiClient } from "../apiutil/createApiClient.js";
import { GetBaseCommand } from "../basecommands/GetBaseCommand.js";
import { ListBaseCommand } from "../basecommands/ListBaseCommand.js";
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

export type HeadlessInvokeOptions = {
  token: string;
  userAgent: string;
  signal?: AbortSignal;
};

type HeadlessCommandInstance = {
  init(): Promise<void>;
  exec(): Promise<unknown>;
  injectApiClient(client: MittwaldAPIV2Client): void;
};

type HeadlessCommandConstructor = {
  new (argv: string[], config: Config): HeadlessCommandInstance;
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

async function loadSupportedCommand(
  loadable: Command.Loadable,
): Promise<HeadlessCommandConstructor | undefined> {
  const loaded = await loadable.load();

  if (
    !(loaded.prototype instanceof ListBaseCommand) &&
    !(loaded.prototype instanceof GetBaseCommand)
  ) {
    return undefined;
  }

  return loaded as unknown as HeadlessCommandConstructor;
}

let commandsPromise: Promise<HeadlessCommand[]> | undefined;

export function listHeadlessCommands(): Promise<HeadlessCommand[]> {
  commandsPromise ??= buildCommandList();
  return commandsPromise;
}

async function buildCommandList(): Promise<HeadlessCommand[]> {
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

    const loaded = await loadable.load();
    const baseFlags =
      loaded.prototype instanceof ListBaseCommand
        ? ListBaseCommand.baseFlags
        : loaded.prototype instanceof GetBaseCommand
          ? GetBaseCommand.baseFlags
          : undefined;

    if (baseFlags === undefined) {
      continue;
    }

    const flags = Object.fromEntries(
      Object.entries(loadable.flags)
        .filter(([name]) => !(name in baseFlags))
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

  const commandClass = await loadSupportedCommand(loadable);
  if (commandClass === undefined) {
    throw new Error(`Command "${commandId}" is not available headless`);
  }

  const client = createApiClient({
    token: opts.token,
    userAgent: opts.userAgent,
  });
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
  return await command.exec();
}
