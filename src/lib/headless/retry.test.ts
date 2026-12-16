// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/list.js";
import "../../commands/cronjob/list.js";
import "../../commands/database/redis/get.js";
import "../../commands/project/delete.js";
import { Config } from "@oclif/core";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listHeadlessCommands, loadCliConfig } from "./headless.js";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

describe("headless retry", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("retries loading the CLI config after a failure", async () => {
    jest.spyOn(Config, "load").mockRejectedValueOnce(new Error("transient"));

    await expect(loadCliConfig()).rejects.toThrow("transient");

    const config = await loadCliConfig();
    expect(config.root).toBe(packageRoot);
  });

  it("retries building the command registry after a failure", async () => {
    const config = await loadCliConfig();
    const commands = config.commands;
    let failOnce = true;
    Object.defineProperty(config, "commands", {
      configurable: true,
      get() {
        if (failOnce) {
          failOnce = false;
          throw new Error("transient");
        }
        return commands;
      },
    });

    try {
      await expect(listHeadlessCommands()).rejects.toThrow("transient");

      const headlessCommands = await listHeadlessCommands();
      expect(headlessCommands.map((command) => command.id)).toContain(
        "project:list",
      );
    } finally {
      Reflect.deleteProperty(config, "commands");
    }
  });
});
