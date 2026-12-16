// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/get.js";
import "../../commands/project/get.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { invokeCommand, loadCliConfig } from "./headless.js";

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

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless render commands", () => {
  beforeAll(async () => {
    await loadCliConfig();
  }, 30000);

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
    } finally {
      if (originalBaseUrl === undefined) {
        delete process.env.MITTWALD_API_BASE_URL;
      } else {
        process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
      }
    }
  }, 30000);
});
