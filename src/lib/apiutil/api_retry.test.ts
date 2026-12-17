import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import axios from "axios";
import nock from "nock";
import { configureAxiosRetry } from "./api_retry.js";

describe("configureAxiosRetry", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("retries a conditional 412 response without the if-event-reached header", async () => {
    const client = axios.create({ baseURL: "https://api.mittwald.de/" });
    configureAxiosRetry(client);
    const preconditionScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("if-event-reached", "placeholder-event")
      .reply(412);
    const retryScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("if-event-reached", (value) => value === null)
      .reply(200, []);

    const response = await client.get("/v2/projects", {
      headers: { "if-event-reached": "placeholder-event" },
    });

    expect(response.status).toBe(200);
    expect(preconditionScope.isDone()).toBe(true);
    expect(retryScope.isDone()).toBe(true);
  });

  it("retries a GET answered 403 after a POST on the same client", async () => {
    const client = axios.create({ baseURL: "https://api.mittwald.de/" });
    configureAxiosRetry(client);
    const postScope = nock("https://api.mittwald.de")
      .post("/v2/projects")
      .reply(201, { id: "placeholder-project" });
    const deniedScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(403, { message: "placeholder access denied" });
    const retryScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);

    await client.post("/v2/projects", { description: "placeholder project" });
    const response = await client.get("/v2/projects");

    expect(response.status).toBe(200);
    expect(postScope.isDone()).toBe(true);
    expect(deniedScope.isDone()).toBe(true);
    expect(retryScope.isDone()).toBe(true);
  });

  it("retries a POST after a retryable network error", async () => {
    const client = axios.create({ baseURL: "https://api.mittwald.de/" });
    configureAxiosRetry(client);
    const failedScope = nock("https://api.mittwald.de")
      .post("/v2/projects", { description: "placeholder project" })
      .replyWithError(
        Object.assign(new Error("placeholder network error"), {
          code: "ECONNRESET",
        }),
      );
    const retryScope = nock("https://api.mittwald.de")
      .post("/v2/projects", { description: "placeholder project" })
      .reply(201, { id: "placeholder-project" });

    const response = await client.post("/v2/projects", {
      description: "placeholder project",
    });

    expect(response.status).toBe(201);
    expect(failedScope.isDone()).toBe(true);
    expect(retryScope.isDone()).toBe(true);
  });
});
