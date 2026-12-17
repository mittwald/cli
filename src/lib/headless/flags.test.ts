// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import ProjectCreate from "../../commands/project/create.js";
import "../../commands/app/install/wordpress.js";
import "../../commands/conversation/create.js";
import "../../commands/cronjob/create.js";
import "../../commands/mail/address/create.js";
import "../../commands/mail/address/update.js";
import "../../commands/mail/deliverybox/create.js";
import "../../commands/stack/create.js";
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
import { wordpressInstaller } from "../resources/app/installers.js";
import {
  invokeCommand,
  listHeadlessCommands,
  loadCliConfig,
} from "./headless.js";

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

    expect((error as Error).message).toContain(
      "Nonexistent flag: --update-context",
    );
  });

  it("still accepts --update-context when parsed for the CLI", async () => {
    class CliProjectCreate extends ProjectCreate {
      async parseUpdateContext() {
        const { flags } = await this.parse(ProjectCreate);
        return flags["update-context"];
      }
    }

    const config = await Config.load({
      root: process.cwd(),
      userPlugins: false,
      devPlugins: false,
    });
    const command = new CliProjectCreate(
      [
        "--server-id",
        "s-abc123",
        "--description",
        "placeholder project",
        "--update-context",
      ],
      config,
    );
    await expect(command.parseUpdateContext()).resolves.toBe(true);
  });

  it.each([
    {
      kind: "missing",
      adminPass: [],
      errorType: Error,
      errorMessage: "Missing required flag admin-pass",
    },
    {
      kind: "empty",
      adminPass: ["--admin-pass", ""],
      errorType: HeadlessInteractionError,
      errorMessage: "Flag --admin-pass is required headless",
    },
  ])(
    "rejects an admin password that is $kind before installing WordPress",
    async ({ adminPass, errorType, errorMessage }) => {
      nock("https://api.mittwald.de")
        .get(`/v2/projects/${projectId}`)
        .reply(200, { id: projectId })
        .get("/v2/users/self")
        .reply(200, { email: "admin@example.invalid" })
        .get(`/v2/apps/${wordpressInstaller.appId}/versions`)
        .reply(200, [{ id: "placeholder-version", internalVersion: "1.0.0" }]);
      const installScope = nock("https://api.mittwald.de")
        .post(`/v2/projects/${projectId}/app-installations`)
        .reply(400, { message: "unexpected install" });

      const error = await invokeCommand(
        "app:install:wordpress",
        [
          "--project-id",
          projectId,
          "--admin-user",
          "placeholder-admin",
          "--host",
          "https://example.invalid",
          "--site-title",
          "placeholder title",
          ...adminPass,
        ],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(installScope.isDone()).toBe(false);
      expect(error).toBeInstanceOf(errorType);
      expect((error as Error).message).toContain(errorMessage);
    },
  );

  it("publishes required flags and hides ignored and rejected flags", async () => {
    const commands = await listHeadlessCommands();
    const wordpress = commands.find(
      (command) => command.id === "app:install:wordpress",
    );
    const projectCreate = commands.find(
      (command) => command.id === "project:create",
    );
    const conversation = commands.find(
      (command) => command.id === "conversation:create",
    );

    expect(wordpress?.flags["admin-pass"]?.required).toBe(true);
    expect(wordpress?.flags["admin-user"]?.required).toBe(true);
    expect(projectCreate?.flags).not.toHaveProperty("token");
    expect(projectCreate?.flags).not.toHaveProperty("update-context");
    expect(conversation?.flags.message.required).toBe(true);
    expect(conversation?.flags.message.description).toMatch(/message to send/);
    expect(conversation?.flags.message.description).not.toMatch(
      /--message-from|editor/,
    );
    expect(conversation?.flags).not.toHaveProperty("message-from");
  });

  it("publishes the oclif relationships of available flags", async () => {
    const commands = new Map(
      (await listHeadlessCommands()).map((command) => [command.id, command]),
    );
    const address = commands.get("mail:address:create")?.flags;
    const deliveryBox = commands.get("mail:deliverybox:create")?.flags;
    const addressUpdate = commands.get("mail:address:update")?.flags;
    const conversation = commands.get("conversation:create")?.flags;

    expect(address?.password.exactlyOne).toBeUndefined();
    expect(address?.password.exclusive).toEqual(["random-password"]);
    expect(address?.["forward-to"].relationships).toEqual([
      {
        type: "none",
        flags: [
          "catch-all",
          "enable-spam-protection",
          "quota",
          "password",
          "random-password",
        ],
      },
    ]);
    expect(addressUpdate?.["forward-to"].relationships).toEqual([
      {
        type: "none",
        flags: ["catch-all", "quota", "password", "random-password"],
      },
    ]);
    expect(deliveryBox?.password.exactlyOne).toBeUndefined();
    expect(deliveryBox?.password.exclusive).toEqual(["random-password"]);
    expect(conversation?.message.exclusive).toBeUndefined();
    expect(commands.get("cronjob:create")?.flags.url.exactlyOne).toEqual([
      "url",
      "command",
    ]);
    expect(commands.get("stack:create")?.flags.input.dependsOn).toEqual([
      "from-template",
    ]);
  });

  it("only lists flags whose unconditional dependencies are also listed", async () => {
    const config = await loadCliConfig();
    const missing: string[] = [];
    for (const { id, flags } of await listHeadlessCommands()) {
      const definitions = config.findCommand(id)?.flags;
      for (const name of Object.keys(flags)) {
        const definition = definitions?.[name];
        const dependencies = [
          ...(definition?.dependsOn ?? []),
          ...(definition?.relationships ?? []).flatMap(({ type, flags }) =>
            type === "all"
              ? flags.filter((flag) => typeof flag === "string")
              : [],
          ),
        ];
        for (const dependency of dependencies) {
          if (!Object.hasOwn(flags, dependency)) {
            missing.push(`${id}: --${name} requires unlisted --${dependency}`);
          }
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
