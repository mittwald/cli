// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/list.js";
import "../../commands/cronjob/list.js";
import "../../commands/database/redis/get.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import nock from "nock";
import { HeadlessApiError } from "./errors.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const otherProjectId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
const redisDatabaseId = "4b1f8e2a-1111-4bcd-9abc-1234567890ab";

const projects = [
  {
    id: projectId,
    shortId: "p-abc123",
    description: "First project",
  },
];

const otherProjects = [
  {
    id: otherProjectId,
    shortId: "p-def456",
    description: "Second project",
  },
];

const cronjobs = [
  {
    id: "a1b2c3d4-1111-4abc-9def-0123456789ab",
    shortId: "cj-abc123",
    description: "Nightly job",
  },
];

const redisDatabase = {
  id: redisDatabaseId,
  name: "redis-abc123",
};

function isAllowedEnvKey(key: string): boolean {
  return (
    /(^|_)proxy$/i.test(key) || key === "NOCK_OFF" || key === "DEBUG_LEVEL"
  );
}

describe("headless isolation", () => {
  beforeAll(async () => {
    await listHeadlessCommands();
  });

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("reads no environment, token or context", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "mw-headless-isolation-"));
    await writeFile(
      join(tempDir, ".mw-context.json"),
      JSON.stringify({ "project-id": otherProjectId }),
    );
    const originalCwd = process.cwd();
    const originalEnv = process.env;
    const projectScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const cronjobScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/cronjobs`)
      .query({ includeServiceCronjobs: "true" })
      .reply(200, cronjobs);
    const envProxy = new Proxy(originalEnv, {
      get(target, prop) {
        if (typeof prop === "string" && !isAllowedEnvKey(prop)) {
          throw new Error(`Unexpected process.env access: ${prop}`);
        }
        return Reflect.get(target, prop);
      },
      has(target, prop) {
        if (typeof prop === "string" && !isAllowedEnvKey(prop)) {
          throw new Error(`Unexpected process.env access: ${prop}`);
        }
        return Reflect.has(target, prop);
      },
      ownKeys(target) {
        const keys = Reflect.ownKeys(target);
        for (const key of keys) {
          if (typeof key === "string" && !isAllowedEnvKey(key)) {
            throw new Error(`Unexpected process.env access: ${key}`);
          }
        }
        return keys;
      },
    });

    try {
      process.chdir(tempDir);
      process.env = envProxy;

      await expect(
        invokeCommand("cronjob:list", [], {
          token: "placeholder-a",
          userAgent: "headless-test",
        }),
      ).rejects.toThrow(/No project ID given/);
      expect(projectScope.isDone()).toBe(false);
      expect(cronjobScope.isDone()).toBe(false);

      const result = await invokeCommand(
        "cronjob:list",
        ["--project-id", projectId],
        { token: "placeholder-a", userAgent: "headless-test" },
      );

      expect(result).toEqual(cronjobs);
      expect(projectScope.isDone()).toBe(true);
      expect(cronjobScope.isDone()).toBe(true);
    } finally {
      process.env = originalEnv;
      process.chdir(originalCwd);
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("prints nothing, never exits and keeps the API error status", async () => {
    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    const exitSpy = jest
      .spyOn(process, "exit")
      .mockImplementation((() => undefined) as never);

    try {
      const projectsScope = nock("https://api.mittwald.de")
        .get("/v2/projects")
        .reply(200, projects);
      const result = await invokeCommand("project:list", [], {
        token: "placeholder-a",
        userAgent: "headless-test",
      });
      expect(result).toEqual(projects);
      expect(projectsScope.isDone()).toBe(true);

      const notFoundScope = nock("https://api.mittwald.de")
        .get(`/v2/redis-databases/${redisDatabaseId}`)
        .reply(404, { message: "Not found" });
      const apiError = await invokeCommand(
        "database:redis:get",
        [redisDatabaseId],
        { token: "placeholder-a", userAgent: "headless-test" },
      ).then(
        () => undefined,
        (err: unknown) => err,
      );
      expect(apiError).toBeInstanceOf(HeadlessApiError);
      expect((apiError as HeadlessApiError).status).toBe(404);
      expect((apiError as HeadlessApiError).body).toEqual({
        message: "Not found",
      });
      expect(notFoundScope.isDone()).toBe(true);

      await expect(
        invokeCommand("database:redis:get", [], {
          token: "placeholder-a",
          userAgent: "headless-test",
        }),
      ).rejects.toThrow();

      expect(stdoutSpy).not.toHaveBeenCalled();
      expect(stderrSpy).not.toHaveBeenCalled();
      expect(exitSpy).not.toHaveBeenCalled();
    } finally {
      stdoutSpy.mockRestore();
      stderrSpy.mockRestore();
      exitSpy.mockRestore();
    }
  });

  it("keeps concurrent invocations apart", async () => {
    const scopeA = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("x-access-token", "placeholder-a")
      .delay(50)
      .reply(200, projects);
    const scopeB = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("x-access-token", "placeholder-b")
      .reply(200, otherProjects);

    const [resultA, resultB] = await Promise.all([
      invokeCommand("project:list", [], {
        token: "placeholder-a",
        userAgent: "headless-test",
      }),
      invokeCommand("project:list", [], {
        token: "placeholder-b",
        userAgent: "headless-test",
      }),
    ]);

    expect(resultA).toEqual(projects);
    expect(resultB).toEqual(otherProjects);
    expect(scopeA.isDone()).toBe(true);
    expect(scopeB.isDone()).toBe(true);
  });

  it("ignores --token in argv", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("x-access-token", "placeholder-a")
      .reply(200, projects);

    const result = await invokeCommand(
      "project:list",
      ["--token", "placeholder-other"],
      { token: "placeholder-a", userAgent: "headless-test" },
    );

    expect(result).toEqual(projects);
    expect(scope.isDone()).toBe(true);
  });

  it("sends nothing when the signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, projects);

    await expect(
      invokeCommand("project:list", [], {
        token: "placeholder-a",
        userAgent: "headless-test",
        signal: controller.signal,
      }),
    ).rejects.toThrow();
    expect(scope.isDone()).toBe(false);

    nock.cleanAll();
    const freshScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, projects);
    const result = await invokeCommand("project:list", [], {
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    expect(result).toEqual(projects);
    expect(freshScope.isDone()).toBe(true);
  });

  it("cancels an invocation when its signal aborts in flight", async () => {
    const controller = new AbortController();
    nock("https://api.mittwald.de")
      .get("/v2/projects")
      .delay(200)
      .reply(200, projects);

    const request = invokeCommand("project:list", [], {
      token: "placeholder-a",
      userAgent: "headless-test",
      signal: controller.signal,
    });
    const assertion = expect(request).rejects.toThrow();
    await delay(50);
    controller.abort();
    await assertion;
  });
});
