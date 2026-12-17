// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/app/get.js";
import "../../commands/backup/get.js";
import "../../commands/cronjob/get.js";
import "../../commands/project/filesystem/usage.js";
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
const appInstallationId = "8a91a2b3-4444-4abc-9def-0123456789ab";
const appId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const backupId = "b1c2d3e4-3333-4abc-9def-0123456789ab";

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

const projectWithDirectories = {
  ...project,
  directories: {
    Home: "/home/placeholder",
  },
};

const appInstallation = {
  id: appInstallationId,
  appId,
  appName: "WordPress",
  appExternalVersion: "6.0",
  description: "Blog",
  disabled: false,
  installationPath: "/html",
  phase: "ready",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const backup = {
  id: backupId,
  projectId,
  description: "Nightly backup",
  createdAt: "2026-01-15T00:00:00.000Z",
};

const diskUsage = {
  path: "/home/placeholder",
  totalBytes: 2147483648,
  usedBytes: 1073741824,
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

  it("gets an app installation and rejects on 404", async () => {
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/app-installations/${appInstallationId}`)
      .times(2)
      .reply(200, appInstallation);

    const result = await invokeCommand(
      "app:get",
      [appInstallationId],
      headlessOptions,
    );

    expect(result).toEqual(appInstallation);
    expect(scope.isDone()).toBe(true);

    nock.cleanAll();
    const missingScope = nock("https://api.mittwald.de")
      .get(`/v2/app-installations/${appInstallationId}`)
      .reply(404, { message: "placeholder not found" });

    await expect(
      invokeCommand("app:get", [appInstallationId], headlessOptions),
    ).rejects.toThrow(/404/);
    expect(missingScope.isDone()).toBe(true);
  }, 30000);

  it("gets a backup and rejects on 404", async () => {
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/project-backups/${backupId}`)
      .reply(200, backup);

    const result = await invokeCommand(
      "backup:get",
      [backupId],
      headlessOptions,
    );

    expect(result).toEqual(backup);
    expect(scope.isDone()).toBe(true);

    nock.cleanAll();
    const missingScope = nock("https://api.mittwald.de")
      .get(`/v2/project-backups/${backupId}`)
      .reply(404, { message: "placeholder not found" });

    await expect(
      invokeCommand("backup:get", [backupId], headlessOptions),
    ).rejects.toThrow(/404/);
    expect(missingScope.isDone()).toBe(true);
  }, 30000);

  it("gets project filesystem usage and rejects when the project fetch fails", async () => {
    const projectScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .times(2)
      .reply(200, projectWithDirectories);
    const usageScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/filesystem-disk-usage`)
      .query({ directory: "/home/placeholder" })
      .reply(200, diskUsage);

    const result = await invokeCommand(
      "project:filesystem:usage",
      [projectId],
      headlessOptions,
    );

    expect(result).toEqual(diskUsage);
    expect(projectScope.isDone()).toBe(true);
    expect(usageScope.isDone()).toBe(true);

    nock.cleanAll();
    const failingProjectScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(404, { message: "placeholder not found" });
    const unusedUsageScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/filesystem-disk-usage`)
      .query(true)
      .reply(200, diskUsage);

    await expect(
      invokeCommand("project:filesystem:usage", [projectId], headlessOptions),
    ).rejects.toThrow(/404/);
    expect(failingProjectScope.isDone()).toBe(true);
    expect(unusedUsageScope.isDone()).toBe(false);
  }, 30000);
});
