// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "./node.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import {
  invokeCommand,
  listHeadlessCommands,
} from "../../../lib/headless/headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const appId = "3e7f920b-a711-4d2f-9871-661e1b41a2f0";
const versionId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const installationId = "8a91a2b3-4444-4abc-9def-0123456789ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless app:create:node", () => {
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

  it("creates an installation without admin flags", async () => {
    const installation = {
      id: installationId,
      projectId,
      appId,
      appVersion: { current: versionId, desired: versionId },
    };

    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .times(2)
      .reply(200, { id: projectId, shortId: "p-abc123" });
    nock("https://api.mittwald.de").get("/v2/users/self").reply(200, {
      userId: "6dbd84b5-74e0-43ed-8a81-b0b8a0405a47",
      email: "placeholder@example.invalid",
    });
    nock("https://api.mittwald.de")
      .get(`/v2/apps/${appId}/versions`)
      .reply(200, [
        {
          id: versionId,
          appId,
          internalVersion: "22.0.0",
          externalVersion: "22",
        },
      ]);
    const postScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/app-installations`)
      .reply(201, { id: installationId });
    nock("https://api.mittwald.de")
      .get(`/v2/app-installations/${installationId}`)
      .times(2)
      .reply(200, installation);

    const result = await invokeCommand(
      "app:create:node",
      ["--project-id", projectId, "--site-title", "placeholder site"],
      headlessOptions,
    );

    expect(result).toMatchObject({
      appInstallation: installation,
      appVersion: { id: versionId },
    });
    expect(postScope.isDone()).toBe(true);
  });
});
