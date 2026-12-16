// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/conversation/reply.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const conversationId = "186f8f22-aa0f-42bf-909d-757cb9d27b04";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless conversation:reply failure", () => {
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

  it("rejects when the message POST fails", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .reply(200, { conversationId });
    const messageScope = nock("https://api.mittwald.de")
      .post(`/v2/conversations/${conversationId}/messages`)
      .reply(500, { message: "placeholder message failure" });

    const error = await invokeCommand(
      "conversation:reply",
      [conversationId, "--message", "Hello, World!"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect(messageScope.isDone()).toBe(true);
  });
});
