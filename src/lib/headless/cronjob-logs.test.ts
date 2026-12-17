// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/execution/logs.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { HeadlessApiError } from "./errors.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const cronjobId = "a1b2c3d4-1111-4abc-9def-0123456789ab";
const executionId = "b2c3d4e5-2222-4bcd-8ef0-1234567890ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless cronjob:execution:logs", () => {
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

  function mockCronjobExecution(logPath: string) {
    nock("https://api.mittwald.de")
      .get(`/v2/cronjobs/${cronjobId}`)
      .reply(200, { id: cronjobId, projectId });
    nock("https://api.mittwald.de")
      .get(`/v2/cronjobs/${cronjobId}/executions/${executionId}`)
      .reply(200, {
        id: executionId,
        cronjobId,
        logPath,
        status: "Complete",
        successful: true,
      });
  }

  it("rejects a headless response over maxContentLength after one request", async () => {
    const limit = 16 * 1024 * 1024;
    const logPath = "logs/cronjob.log";
    const body = Buffer.alloc(limit + 1, "a");
    let requests = 0;
    mockCronjobExecution(logPath);
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/filesystem-file-content`)
      .query({ file: logPath, inline: "true" })
      .times(2)
      .reply(() => {
        requests += 1;
        return [200, body];
      });

    const error = await invokeCommand(
      "cronjob:execution:logs",
      [cronjobId, executionId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessApiError);
    expect((error as HeadlessApiError).code).toBe("ERR_BAD_RESPONSE");
    expect((error as Error).message).toBe(
      `maxContentLength size of ${limit} exceeded`,
    );
    expect(requests).toBe(1);
  }, 30000);

  it("stops when onRequest vetoes the file content operation", async () => {
    const logPath = "logs/cronjob.log";
    mockCronjobExecution(logPath);
    const contentScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/filesystem-file-content`)
      .query({ file: logPath, inline: "true" })
      .reply(200, "logs");
    const expectedError = new Error("placeholder-onrequest-error");

    const error = await invokeCommand(
      "cronjob:execution:logs",
      [cronjobId, executionId],
      {
        ...headlessOptions,
        onRequest: (operation) => {
          if (
            operation.operationId === "project-file-system-get-file-content"
          ) {
            throw expectedError;
          }
        },
      },
    ).catch((err: unknown) => err);

    expect(error).toBe(expectedError);
    expect(contentScope.isDone()).toBe(false);
  });
});
