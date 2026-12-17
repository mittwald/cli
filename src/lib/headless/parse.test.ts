// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/conversation/create.js";
import { Create as MySQLCreate } from "../../commands/database/mysql/create.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import { Config } from "@oclif/core";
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

  it("ignores MYSQL_PWD headless without changing the CLI default", async () => {
    class CliMySQLCreate extends MySQLCreate {
      async parseUserPassword() {
        const { flags } = await this.parse(MySQLCreate);
        return flags["user-password"];
      }
    }

    const original = process.env.MYSQL_PWD;
    const password = "placeholder-env-password";
    process.env.MYSQL_PWD = password;
    const createScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mysql-databases`)
      .reply(201, {});
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });

    try {
      const argv = [
        "--project-id",
        projectId,
        "--version",
        "8.0",
        "--description",
        "social media",
      ];
      await expect(
        invokeCommand("database:mysql:create", argv, headlessOptions),
      ).rejects.toBeInstanceOf(HeadlessInteractionError);
      expect(createScope.isDone()).toBe(false);

      const config = await Config.load({
        root: process.cwd(),
        userPlugins: false,
        devPlugins: false,
      });
      const command = new CliMySQLCreate(argv, config);
      await expect(command.parseUserPassword()).resolves.toBe(password);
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
          "--description=--user-password",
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
