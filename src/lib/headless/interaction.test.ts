// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/cronjob/delete.js";
import "../../commands/mail/address/create.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import nock from "nock";
import {
  HeadlessConfirmationDeclinedError,
  HeadlessInteractionError,
  type HeadlessInteraction,
  type HeadlessInteractionOptions,
} from "../../api/headless.js";
import { HeadlessProcessRenderer } from "../../rendering/process/process_headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const cronjobId = "a1b2c3d4-1111-4abc-9def-0123456789ab";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

function handler(
  overrides: Partial<HeadlessInteraction> = {},
): HeadlessInteraction {
  return {
    confirm: async () => true,
    input: async () => "placeholder-value",
    select: async <T>(
      _question: string,
      options: { value: T; label: string }[],
    ): Promise<T> => options[0].value,
    ...overrides,
  };
}

describe("headless interaction handler", () => {
  beforeAll(async () => {
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("sends the delete when the handler confirms", async () => {
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(204);
    const confirm = jest.fn<HeadlessInteraction["confirm"]>(async () => true);

    const result = await invokeCommand("cronjob:delete", [cronjobId], {
      ...headlessOptions,
      interaction: handler({ confirm }),
    });

    expect(result).toBeUndefined();
    expect(scope.isDone()).toBe(true);
    expect(confirm).toHaveBeenCalledWith("confirm deletion of cron job", {
      replacedBy: "--force",
    });
  });

  it("rejects a declined confirmation and sends no delete", async () => {
    const scope = nock("https://api.mittwald.de")
      .delete(`/v2/cronjobs/${cronjobId}`)
      .reply(204);

    const error = await invokeCommand("cronjob:delete", [cronjobId], {
      ...headlessOptions,
      interaction: handler({ confirm: async () => false }),
    }).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessConfirmationDeclinedError);
    expect(error).not.toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).name).toBe("HeadlessConfirmationDeclinedError");
    expect((error as Error).message).toBe(
      "Confirmation declined: confirm deletion of cron job",
    );
    expect(scope.isDone()).toBe(false);
  });

  it.each([
    { kind: "missing", password: [] },
    { kind: "empty", password: ["--password", ""] },
  ])(
    "rejects a mailbox password that is $kind instead of prompting",
    async ({ password }) => {
      const projectScope = nock("https://api.mittwald.de")
        .get(`/v2/projects/${projectId}`)
        .reply(200, { id: projectId });
      const input = jest.fn<HeadlessInteraction["input"]>(
        async () => "placeholder-password",
      );

      await expect(
        invokeCommand(
          "mail:address:create",
          [
            "--project-id",
            projectId,
            "--address",
            "placeholder@example.invalid",
            ...password,
          ],
          { ...headlessOptions, interaction: handler({ input }) },
        ),
      ).rejects.toThrow("Exactly one of the following must be provided");
      expect(input).not.toHaveBeenCalled();
      expect(projectScope.isDone()).toBe(false);
    },
  );

  it("creates a forwarding address without asking for a password", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const forwardTo = "target@example.invalid";
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mail-addresses`, {
        address: "placeholder@example.invalid",
        forwardAddresses: [forwardTo],
      })
      .reply(201, { id: "placeholder-address" });

    await expect(
      invokeCommand(
        "mail:address:create",
        [
          "--project-id",
          projectId,
          "--address",
          "placeholder@example.invalid",
          "--forward-to",
          forwardTo,
        ],
        headlessOptions,
      ),
    ).resolves.toEqual({
      addressId: "placeholder-address",
      generatedPassword: null,
    });
    expect(writeScope.isDone()).toBe(true);
  });
});

describe("HeadlessProcessRenderer interaction delegation", () => {
  it("keeps throwing HeadlessInteractionError without a handler", async () => {
    const renderer = new HeadlessProcessRenderer();

    await expect(
      renderer.addConfirmation("Continue?", "--force"),
    ).rejects.toBeInstanceOf(HeadlessInteractionError);
    await expect(
      renderer.addInput("Password?", true, "--password"),
    ).rejects.toBeInstanceOf(HeadlessInteractionError);
    await expect(
      renderer.addSelect("Version?", [{ value: "8.0", label: "8.0" }]),
    ).rejects.toBeInstanceOf(HeadlessInteractionError);
  });

  it("forwards select options and omits mask for confirm and select", async () => {
    const confirm = jest.fn<HeadlessInteraction["confirm"]>(async () => true);
    const selectCalls: {
      question: string;
      options: { value: unknown; label: string }[];
      opts: HeadlessInteractionOptions;
    }[] = [];
    const select: HeadlessInteraction["select"] = async <T>(
      question: string,
      options: { value: T; label: string }[],
      opts: HeadlessInteractionOptions,
    ): Promise<T> => {
      selectCalls.push({ question, options, opts });
      return options[1].value;
    };
    const renderer = new HeadlessProcessRenderer(handler({ confirm, select }));

    await expect(
      renderer.addConfirmation("Continue?", "--force"),
    ).resolves.toBe(true);
    await expect(
      renderer.addSelect(
        "Version?",
        [
          { value: "8.0", label: "8.0" },
          { value: "8.1", label: "8.1" },
        ],
        "--version",
      ),
    ).resolves.toBe("8.1");

    expect(confirm).toHaveBeenCalledWith("Continue?", {
      replacedBy: "--force",
    });
    expect(selectCalls).toEqual([
      {
        question: "Version?",
        options: [
          { value: "8.0", label: "8.0" },
          { value: "8.1", label: "8.1" },
        ],
        opts: { replacedBy: "--version" },
      },
    ]);
  });
});
