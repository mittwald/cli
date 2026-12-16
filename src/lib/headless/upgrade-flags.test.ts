// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/app/upgrade.js";
import "../../commands/database/mysql/upgrade.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { HeadlessInteractionError } from "../../api/headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const appId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const appInstallationId = "8a91a2b3-4444-4abc-9def-0123456789ab";
const currentVersionId = "6e7f8091-2222-4abc-9def-0123456789ab";
const targetVersionId = "7f8091a2-3333-4abc-9def-0123456789ab";
const databaseId = "83e0cb85-dcf7-4968-8646-87a63980ae91";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

function mockAppUpgrade(): nock.Scope {
  nock("https://api.mittwald.de")
    .get(`/v2/app-installations/${appInstallationId}`)
    .times(3)
    .reply(200, {
      id: appInstallationId,
      appId,
      appVersion: { current: currentVersionId, desired: currentVersionId },
      description: "placeholder installation",
    });
  nock("https://api.mittwald.de")
    .get(`/v2/apps/${appId}`)
    .reply(200, { id: appId, name: "WordPress" });
  nock("https://api.mittwald.de")
    .get(`/v2/apps/${appId}/versions/${currentVersionId}/update-candidates`)
    .reply(200, [
      {
        id: targetVersionId,
        appId,
        externalVersion: "2.0",
        internalVersion: "2.0.0",
      },
    ]);
  nock("https://api.mittwald.de")
    .get(`/v2/apps/${appId}/versions/${currentVersionId}`)
    .reply(200, {
      id: currentVersionId,
      appId,
      externalVersion: "1.0",
      internalVersion: "1.0.0",
    });
  return nock("https://api.mittwald.de")
    .patch(`/v2/app-installations/${appInstallationId}`)
    .reply(204);
}

function mockMysqlUpgrade(): nock.Scope {
  nock("https://api.mittwald.de")
    .get(`/v2/mysql-databases/${databaseId}`)
    .times(2)
    .reply(200, {
      id: databaseId,
      name: "placeholder-db",
      description: "placeholder database",
      version: "8.0",
      statusSetAt: "2026-01-01T00:00:00.000Z",
      status: "ready",
      isReady: true,
    });
  nock("https://api.mittwald.de")
    .get("/v2/mysql-versions")
    .reply(200, [
      { number: "8.0", disabled: false },
      { number: "8.4", disabled: false },
    ]);
  return nock("https://api.mittwald.de")
    .patch(`/v2/mysql-databases/${databaseId}`)
    .reply(204);
}

describe("headless upgrade flags", () => {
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

  it("rejects app:upgrade without --force and sends no PATCH", async () => {
    const patchScope = mockAppUpgrade();

    const error = await invokeCommand(
      "app:upgrade",
      [appInstallationId, "--target-version", "2.0"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--force");
    expect(patchScope.isDone()).toBe(false);
  });

  it("rejects app:upgrade with --quiet and without --force and sends no PATCH", async () => {
    const patchScope = mockAppUpgrade();

    const error = await invokeCommand(
      "app:upgrade",
      [appInstallationId, "--target-version", "2.0", "--quiet"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--force");
    expect(patchScope.isDone()).toBe(false);
  });

  it("rejects app:upgrade without --target-version naming --target-version", async () => {
    const patchScope = mockAppUpgrade();

    const error = await invokeCommand(
      "app:upgrade",
      [appInstallationId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--target-version");
    expect(patchScope.isDone()).toBe(false);
  });

  it("rejects database:mysql:upgrade without --force and sends no PATCH", async () => {
    const patchScope = mockMysqlUpgrade();

    const error = await invokeCommand(
      "database:mysql:upgrade",
      [databaseId, "--version", "8.4"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--force");
    expect(patchScope.isDone()).toBe(false);
  });

  it("rejects database:mysql:upgrade with --quiet and without --force and sends no PATCH", async () => {
    const patchScope = mockMysqlUpgrade();

    const error = await invokeCommand(
      "database:mysql:upgrade",
      [databaseId, "--version", "8.4", "--quiet"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--force");
    expect(patchScope.isDone()).toBe(false);
  });

  it("rejects database:mysql:upgrade without --version naming --version", async () => {
    const patchScope = mockMysqlUpgrade();

    const error = await invokeCommand(
      "database:mysql:upgrade",
      [databaseId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--version");
    expect(patchScope.isDone()).toBe(false);
  });
});
