// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/update.js";
import "../../commands/cronjob/delete.js";
import "../../commands/database/mysql/create.js";
import "../../commands/domain/virtualhost/update.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import nock from "nock";
import { HeadlessInteractionError } from "../../api/headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const cronjobId = "a1b2c3d4-1111-4abc-9def-0123456789ab";
const virtualHostId = "3ecaf1a9-6eb4-4869-b811-8a13c3a2e745";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless exec commands", () => {
  beforeAll(async () => {
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("runs an exec command and returns its result", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const scope = nock("https://api.mittwald.de")
      .patch(`/v2/projects/${projectId}`, { description: "x" })
      .reply(204);
    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand(
      "project:update",
      [projectId, "--description", "x"],
      headlessOptions,
    );

    expect(result).toBeUndefined();
    expect(scope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("deletes with --force", async () => {
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(204);

    const result = await invokeCommand(
      "cronjob:delete",
      [cronjobId, "--force"],
      headlessOptions,
    );

    expect(result).toBeUndefined();
    expect(scope.isDone()).toBe(true);
  });

  it("refuses to delete without --force", async () => {
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(204);

    const error = await invokeCommand(
      "cronjob:delete",
      [cronjobId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("confirm");
    expect(scope.isDone()).toBe(false);
  });

  it("rejects a delete with --quiet and without --force", async () => {
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(204);

    const error = await invokeCommand(
      "cronjob:delete",
      [cronjobId, "--quiet"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--force");
    expect(scope.isDone()).toBe(false);
  });

  it("rejects with the API error when a forced delete is refused", async () => {
    const errorBody = {
      message: "The cron job cannot be deleted",
      type: "Conflict",
    };
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(409, errorBody);

    const error = await invokeCommand(
      "cronjob:delete",
      [cronjobId, "--force"],
      headlessOptions,
    ).catch((err: unknown) => err);

    if (!(error instanceof Error)) {
      throw new Error("expected invokeCommand to reject with an Error");
    }
    expect(error).not.toBeInstanceOf(HeadlessInteractionError);

    const response =
      "response" in error && typeof error.response === "object"
        ? error.response
        : null;
    const status =
      response !== null && "status" in response ? response.status : undefined;
    const data =
      response !== null && "data" in response ? response.data : undefined;
    expect(status).toBe(409);
    expect(data).toEqual(errorBody);
    expect(scope.isDone()).toBe(true);
  });

  it("rejects when a command needs input", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const originalMysqlPwd = process.env.MYSQL_PWD;
    delete process.env.MYSQL_PWD;
    try {
      const error = await invokeCommand(
        "database:mysql:create",
        ["--project-id", projectId, "--version", "8.0", "--description", "x"],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("password");
    } finally {
      if (originalMysqlPwd === undefined) {
        delete process.env.MYSQL_PWD;
      } else {
        process.env.MYSQL_PWD = originalMysqlPwd;
      }
    }
  });

  it("rejects with a normalized Error for a command failure", async () => {
    const error = await invokeCommand(
      "domain:virtualhost:update",
      [virtualHostId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(
      "You need to specify at least one path mapping",
    );
  });
});
