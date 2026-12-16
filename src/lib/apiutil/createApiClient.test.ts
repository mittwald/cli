import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import nock from "nock";
import { createApiClient } from "./createApiClient.js";

describe("createApiClient", () => {
  const originalBaseUrl = process.env.MITTWALD_API_BASE_URL;
  const originalToken = process.env.MITTWALD_API_TOKEN;

  beforeEach(() => {
    process.env.MITTWALD_API_BASE_URL = "https://example.invalid";
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
    if (originalBaseUrl === undefined) {
      delete process.env.MITTWALD_API_BASE_URL;
    } else {
      process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
    }
    if (originalToken === undefined) {
      delete process.env.MITTWALD_API_TOKEN;
    } else {
      process.env.MITTWALD_API_TOKEN = originalToken;
    }
  });

  it("sends the given token and user agent to the default API host", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("x-access-token", "placeholder-a")
      .matchHeader("user-agent", "headless-test/1.0")
      .reply(200, []);

    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test/1.0",
    });
    const response = await client.project.listProjects();

    expect(response.status).toBe(200);
    expect(scope.isDone()).toBe(true);
  });

  it("retries a failed GET request", async () => {
    const failedScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(503);
    const retryScope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test/1.0",
    });

    const response = await client.project.listProjects();

    expect(response.status).toBe(200);
    expect(failedScope.isDone()).toBe(true);
    expect(retryScope.isDone()).toBe(true);
  });
});
