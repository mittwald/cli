// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/create.js";
import "../../commands/stack/create.js";
import "../../commands/app/install/wordpress.js";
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

  it("rejects stack:create with --update-context before any request", async () => {
    const projectScope = nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/stacks`)
      .reply(201, { id: "placeholder-stack" });

    const error = await invokeCommand(
      "stack:create",
      [
        "--project-id",
        projectId,
        "--description",
        "placeholder stack",
        "--update-context",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "Flag --update-context is not available headless",
    );
    expect(projectScope.isDone()).toBe(false);
    expect(createScope.isDone()).toBe(false);
  });

  it("rejects app:install:wordpress with --update-context before any request", async () => {
    const userScope = nock("https://api.mittwald.de")
      .get("/v2/users/self")
      .reply(200, { userId: "placeholder-user" });
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/app-installations`)
      .reply(201, { id: "placeholder-installation" });

    const error = await invokeCommand(
      "app:install:wordpress",
      [
        "--project-id",
        projectId,
        "--admin-user",
        "placeholder-admin",
        "--admin-pass",
        "placeholder-password",
        "--update-context",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "Flag --update-context is not available headless",
    );
    expect(userScope.isDone()).toBe(false);
    expect(createScope.isDone()).toBe(false);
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
    expect((error as Error).message).toBe(
      "Flag --update-context is not available headless",
    );
    expect(serverScope.isDone()).toBe(false);
    expect(createScope.isDone()).toBe(false);
  });
});
