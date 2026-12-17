// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/org/invite.js";
import "../../commands/project/delete.js";
import { beforeAll, describe, expect, it } from "@jest/globals";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Command } from "@oclif/core";
import { DeleteBaseCommand } from "../basecommands/DeleteBaseCommand.js";
import { GetBaseCommand } from "../basecommands/GetBaseCommand.js";
import { ListBaseCommand } from "../basecommands/ListBaseCommand.js";
import type { HeadlessHints } from "./hints.js";
import { listHeadlessCommands, loadCliConfig } from "./headless.js";
import { commandsDir, listCommandFiles } from "./test_helpers.js";

const testDir = dirname(fileURLToPath(import.meta.url));

type HeadlessCommandClass = typeof Command & {
  headless?: boolean;
  headlessHints?: HeadlessHints;
};

const allowedOwners: unknown[] = [
  ListBaseCommand,
  GetBaseCommand,
  DeleteBaseCommand,
];

async function loadAllCommandModules(): Promise<void> {
  for (const file of await listCommandFiles(commandsDir)) {
    const specifier = relative(testDir, file).replace(/\.tsx?$/, ".js");
    // Dynamic import loads command files discovered at runtime without concurrent Config.load imports.
    await import(specifier);
  }
}

function hasHeadlessResult(commandClass: unknown): boolean {
  if (typeof commandClass !== "function") {
    return false;
  }
  const prototype: unknown = commandClass.prototype;
  return (
    typeof prototype === "object" &&
    prototype !== null &&
    "headlessResult" in prototype &&
    typeof prototype.headlessResult === "function"
  );
}

function hintsOwner(commandClass: unknown): unknown {
  let current: unknown = commandClass;
  while (typeof current === "function") {
    if (Object.hasOwn(current, "headlessHints")) {
      return current;
    }
    current = Object.getPrototypeOf(current) as unknown;
  }
  return undefined;
}

function hasBooleanHints(hints: unknown): hints is HeadlessHints {
  if (typeof hints !== "object" || hints === null) {
    return false;
  }
  const record = hints as Record<string, unknown>;
  return (
    typeof record.readOnly === "boolean" &&
    typeof record.destructive === "boolean" &&
    typeof record.idempotent === "boolean" &&
    typeof record.openWorld === "boolean"
  );
}

describe("headless hints", () => {
  beforeAll(async () => {
    await loadAllCommandModules();
  }, 30000);

  it("publishes four boolean hints for every listed command", async () => {
    const commands = await listHeadlessCommands();
    expect(commands.length).toBeGreaterThan(1);

    const offenders = commands
      .filter((command) => !hasBooleanHints(command.hints))
      .map((command) => command.id);

    expect(offenders).toEqual([]);
  });

  it("declares hints on the command itself or on one of the base commands", async () => {
    const config = await loadCliConfig();
    const commands = await listHeadlessCommands();
    const offenders: string[] = [];

    for (const command of commands) {
      const loadable = config.findCommand(command.id);
      if (loadable === undefined) {
        offenders.push(`${command.id}: no loadable command`);
        continue;
      }
      const commandClass = (await loadable.load()) as unknown;
      if (!hasHeadlessResult(commandClass)) {
        offenders.push(`${command.id}: not headless capable`);
        continue;
      }
      const owner = hintsOwner(commandClass);
      if (owner === commandClass) {
        continue;
      }
      if (!allowedOwners.includes(owner)) {
        const ownerName =
          typeof owner === "function" ? owner.name : String(owner);
        const className = (commandClass as HeadlessCommandClass).name;
        offenders.push(`${command.id} (${className}): hints from ${ownerName}`);
      }
    }

    expect(offenders).toEqual([]);
  });

  it("marks invitations as open world and project deletion as destructive", async () => {
    const commands = await listHeadlessCommands();
    const byId = new Map(commands.map((command) => [command.id, command]));

    expect(byId.get("org:invite")?.hints.openWorld).toBe(true);
    expect(byId.get("project:delete")?.hints.destructive).toBe(true);
  });
});
