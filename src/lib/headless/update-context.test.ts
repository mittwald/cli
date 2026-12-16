// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/create.js";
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

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless --update-context", () => {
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

  it("rejects project:create with --update-context before any request", async () => {
    const serverScope = nock("https://api.mittwald.de")
      .get("/v2/servers/s-abc123")
      .reply(200, { id: "placeholder-server" });
    const createScope = nock("https://api.mittwald.de")
      .post("/v2/projects")
      .reply(201, { id: "placeholder-project" });

    const error = await invokeCommand(
      "project:create",
      [
        "--server-id",
        "s-abc123",
        "--description",
        "placeholder project",
        "--update-context",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--update-context");
    expect(serverScope.isDone()).toBe(false);
    expect(createScope.isDone()).toBe(false);
  });
});
