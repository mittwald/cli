// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import { runCommand } from "@oclif/test";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nock from "nock";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import "../../commands/project/list.js";
import "../../commands/cronjob/list.js";
import "../../commands/database/redis/get.js";
import "../../commands/project/delete.js";
import { createApiClient } from "../apiutil/createApiClient.js";
import {
  invokeCommand,
  listHeadlessCommands,
  loadCliConfig,
} from "./headless.js";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

async function runCli(args: string[]) {
  const originalLog = console.log;
  console.log = (...values: unknown[]) => {
    process.stdout.write(`${values.map(String).join(" ")}\n`);
  };
  try {
    return await runCommand(args, { root: packageRoot });
  } finally {
    console.log = originalLog;
  }
}

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const secondProjectId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
const redisDatabaseId = "4b1f8e2a-1111-4bcd-9abc-1234567890ab";

const projects = [
  {
    id: projectId,
    shortId: "p-abc123",
    customerId: "d1f2e3a4-5678-4abc-9def-0123456789ab",
    description: "First project",
    readiness: "ready",
    enabled: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: secondProjectId,
    shortId: "p-def456",
    customerId: "d1f2e3a4-5678-4abc-9def-0123456789ab",
    description: "Second project",
    readiness: "ready",
    enabled: true,
    createdAt: "2026-02-01T00:00:00.000Z",
  },
];

const cronjobs = [
  {
    id: "a1b2c3d4-1111-4abc-9def-0123456789ab",
    shortId: "cj-abc123",
    description: "Nightly job",
    interval: "0 2 * * *",
    timeZone: "UTC",
    createdAt: "2026-01-15T00:00:00.000Z",
  },
];

const redisDatabase = {
  id: redisDatabaseId,
  name: "redis-abc123",
  description: "Redis for project",
  host: "redis.example.invalid",
  port: 12345,
  createdAt: "2026-01-20T00:00:00.000Z",
};

describe("headless", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterAll(() => {
    nock.restore();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("loads the CLI config from the package root", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "mw-headless-"));
    const originalCwd = process.cwd();
    try {
      process.chdir(tempDir);
      const config = await loadCliConfig();
      expect(config.root).toBe(packageRoot);
    } finally {
      process.chdir(originalCwd);
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("lists projects", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, projects);
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    const result = await invokeCommand("project:list", [], {
      apiClient: client,
    });

    expect(result).toEqual(projects);
    expect(scope.isDone()).toBe(true);
  });

  it("lists cron jobs of the given project", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/cronjobs`)
      .query({ includeServiceCronjobs: "true" })
      .reply(200, cronjobs);
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    const result = await invokeCommand(
      "cronjob:list",
      ["--project-id", projectId],
      { apiClient: client },
    );

    expect(result).toEqual(cronjobs);
    expect(scope.isDone()).toBe(true);
  });

  it("gets a redis database", async () => {
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/redis-databases/${redisDatabaseId}`)
      .reply(200, redisDatabase);
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    const result = await invokeCommand(
      "database:redis:get",
      [redisDatabaseId],
      { apiClient: client },
    );

    expect(result).toEqual(redisDatabase);
    expect(scope.isDone()).toBe(true);
  });

  it("returns what --output json prints", async () => {
    const originalBaseUrl = process.env.MITTWALD_API_BASE_URL;
    delete process.env.MITTWALD_API_BASE_URL;
    try {
      const fixtures = [
        {
          argv: ["project:list"],
          reply: projects,
          setup: () => {
            nock("https://api.mittwald.de")
              .get("/v2/projects")
              .reply(200, projects);
          },
          invoke: (client: MittwaldAPIV2Client) =>
            invokeCommand("project:list", [], { apiClient: client }),
        },
        {
          argv: ["cronjob:list", "--project-id", projectId],
          reply: cronjobs,
          setup: () => {
            nock("https://api.mittwald.de")
              .get(`/v2/projects/${projectId}`)
              .reply(200, { id: projectId });
            nock("https://api.mittwald.de")
              .get(`/v2/projects/${projectId}/cronjobs`)
              .query({ includeServiceCronjobs: "true" })
              .reply(200, cronjobs);
          },
          invoke: (client: MittwaldAPIV2Client) =>
            invokeCommand("cronjob:list", ["--project-id", projectId], {
              apiClient: client,
            }),
        },
        {
          argv: ["database:redis:get", redisDatabaseId],
          reply: redisDatabase,
          setup: () => {
            nock("https://api.mittwald.de")
              .get(`/v2/redis-databases/${redisDatabaseId}`)
              .reply(200, redisDatabase);
          },
          invoke: (client: MittwaldAPIV2Client) =>
            invokeCommand("database:redis:get", [redisDatabaseId], {
              apiClient: client,
            }),
        },
      ];

      for (const fixture of fixtures) {
        const client = createApiClient({
          token: "placeholder-a",
          userAgent: "headless-test",
        });
        fixture.setup();
        const result = await fixture.invoke(client);
        expect(result).toEqual(fixture.reply);

        nock.cleanAll();
        fixture.setup();
        const { stdout, stderr, error } = await runCli([
          ...fixture.argv,
          "--output",
          "json",
          "--token",
          "placeholder-a",
        ]);

        expect(error).toBeUndefined();
        expect(stderr).toBe("");
        expect(JSON.parse(stdout)).toEqual(result);
        nock.cleanAll();
      }
    } finally {
      if (originalBaseUrl === undefined) {
        delete process.env.MITTWALD_API_BASE_URL;
      } else {
        process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
      }
    }
  });

  it("rejects unsupported commands", async () => {
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    await expect(
      invokeCommand("project:delete", ["p-xxxxxx"], { apiClient: client }),
    ).rejects.toThrow(/Command "project:delete" is not supported headless/);
  });

  it("rejects unknown commands and aliases", async () => {
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    await expect(
      invokeCommand("does:not:exist", [], { apiClient: client }),
    ).rejects.toThrow(/Unknown command "does:not:exist"/);
    await expect(
      invokeCommand("project:cronjob:list", [], { apiClient: client }),
    ).rejects.toThrow(/Unknown command "project:cronjob:list"/);
  });

  it("lists supported commands without output and token flags", async () => {
    const commands = await listHeadlessCommands();
    const ids = commands.map((c) => c.id);

    expect(ids).toEqual(
      expect.arrayContaining([
        "project:list",
        "cronjob:list",
        "database:redis:get",
      ]),
    );
    expect(ids).not.toContain("project:delete");
    expect(ids).not.toContain("project:cronjob:list");

    const cronjobListFlags = Object.keys(
      commands.find((c) => c.id === "cronjob:list")?.flags ?? {},
    );
    expect(cronjobListFlags).toContain("project-id");
    expect(cronjobListFlags).not.toContain("token");
    expect(cronjobListFlags).not.toContain("output");
    expect(cronjobListFlags).not.toContain("extended");

    const redisGetArgs = Object.keys(
      commands.find((c) => c.id === "database:redis:get")?.args ?? {},
    );
    expect(redisGetArgs).toContain("id");
  });
});
