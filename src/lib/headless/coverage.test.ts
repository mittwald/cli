import { readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "@oclif/core";
import { beforeAll, describe, expect, it } from "@jest/globals";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const commandsDir = resolve(packageRoot, "src/commands");

type CommandCheck = {
  id: string;
  className: string;
  hasHeadlessResult: boolean;
  excluded: boolean;
};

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

const expectedExcludedCommandIds = [
  "app:download",
  "app:exec",
  "app:open",
  "app:ssh",
  "app:upload",
  "backup:download",
  "container:cp",
  "container:exec",
  "container:port-forward",
  "container:ssh",
  "context:get",
  "context:reset",
  "context:set",
  "database:mysql:dump",
  "database:mysql:import",
  "database:mysql:phpmyadmin",
  "database:mysql:port-forward",
  "database:mysql:shell",
  "database:redis:shell",
  "ddev:init",
  "ddev:render-config",
  "experimental:deploy",
  "login:reset",
  "login:status",
  "login:token",
  "project:ssh",
  "stack:deploy",
  "user:ssh-key:create",
  "user:ssh-key:import",
];

type HeadlessCommandClass = typeof Command & {
  headless?: boolean;
};

function isCommandClass(value: unknown): value is HeadlessCommandClass {
  return typeof value === "function" && value.prototype instanceof Command;
}

function hasHeadlessResult(commandClass: HeadlessCommandClass): boolean {
  const prototype: unknown = commandClass.prototype;
  return (
    typeof prototype === "object" &&
    prototype !== null &&
    "headlessResult" in prototype &&
    typeof prototype.headlessResult === "function"
  );
}

let checks: CommandCheck[] = [];
let filesWithoutCommands: string[] = [];

beforeAll(async () => {
  for (const file of await listCommandFiles(commandsDir)) {
    const specifier = relative(
      dirname(fileURLToPath(import.meta.url)),
      file,
    ).replace(/\.tsx?$/, ".js");
    const module: Record<string, unknown> = await import(specifier);
    const id = relative(commandsDir, file)
      .replace(/\.tsx?$/, "")
      .split("/")
      .join(":");
    const classes = new Set(Object.values(module).filter(isCommandClass));

    if (classes.size === 0) {
      filesWithoutCommands.push(id);
      continue;
    }

    for (const commandClass of classes) {
      checks.push({
        id,
        className: commandClass.name,
        hasHeadlessResult: hasHeadlessResult(commandClass),
        excluded: commandClass.headless === false,
      });
    }
  }
}, 30000);

describe("headless coverage", () => {
  it("finds a command class in every command file", () => {
    expect(filesWithoutCommands).toEqual([]);
    expect(checks.length).toBeGreaterThan(0);
  });

  it("covers every command with headlessResult or excludes it explicitly", () => {
    const offenders = checks
      .filter((check) => !check.hasHeadlessResult && !check.excluded)
      .map(
        (check) =>
          `${check.id} (${check.className}): headlessResult=${check.hasHeadlessResult}, headless=${check.excluded}`,
      );

    expect(offenders).toEqual([]);
  });

  it("pins the excluded command ids", () => {
    const excluded = checks
      .filter((check) => check.excluded)
      .map((check) => check.id)
      .sort();

    expect(excluded).toEqual(expectedExcludedCommandIds);
  });

  it("does not list or invoke excluded commands", async () => {
    const listed = new Set(
      (await listHeadlessCommands()).map((meaning) => meaning.id),
    );
    const excluded = checks.filter((check) => check.excluded);

    expect(excluded.length).toBeGreaterThan(0);

    const failures: string[] = [];
    for (const check of excluded) {
      if (listed.has(check.id)) {
        failures.push(`${check.id}: listed by listHeadlessCommands()`);
      }

      const error = await invokeCommand(check.id, [], {
        token: "placeholder-a",
        userAgent: "headless-test",
      }).then(
        () => undefined,
        (err: unknown) => err,
      );

      if (!(error instanceof Error)) {
        failures.push(`${check.id}: invokeCommand did not reject`);
      } else if (!error.message.includes("not available headless")) {
        failures.push(
          `${check.id}: invokeCommand rejected with "${error.message}"`,
        );
      }
    }

    expect(failures.join("\n")).toBe("");
  });
});
