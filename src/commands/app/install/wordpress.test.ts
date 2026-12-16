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
const versionId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless app:install:wordpress", () => {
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

  it("rejects without --admin-pass and sends no create request", async () => {
    const postScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/app-installations`)
      .reply(201, { id: installationId });

    const error = await invokeCommand(
      "app:install:wordpress",
      ["--project-id", projectId, "--admin-user", "placeholder-admin"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "--admin-pass is required in headless mode",
    );
    expect(postScope.isDone()).toBe(false);
  });

  it("creates the installation with --admin-user and --admin-pass", async () => {
    const installation = {
      id: installationId,
      projectId,
      appId: "da3aa3ae-4b6b-4398-a4a8-ee8def827876",
      appVersion: { current: versionId, desired: versionId },
    };

    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .times(2)
      .reply(200, { id: projectId, shortId: "p-abc123" });
    nock("https://api.mittwald.de")
      .get("/v2/users/self")
      .reply(200, {
        userId: "6dbd84b5-74e0-43ed-8a81-b0b8a0405a47",
        email: "placeholder@example.invalid",
        person: { firstName: "Jane", lastName: "Doe" },
      });
    nock("https://api.mittwald.de")
      .get("/v2/ingresses")
      .query({ projectId })
      .reply(200, [
        { isDefault: true, hostname: "placeholder.example.invalid" },
      ]);
    nock("https://api.mittwald.de")
      .get("/v2/apps/da3aa3ae-4b6b-4398-a4a8-ee8def827876/versions")
      .reply(200, [
        {
          id: versionId,
          appId: "da3aa3ae-4b6b-4398-a4a8-ee8def827876",
          internalVersion: "6.0.0",
          externalVersion: "6.0",
        },
      ]);
    const postScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/app-installations`, (body) => {
        if (
          typeof body !== "object" ||
          body === null ||
          !("userInputs" in body)
        ) {
          return false;
        }
        const { userInputs } = body;
        if (!Array.isArray(userInputs)) {
          return false;
        }
        const entries = userInputs.filter(
          (entry): entry is { name: unknown; value: unknown } =>
            typeof entry === "object" &&
            entry !== null &&
            "name" in entry &&
            "value" in entry,
        );
        return (
          entries.some(
            (entry) =>
              entry.name === "admin_user" &&
              entry.value === "placeholder-admin",
          ) &&
          entries.some(
            (entry) =>
              entry.name === "admin_pass" &&
              entry.value === "placeholder-password",
          )
        );
      })
      .reply(201, { id: installationId });
    nock("https://api.mittwald.de")
      .get(`/v2/app-installations/${installationId}`)
      .times(2)
      .reply(200, installation);

    const result = await invokeCommand(
      "app:install:wordpress",
      [
        "--project-id",
        projectId,
        "--admin-user",
        "placeholder-admin",
        "--admin-pass",
        "placeholder-password",
      ],
      headlessOptions,
    );

    expect(result).toMatchObject({
      appInstallation: installation,
      appVersion: { id: versionId },
    });
    expect(postScope.isDone()).toBe(true);
  });
});
