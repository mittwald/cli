import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import type { Config } from "@oclif/core";
import type { AxiosError } from "@mittwald/api-client-commons";
import nock from "nock";
import { createApiClient } from "../apiutil/createApiClient.js";
import { createHeadlessOnBeforeRequest } from "./request.js";
import { loadCliConfig } from "./headless.js";

const stackId = "8a3f5b9d-4d3f-4f77-ab9e-3b2a6c7d8e9f";
const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";

describe("headless request hook", () => {
  let config: Config;

  beforeAll(async () => {
    config = await loadCliConfig();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("retries a logs GET answered 403 after a POST on the same client", async () => {
    const postScope = nock("https://api.mittwald.de")
      .post("/v2/projects")
      .reply(201, { id: "placeholder-project" });
    const logsPath = `/v2/stacks/${stackId}/services/${serviceId}/logs`;
    const deniedScope = nock("https://api.mittwald.de")
      .get(logsPath)
      .reply(403, { message: "placeholder access denied" });
    const retryScope = nock("https://api.mittwald.de")
      .get(logsPath)
      .reply(200, "recovered logs");
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    const postResponse = await client.axios.post("/v2/projects", {
      description: "placeholder project",
    });
    const response = await client.container.getServiceLogs(
      { stackId, serviceId },
      { onBeforeRequest: createHeadlessOnBeforeRequest(client, config) },
    );

    expect(postResponse.status).toBe(201);
    expect(response.status).toBe(200);
    expect(postScope.isDone()).toBe(true);
    expect(deniedScope.isDone()).toBe(true);
    expect(retryScope.isDone()).toBe(true);
  });

  it("returns a 403 for a logs GET without a prior POST after one request", async () => {
    const logsPath = `/v2/stacks/${stackId}/services/${serviceId}/logs`;
    let requests = 0;
    nock("https://api.mittwald.de")
      .get(logsPath)
      .times(2)
      .reply(() => {
        requests += 1;
        return [403, { message: "placeholder access denied" }];
      });
    const client = createApiClient({
      token: "placeholder-a",
      userAgent: "headless-test",
    });

    const error = await client.container
      .getServiceLogs(
        { stackId, serviceId },
        { onBeforeRequest: createHeadlessOnBeforeRequest(client, config) },
      )
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect((error as AxiosError).response?.status).toBe(403);
    expect(requests).toBe(1);
  });
});
