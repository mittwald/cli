// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/execution/logs.js";
import "../../commands/conversation/close.js";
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
import { createApiClient } from "../apiutil/createApiClient.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const cronjobId = "a1b2c3d4-1111-4abc-9def-0123456789ab";
const executionId = "b2c3d4e5-2222-4bcd-8ef0-1234567890ab";
const conversationId = "186f8f22-aa0f-42bf-909d-757cb9d27b04";

function makeClient() {
  return createApiClient({
    token: "placeholder-a",
    userAgent: "headless-test",
  });
}

describe("headless custom run commands", () => {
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

  it("returns cronjob execution logs as a string", async () => {
    const logPath = "logs/cronjob.log";
    const logs = "line 1\nline 2\n";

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
    const logsScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/filesystem-file-content`)
      .query({ file: logPath, inline: "true" })
      .reply(200, logs);

    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand(
      "cronjob:execution:logs",
      [cronjobId, executionId],
      { apiClient: makeClient() },
    );

    expect(result).toBe(logs);
    expect(logsScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("closes a conversation and returns the response data", async () => {
    const now = new Date();
    const user = {
      userId: "6dbd84b5-74e0-43ed-8a81-b0b8a0405a47",
      clearName: "John Doe",
    };
    const conversation = {
      conversationId,
      shortId: "CONV-ID",
      createdAt: now.toJSON(),
      title: "Test conversation",
      status: "open",
      visibility: "shared",
      mainUser: user,
    };

    nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .reply(200, conversation);
    const closeScope = nock("https://api.mittwald.de")
      .put(`/v2/conversations/${conversationId}/status`, { status: "closed" })
      .reply(200, { conversationId });

    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand("conversation:close", [conversationId], {
      apiClient: makeClient(),
    });

    expect(result).toEqual({ conversationId });
    expect(closeScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });
});
