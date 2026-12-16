// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/get.js";
import "../../commands/project/get.js";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nock from "nock";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const cronjobId = "a1b2c3d4-1111-4abc-9def-0123456789ab";

const project = {
  id: projectId,
  shortId: "p-abc123",
  customerId: "d1f2e3a4-5678-4abc-9def-0123456789ab",
  description: "First project",
  readiness: "ready",
  enabled: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const cronjob = {
  id: cronjobId,
  shortId: "cj-abc123",
  projectId,
  description: "Nightly job",
  interval: "0 2 * * *",
  timeZone: "UTC",
  createdAt: "2026-01-15T00:00:00.000Z",
};

let server: Server;
let baseUrl: string;

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

function runCli(args: string[]) {
  return new Promise<{ stdout: string; error?: Error }>((resolve) => {
    const child = spawn(process.execPath, ["bin/run.js", ...args], {
      cwd: packageRoot,
      env: { ...process.env, MITTWALD_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.on("error", (error) => resolve({ stdout, error }));
    child.on("close", (code) => {
      resolve({
        stdout,
        error:
          code === 0
            ? undefined
            : new Error(`Command exited with code ${code}`),
      });
    });
  });
}

describe("headless render commands", () => {
  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.headers["x-access-token"] !== "placeholder-a") {
        res.writeHead(401).end();
        return;
      }
      if (req.method === "GET" && req.url === `/v2/cronjobs/${cronjobId}`) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(cronjob));
        return;
      }
      if (req.method === "GET" && req.url === `/v2/projects/${projectId}`) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(project));
        return;
      }
      res.writeHead(404).end();
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new Error("Test server has no port");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
    await listHeadlessCommands();
  }, 30000);

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("gets a cron job", async () => {
    const originalBaseUrl = process.env.MITTWALD_API_BASE_URL;
    delete process.env.MITTWALD_API_BASE_URL;
    try {
      const scope = nock("https://api.mittwald.de")
        .get(`/v2/cronjobs/${cronjobId}`)
        .reply(200, cronjob);

      const result = await invokeCommand(
        "cronjob:get",
        [cronjobId],
        headlessOptions,
      );

      expect(result).toEqual(cronjob);
      expect(scope.isDone()).toBe(true);

      const { stdout, error } = await runCli([
        "cronjob:get",
        cronjobId,
        "--output",
        "json",
        "--token",
        "placeholder-a",
      ]);

      expect(error).toBeUndefined();
      expect(JSON.parse(stdout)).toEqual(result);
    } finally {
      if (originalBaseUrl === undefined) {
        delete process.env.MITTWALD_API_BASE_URL;
      } else {
        process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
      }
    }
  }, 30000);

  it("gets a project", async () => {
    const originalBaseUrl = process.env.MITTWALD_API_BASE_URL;
    delete process.env.MITTWALD_API_BASE_URL;
    try {
      const scope = nock("https://api.mittwald.de")
        .get(`/v2/projects/${projectId}`)
        .times(2)
        .reply(200, project);

      const result = await invokeCommand(
        "project:get",
        [projectId],
        headlessOptions,
      );

      expect(result).toEqual(project);
      expect(scope.isDone()).toBe(true);

      const { stdout, error } = await runCli([
        "project:get",
        projectId,
        "--output",
        "json",
        "--token",
        "placeholder-a",
      ]);

      expect(error).toBeUndefined();
      expect(JSON.parse(stdout)).toEqual(result);
    } finally {
      if (originalBaseUrl === undefined) {
        delete process.env.MITTWALD_API_BASE_URL;
      } else {
        process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
      }
    }
  }, 30000);
});
