// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/registry/create.js";
import "../../commands/registry/update.js";
import "../../commands/mail/address/create.js";
import "../../commands/mail/deliverybox/create.js";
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
const registryId = "8a3f5b9d-4d3f-4f77-ab9e-3b2a6c7d8e9f";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless replacing flags", () => {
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

  it("rejects registry:create without --password and sends no write", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/registries`)
      .reply(201, {});

    const error = await invokeCommand(
      "registry:create",
      [
        "--project-id",
        projectId,
        "--uri",
        "registry.example.invalid",
        "--description",
        "placeholder registry",
        "--username",
        "placeholder-user",
      ],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--password");
    expect(writeScope.isDone()).toBe(false);
  });

  it("rejects registry:update without --password and sends no write", async () => {
    const writeScope = nock("https://api.mittwald.de")
      .patch(`/v2/registries/${registryId}`)
      .reply(200, {});

    const error = await invokeCommand(
      "registry:update",
      [registryId, "--username", "placeholder-user"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--password");
    expect(writeScope.isDone()).toBe(false);
  });

  it("rejects mail:address:create without --password and sends no write", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/mail-addresses`)
      .reply(201, { id: "placeholder-address" });

    const error = await invokeCommand(
      "mail:address:create",
      ["--project-id", projectId, "--address", "placeholder@example.invalid"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--password");
    expect(writeScope.isDone()).toBe(false);
  });

  it("rejects mail:deliverybox:create without --password and sends no write", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    const writeScope = nock("https://api.mittwald.de")
      .post(`/v2/projects/${projectId}/delivery-boxes`)
      .reply(201, { id: "placeholder-deliverybox" });

    const error = await invokeCommand(
      "mail:deliverybox:create",
      ["--project-id", projectId, "--description", "placeholder delivery box"],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("--password");
    expect(writeScope.isDone()).toBe(false);
  });
});
