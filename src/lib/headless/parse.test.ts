// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/conversation/create.js";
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

const projectId = "339d6458-839f-4809-a03d-78700069690c";
const databaseId = "83e0cb85-dcf7-4968-8646-87a63980ae91";
const userId = "a8c1eb2a-aa4d-4daf-8e21-9d91d56559ca";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless flag parsing", () => {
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

  it("rejects a missing --user-password when MYSQL_PWD is set", async () => {
    const original = process.env.MYSQL_PWD;
    process.env.MYSQL_PWD = "placeholder-env-password";
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mysql-databases`)
      .reply(201, {});
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });

    try {
      const error = await invokeCommand(
        "database:mysql:create",
        [
          "--project-id",
          projectId,
          "--version",
          "8.0",
          "--description",
          "social media",
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessInteractionError);
      expect(createScope.isDone()).toBe(false);
    } finally {
      if (original === undefined) {
        delete process.env.MYSQL_PWD;
      } else {
        process.env.MYSQL_PWD = original;
      }
    }
  });

  it("rejects when another flag's value is literally --user-password", async () => {
    const original = process.env.MYSQL_PWD;
    process.env.MYSQL_PWD = "placeholder-env-password";
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mysql-databases`)
      .reply(201, {});

    try {
      const error = await invokeCommand(
        "database:mysql:create",
        [
          "--project-id",
          projectId,
          "--version",
          "8.0",
          "--description",
          "--user-password",
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(Error);
      expect(createScope.isDone()).toBe(false);
    } finally {
      if (original === undefined) {
        delete process.env.MYSQL_PWD;
      } else {
        process.env.MYSQL_PWD = original;
      }
    }
  });

  it("uses an explicit --user-password flag", async () => {
    const password = "secret-placeholder";
    let createBody: unknown;
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mysql-databases`, (body) => {
        createBody = body;
        return true;
      })
      .reply(201, { id: databaseId, userId });
    nock("https://api.mittwald.de")
      .get(`/v2/mysql-databases/${databaseId}`)
      .reply(200, { id: databaseId });
    nock("https://api.mittwald.de")
      .get(`/v2/mysql-users/${userId}`)
      .reply(200, { id: userId });

    const result = await invokeCommand(
      "database:mysql:create",
      [
        "--project-id",
        projectId,
        "--version",
        "8.0",
        "--description",
        "social media",
        "--user-password",
        password,
      ],
      headlessOptions,
    );

    expect(result).toEqual({ databaseId, userId });
    expect(createScope.isDone()).toBe(true);
    expect(createBody).toMatchObject({
      user: {
        password,
      },
    });
  });

  it("omits message-from and editor from headless command flags", async () => {
    const commands = await listHeadlessCommands();
    const conversationCreate = commands.find(
      (command) => command.id === "conversation:create",
    );

    expect(conversationCreate).toBeDefined();
    expect(Object.keys(conversationCreate?.flags ?? {})).not.toContain(
      "message-from",
    );
    expect(Object.keys(conversationCreate?.flags ?? {})).not.toContain(
      "editor",
    );
    expect(Object.keys(conversationCreate?.flags ?? {})).toContain("message");
  });
});
