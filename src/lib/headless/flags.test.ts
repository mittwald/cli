// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/create.js";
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

describe("headless flag markers", () => {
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

  it("rejects a rejected flag without any API request", async () => {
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
  });

  it("rejects a missing required flag without any API request", async () => {
    const error = await invokeCommand(
      "app:install:wordpress",
      ["--project-id", projectId, "--admin-user", "placeholder-admin"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "Flag --admin-pass is required headless",
    );
  });

  it("publishes required flags and hides ignored and rejected flags", async () => {
    const commands = await listHeadlessCommands();
    const wordpress = commands.find(
      (command) => command.id === "app:install:wordpress",
    );
    const projectCreate = commands.find(
      (command) => command.id === "project:create",
    );

    expect(wordpress?.flags["admin-pass"]?.required).toBe(true);
    expect(wordpress?.flags["admin-user"]?.required).toBe(true);
    expect(projectCreate?.flags).not.toHaveProperty("token");
    expect(projectCreate?.flags).not.toHaveProperty("update-context");
  });
});
