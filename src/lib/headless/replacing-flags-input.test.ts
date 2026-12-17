// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/stack/create.js";
import "../../commands/database/mysql/create.js";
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
const stackId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
const databaseId = "83e0cb85-dcf7-4968-8646-87a63980ae91";
const userId = "a8c1eb2a-aa4d-4daf-8e21-9d91d56559ca";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless replacing input flags", () => {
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

  it("rejects stack:create without a required --input and sends no write", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    nock("https://api.mittwald.de")
      .get("/v2/container-templates/tpl-abc123")
      .reply(200, { userInputs: [{ name: "KEY", required: true }] });
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/stacks`)
      .reply(201, { id: stackId });

    const error = await invokeCommand(
      "stack:create",
      [
        "--project-id",
        projectId,
        "--description",
        "placeholder stack",
        "--from-template",
        "tpl-abc123",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--input");
    expect(writeScope.isDone()).toBe(false);
  });

  it("rejects database:mysql:create without --user-password and sends no write", async () => {
    const original = process.env.MYSQL_PWD;
    delete process.env.MYSQL_PWD;
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mysql-databases`)
      .reply(201, { id: databaseId, userId });
    try {
      const error = await invokeCommand(
        "database:mysql:create",
        [
          "--project-id",
          projectId,
          "--version",
          "8.0",
          "--description",
          "placeholder database",
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect((error as Error).message).toContain("--user-password");
      expect(writeScope.isDone()).toBe(false);
    } finally {
      if (original === undefined) {
        delete process.env.MYSQL_PWD;
      } else {
        process.env.MYSQL_PWD = original;
      }
    }
  });
});
