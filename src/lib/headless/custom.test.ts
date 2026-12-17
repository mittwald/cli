// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/execution/logs.js";
import "../../commands/conversation/close.js";
import "../../commands/conversation/create.js";
import "../../commands/conversation/reply.js";
import "../../commands/conversation/show.js";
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
const executionId = "b2c3d4e5-2222-4bcd-8ef0-1234567890ab";
const conversationId = "186f8f22-aa0f-42bf-909d-757cb9d27b04";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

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
      headlessOptions,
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

    const result = await invokeCommand(
      "conversation:close",
      [conversationId],
      headlessOptions,
    );

    expect(result).toEqual({ conversationId });
    expect(closeScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("shows a conversation and returns it with its messages", async () => {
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
    const messages = [
      {
        conversationId,
        type: "STATUS_UPDATE",
        createdAt: now.toJSON(),
        meta: { user },
        messageContent: "CONVERSATION_CREATED",
      },
      {
        messageId: "10a59409-ff2d-478e-b07f-72c8f9f5b63f",
        conversationId,
        type: "MESSAGE",
        createdAt: now.toJSON(),
        createdBy: user,
        messageContent: "Hello, World!",
      },
    ];

    nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .twice()
      .reply(200, conversation);
    const messagesScope = nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}/messages`)
      .reply(200, messages);

    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand(
      "conversation:show",
      [conversationId],
      headlessOptions,
    );

    expect(result).toEqual({ conversation, messages });
    expect(messagesScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("creates a conversation with the given title and category", async () => {
    const categoryId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
    const messageId = "10a59409-ff2d-478e-b07f-72c8f9f5b63f";

    const categoriesScope = nock("https://api.mittwald.de")
      .get("/v2/conversation-categories")
      .reply(200, [{ categoryId, name: "billing" }]);
    const createScope = nock("https://api.mittwald.de")
      .post("/v2/conversations", {
        title: "Test conversation",
        categoryId,
      })
      .reply(201, { conversationId });
    const messageScope = nock("https://api.mittwald.de")
      .post(`/v2/conversations/${conversationId}/messages`, {
        messageContent: "Hello, World!",
      })
      .reply(201, { conversationId, messageId });

    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand(
      "conversation:create",
      [
        "--title",
        "Test conversation",
        "--category",
        "billing",
        "--message",
        "Hello, World!",
      ],
      headlessOptions,
    );

    expect(result).toEqual({ conversationId, messageId });
    expect(categoriesScope.isDone()).toBe(true);
    expect(createScope.isDone()).toBe(true);
    expect(messageScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("replies to a conversation and returns the response data", async () => {
    const messageId = "10a59409-ff2d-478e-b07f-72c8f9f5b63f";
    const messageBody = "This is my reply.";

    nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .reply(200, { conversationId });
    const messageScope = nock("https://api.mittwald.de")
      .post(`/v2/conversations/${conversationId}/messages`, {
        messageContent: messageBody,
      })
      .reply(201, { conversationId, messageId });

    const stdoutSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const result = await invokeCommand(
      "conversation:reply",
      [conversationId, "--message", messageBody],
      headlessOptions,
    );

    expect(result).toEqual({ conversationId, messageId });
    expect(messageScope.isDone()).toBe(true);
    expect(stdoutSpy).not.toHaveBeenCalled();
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it.each([
    {
      kind: "missing",
      messageArg: [],
      errorType: Error,
      errorMessage: "Missing required flag message",
    },
    {
      kind: "empty",
      messageArg: ["--message", ""],
      errorType: HeadlessInteractionError,
      errorMessage: "Flag --message is required headless",
    },
  ])(
    "rejects --message that is $kind before writing a conversation",
    async ({ messageArg, errorType, errorMessage }) => {
      const createError = await invokeCommand(
        "conversation:create",
        [
          "--title",
          "Test conversation",
          "--category",
          "general",
          ...messageArg,
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(createError).toBeInstanceOf(errorType);
      expect((createError as Error).message).toContain(errorMessage);

      const conversationScope = nock("https://api.mittwald.de")
        .get(`/v2/conversations/${conversationId}`)
        .reply(200, {
          conversationId,
          shortId: "CONV-ID",
          createdAt: new Date().toJSON(),
          title: "Test conversation",
          status: "open",
          visibility: "shared",
          mainUser: {
            userId: "6dbd84b5-74e0-43ed-8a81-b0b8a0405a47",
            clearName: "John Doe",
          },
        });

      const replyError = await invokeCommand(
        "conversation:reply",
        [conversationId, ...messageArg],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(replyError).toBeInstanceOf(errorType);
      expect((replyError as Error).message).toContain(errorMessage);
      expect(conversationScope.isDone()).toBe(false);
    },
  );

  it("rejects when creating the conversation message fails", async () => {
    const categoryId = "c1d2e3f4-5678-4abc-9def-0123456789ab";

    const categoriesScope = nock("https://api.mittwald.de")
      .get("/v2/conversation-categories")
      .reply(200, [{ categoryId, name: "billing" }]);
    const createScope = nock("https://api.mittwald.de")
      .post("/v2/conversations", {
        title: "Test conversation",
        categoryId,
      })
      .reply(201, { conversationId });
    const messageScope = nock("https://api.mittwald.de")
      .post(`/v2/conversations/${conversationId}/messages`)
      .reply(500, { message: "placeholder message failure" });

    const error = await invokeCommand(
      "conversation:create",
      [
        "--title",
        "Test conversation",
        "--category",
        "billing",
        "--message",
        "Hello, World!",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect(categoriesScope.isDone()).toBe(true);
    expect(createScope.isDone()).toBe(true);
    expect(messageScope.isDone()).toBe(true);
  });

  it("rejects --message-from in headless conversation commands", async () => {
    const error = await invokeCommand(
      "conversation:create",
      [
        "--title",
        "Test conversation",
        "--category",
        "general",
        "--message-from",
        "/nonexistent/headless-message.txt",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect((error as Error).message).toContain(
      "Nonexistent flag: --message-from",
    );
  });
});
