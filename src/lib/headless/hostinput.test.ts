// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/container/run.js";
import "../../commands/container/update.js";
import "../../commands/database/mysql/create.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nock from "nock";
import { parseEnvironmentVariables } from "../resources/container/containerconfig.js";
import { parseEnvironmentVariablesFromArray } from "../util/parser.js";
import { HeadlessInteractionError } from "../../rendering/process/process_headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const stackId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless host input", () => {
  beforeAll(async () => {
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("rejects an env entry without an inline value and sends no request", async () => {
    const original = process.env.HOSTINPUT_ENV;
    process.env.HOSTINPUT_ENV = "placeholder-value";
    const stackScope = nock("https://api.mittwald.de")
      .get(`/v2/stacks/${stackId}`)
      .reply(200, { id: stackId, services: [] });
    try {
      const error = await invokeCommand(
        "container:run",
        [
          "placeholder/image:latest",
          "--project-id",
          projectId,
          "--stack-id",
          stackId,
          "--env",
          "HOSTINPUT_ENV",
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("--env");
      expect(stackScope.isDone()).toBe(false);
    } finally {
      if (original === undefined) {
        delete process.env.HOSTINPUT_ENV;
      } else {
        process.env.HOSTINPUT_ENV = original;
      }
    }
  });

  it("rejects an env file flag", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "mw-headless-hostinput-"));
    const envFile = join(tempDir, "container.env");
    await writeFile(envFile, "FOO=bar\n");
    try {
      const error = await invokeCommand(
        "container:run",
        [
          "placeholder/image:latest",
          "--project-id",
          projectId,
          "--stack-id",
          stackId,
          "--env-file",
          envFile,
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("--env-file");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("rejects updating a container from env files", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "mw-headless-hostinput-"));
    const envFile = join(tempDir, "container.env");
    await writeFile(envFile, "FOO=bar\n");
    try {
      const error = await invokeCommand(
        "container:update",
        ["c-abc123", "--project-id", projectId, "--env-file", envFile],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("--env-file");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("rejects the MYSQL_PWD fallback", async () => {
    const original = process.env.MYSQL_PWD;
    process.env.MYSQL_PWD = "placeholder-mysql-pwd";
    try {
      const error = await invokeCommand(
        "database:mysql:create",
        ["--project-id", projectId, "--version", "8.0", "--description", "x"],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("--user-password");
    } finally {
      if (original === undefined) {
        delete process.env.MYSQL_PWD;
      } else {
        process.env.MYSQL_PWD = original;
      }
    }
  });

  it("still reads the caller environment outside headless", async () => {
    const original = process.env.HOSTINPUT_ENV;
    process.env.HOSTINPUT_ENV = "placeholder-value";
    try {
      expect(parseEnvironmentVariablesFromArray(["HOSTINPUT_ENV"])).toEqual({
        HOSTINPUT_ENV: "placeholder-value",
      });
      expect(await parseEnvironmentVariables(["HOSTINPUT_ENV"])).toEqual({
        HOSTINPUT_ENV: "placeholder-value",
      });
    } finally {
      if (original === undefined) {
        delete process.env.HOSTINPUT_ENV;
      } else {
        process.env.HOSTINPUT_ENV = original;
      }
    }
  });
});
