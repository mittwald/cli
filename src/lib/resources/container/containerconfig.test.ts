import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cliHostAccess } from "../../host/host.js";
import { parseEnvironmentVariables } from "./containerconfig.js";

describe("parseEnvironmentVariables with cliHostAccess", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "mw-containerconfig-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("parses an existing env file", async () => {
    const envFile = join(tempDir, "container.env");
    await writeFile(envFile, "FOO=bar\nBAZ=qux\n");

    await expect(
      parseEnvironmentVariables([], [envFile], cliHostAccess),
    ).resolves.toEqual({ FOO: "bar", BAZ: "qux" });
  });

  it("rejects a missing env file with its path", async () => {
    const missingFile = join(tempDir, "missing.env");

    await expect(
      parseEnvironmentVariables([], [missingFile], cliHostAccess),
    ).rejects.toThrow(`Env file not found: ${missingFile}`);
  });

  it("lets the env file win over --env for the same key", async () => {
    const envFile = join(tempDir, "container.env");
    await writeFile(envFile, "FOO=from-file\n");

    await expect(
      parseEnvironmentVariables(
        ["FOO=from-flag", "BAR=from-flag"],
        [envFile],
        cliHostAccess,
      ),
    ).resolves.toEqual({ FOO: "from-file", BAR: "from-flag" });
  });
});
