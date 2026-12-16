import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Config } from "@oclif/core";
import { GetBaseCommand } from "../basecommands/GetBaseCommand.js";
import { ListBaseCommand } from "../basecommands/ListBaseCommand.js";
import {
  currentHeadlessInvocation,
  runHeadless,
  type HeadlessInvocation,
} from "./invocation.js";

export type HeadlessCommand = {
  id: string;
  summary?: string;
  description?: string;
  flags: Record<string, Command.Flag.Cached>;
  args: Record<string, Command.Arg.Cached>;
};

type HeadlessCommandInstance = {
  init(): Promise<void>;
  fetchItems(): Promise<unknown>;
  fetchData(): Promise<unknown>;
};

type HeadlessCommandConstructor = {
  new (argv: string[], config: Config): HeadlessCommandInstance;
  prototype: HeadlessCommandInstance;
};

type SupportedCommand = {
  loadable: Command.Loadable;
  commandClass: HeadlessCommandConstructor;
  kind: "list" | "get";
};

type HeadlessRegistry = {
  config: Config;
  canonicalIds: Set<string>;
  supported: Map<string, SupportedCommand>;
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
  }).catch((err: unknown) => {
    configPromise = undefined;
    throw err;
  });
  return configPromise;
}

async function buildRegistry(): Promise<HeadlessRegistry> {
  const config = await loadCliConfig();
  const canonical = config.commands.filter(
    (c) =>
      c.pluginName === config.name &&
      !c.aliases.includes(c.id) &&
      !c.hiddenAliases.includes(c.id),
  );
  const supported = new Map<string, SupportedCommand>();

  for (const loadable of canonical) {
    if (loadable.hidden) {
      continue;
    }

    const loaded = await loadable.load();

    if (loaded.prototype instanceof ListBaseCommand) {
      supported.set(loadable.id, {
        loadable,
        commandClass: loaded as unknown as HeadlessCommandConstructor,
        kind: "list",
      });
    } else if (loaded.prototype instanceof GetBaseCommand) {
      supported.set(loadable.id, {
        loadable,
        commandClass: loaded as unknown as HeadlessCommandConstructor,
        kind: "get",
      });
    }
  }

  return {
    config,
    canonicalIds: new Set(canonical.map((c) => c.id)),
    supported,
  };
}

let registryPromise: Promise<HeadlessRegistry> | undefined;

function loadRegistry(): Promise<HeadlessRegistry> {
  registryPromise ??= buildRegistry().catch((err: unknown) => {
    registryPromise = undefined;
    throw err;
  });
  return registryPromise;
}

export async function listHeadlessCommands(): Promise<HeadlessCommand[]> {
  const { supported } = await loadRegistry();
  const commands: HeadlessCommand[] = [];

  for (const { loadable, kind } of supported.values()) {
    const baseFlags =
      kind === "list" ? ListBaseCommand.baseFlags : GetBaseCommand.baseFlags;
    const flags = Object.fromEntries(
      Object.entries(loadable.flags).filter(([name]) => !(name in baseFlags)),
    );

    commands.push({
      id: loadable.id,
      summary: loadable.summary,
      description: loadable.description,
      flags,
      args: loadable.args,
    });
  }

  return commands.sort((a, b) => a.id.localeCompare(b.id));
}

export async function invokeCommand(
  commandId: string,
  argv: string[],
  opts: HeadlessInvocation,
): Promise<unknown> {
  const registry = await loadRegistry();

  if (!registry.canonicalIds.has(commandId)) {
    throw new Error(`Unknown command "${commandId}"`);
  }

  const entry = registry.supported.get(commandId);
  if (entry === undefined) {
    throw new Error(`Command "${commandId}" is not supported headless`);
  }

  const signal = opts.signal;
  const interceptor =
    signal === undefined
      ? undefined
      : opts.apiClient.axios.interceptors.request.use((config) => {
          if (currentHeadlessInvocation() === opts) {
            config.signal = signal;
          }
          return config;
        });

  try {
    return await runHeadless(opts, async () => {
      const command = new entry.commandClass(argv, registry.config);
      await command.init();
      return entry.kind === "list" ? command.fetchItems() : command.fetchData();
    });
  } finally {
    if (interceptor !== undefined) {
      opts.apiClient.axios.interceptors.request.eject(interceptor);
    }
  }
}
