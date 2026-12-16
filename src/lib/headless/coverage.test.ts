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

  it("does not list excluded commands", async () => {
    const listed = new Set(
      (await listHeadlessCommands()).map((meaning) => meaning.id),
    );
    const excludedIds = checks
      .filter((check) => check.excluded)
      .map((check) => check.id);

    expect(excludedIds.length).toBeGreaterThan(0);
    expect(excludedIds.filter((id) => listed.has(id))).toEqual([]);
  });

  it("rejects excluded commands", async () => {
    await expect(
      invokeCommand("container:exec", [], {
        token: "placeholder-a",
        userAgent: "headless-test",
      }),
    ).rejects.toThrow(/Command "container:exec" is not available headless/);
  });
});
