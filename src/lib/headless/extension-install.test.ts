import "../../commands/extension/install.js";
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

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const extensionId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless extension:install", () => {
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

  it("rejects without --consent and sends no install request", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/extensions/${extensionId}`)
      .reply(200, { scopes: ["placeholder:read"] });
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const installScope = nock("https://api.mittwald.de")
      .post("/v2/extension-instances")
      .reply(201, { id: "placeholder-instance" });

    const error = await invokeCommand(
      "extension:install",
      [extensionId, "--project-id", projectId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--consent");
    expect(installScope.isDone()).toBe(false);
  });
});
