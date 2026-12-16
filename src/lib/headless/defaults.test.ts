import { describe, expect, it } from "@jest/globals";
import { readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listHeadlessCommands, loadCliConfig } from "./headless.js";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const commandsDir = resolve(packageRoot, "src/commands");
const testDir = dirname(fileURLToPath(import.meta.url));

async function listCommandFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listCommandFiles(path)));
    } else if (
      /\.tsx?$/.test(entry.name) &&
      !entry.name.includes(".test.") &&
      !entry.name.endsWith(".d.ts")
    ) {
      files.push(path);
    }
  }

  return files.sort();
}

async function loadAllCommandModules(): Promise<void> {
  for (const file of await listCommandFiles(commandsDir)) {
    const specifier = relative(testDir, file).replace(/\.tsx?$/, ".js");
    // Dynamic import loads command files discovered at runtime without concurrent Config.load imports.
    await import(specifier);
  }
}

type RawParse = (
  input: string,
  context?: unknown,
  opts?: unknown,
) => Promise<unknown>;

type RawDefinition = {
  default?: unknown;
  parse?: RawParse;
  multiple?: boolean;
};

type RawCommandClass = {
  flags?: Record<string, RawDefinition>;
  baseFlags?: Record<string, RawDefinition>;
  args?: Record<string, RawDefinition>;
};

function collectRawDefinitions(
  commandClass: unknown,
  kind: "flags" | "args",
): Record<string, RawDefinition> {
  if (
    typeof commandClass !== "function" ||
    commandClass === Function.prototype
  ) {
    return {};
  }

  const parent = collectRawDefinitions(
    Object.getPrototypeOf(commandClass) as unknown,
    kind,
  );
  const ctor = commandClass as unknown as RawCommandClass;
  if (kind === "args") {
    return { ...parent, ...(ctor.args ?? {}) };
  }
  return { ...parent, ...(ctor.baseFlags ?? {}), ...(ctor.flags ?? {}) };
}

async function parseWithDefinition(
  definition: RawDefinition,
  value: unknown,
): Promise<unknown> {
  const parse = definition.parse;
  if (typeof parse !== "function") {
    throw new Error("Flag or argument has no parse function");
  }

  if (Array.isArray(value) && definition.multiple === true) {
    return await Promise.all(
      value.map(async (entry) => await parse(String(entry), {}, definition)),
    );
  }
  return await parse(String(value), {}, definition);
}

async function expectDefaults(
  commandId: string,
  kind: "flags" | "args",
  entries: Record<string, { default?: unknown }>,
  rawDefinitions: Record<string, RawDefinition>,
): Promise<number> {
  let checked = 0;
  for (const [name, entry] of Object.entries(entries)) {
    if (!("default" in entry)) {
      continue;
    }

    const published = entry.default;
    expect(typeof published).not.toBe("function");
    const roundTripped: unknown = JSON.parse(JSON.stringify(published));
    expect(roundTripped).toStrictEqual(published);

    const rawDefinition = rawDefinitions[name];
    if (rawDefinition === undefined) {
      throw new Error(`No raw definition for ${commandId} ${kind} ${name}`);
    }
    const parsed = await parseWithDefinition(rawDefinition, published);
    const rawDefault = rawDefinition.default;
    if (typeof rawDefault !== "function" && rawDefault !== undefined) {
      expect(parsed).toEqual(rawDefault);
    }

    checked += 1;
  }
  return checked;
}

describe("headless defaults", () => {
  it("publishes defaults as JSON values in the flag input form", async () => {
    await loadAllCommandModules();
    const config = await loadCliConfig();
    const commands = await listHeadlessCommands();
    expect(commands.length).toBeGreaterThan(1);
    let checked = 0;

    for (const command of commands) {
      const loadable = config.findCommand(command.id);
      if (loadable === undefined) {
        throw new Error(`No loadable command for ${command.id}`);
      }
      const commandClass = (await loadable.load()) as unknown;
      const rawFlags = collectRawDefinitions(commandClass, "flags");
      const rawArgs = collectRawDefinitions(commandClass, "args");

      checked += await expectDefaults(
        command.id,
        "flags",
        command.flags,
        rawFlags,
      );
      checked += await expectDefaults(
        command.id,
        "args",
        command.args,
        rawArgs,
      );
    }

    expect(checked).toBeGreaterThan(0);

    const byId = new Map(commands.map((command) => [command.id, command]));
    expect(byId.get("cronjob:create")?.flags.timeout?.default).toBe("3600s");
    expect(byId.get("mail:address:create")?.flags.quota?.default).toBe("1GiB");
    expect(byId.get("project:create")?.flags["wait-timeout"]?.default).toBe(
      "600s",
    );
  }, 30000);
});
