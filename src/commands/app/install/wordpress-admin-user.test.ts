// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "./wordpress.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { HeadlessInteractionError } from "../../../api/headless.js";
import {
  invokeCommand,
  listHeadlessCommands,
} from "../../../lib/headless/headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const installationId = "8a91a2b3-4444-4abc-9def-0123456789ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless app:install:wordpress admin flags", () => {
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

  it("rejects --admin-pass without --admin-user and sends no create request", async () => {
    const postScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/app-installations`)
      .reply(201, { id: installationId });

    const error = await invokeCommand(
      "app:install:wordpress",
      ["--project-id", projectId, "--admin-pass", "placeholder-password"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "Flag --admin-user is required headless",
    );
    expect(postScope.isDone()).toBe(false);
  });
});
