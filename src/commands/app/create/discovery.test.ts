import { execFile } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "@jest/globals";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);

const execFileAsync = promisify(execFile);

describe("fresh-process command discovery", () => {
  it("discovers commands from the sources without initialization errors", async () => {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      ["--import", "tsx", "bin/dev.js", "app:create:node", "--help"],
      { cwd: packageRoot, maxBuffer: 10 * 1024 * 1024 },
    );

    const output = `${stdout}\n${stderr}`;
    expect(output).not.toContain(
      "Cannot access 'default' before initialization",
    );
    expect(output).not.toContain("findCommand (");
    expect(stdout).toContain("custom Node.js");
  }, 30000);
});
