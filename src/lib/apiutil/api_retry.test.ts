import { describe, expect, it } from "@jest/globals";
import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { configureAxiosRetry } from "./api_retry.js";

type Outcome = number | string;

/**
 * Builds an axios instance with retries configured, whose requests are answered
 * by the given outcomes in order: a number is an HTTP status code, a string a
 * network error code.
 */
function setup(...outcomes: Outcome[]) {
  const requests: { headers: Record<string, unknown> }[] = [];
  const instance = axios.create({
    adapter: async (config: InternalAxiosRequestConfig) => {
      requests.push({ headers: { ...config.headers } });
      const outcome = outcomes.shift() ?? 200;

      if (typeof outcome === "string") {
        throw new AxiosError("network error", outcome, config);
      }

      const response: AxiosResponse = {
        data: {},
        status: outcome,
        statusText: "",
        headers: {},
        config,
      };

      if (!config.validateStatus?.(outcome)) {
        throw new AxiosError(
          `status ${outcome}`,
          AxiosError.ERR_BAD_RESPONSE,
          config,
          undefined,
          response,
        );
      }

      return response;
    },
  });

  configureAxiosRetry(instance);

  return { instance, requests };
}

const noDelay = { raxConfig: { retryDelay: 0 } };

describe("configureAxiosRetry", () => {
  it("retries GET requests on 5xx responses", async () => {
    const { instance, requests } = setup(503, 200);

    const response = await instance.get("/", noDelay);

    expect(response.status).toBe(200);
    expect(requests).toHaveLength(2);
  });

  it("gives up after 10 retries", async () => {
    const { instance, requests } = setup(...Array<number>(20).fill(503));

    await expect(instance.get("/", noDelay)).rejects.toThrow("status 503");
    expect(requests).toHaveLength(11);
  });

  it("does not retry POST requests on 5xx responses", async () => {
    const { instance, requests } = setup(500, 200);

    await expect(instance.post("/", {}, noDelay)).rejects.toThrow("status 500");
    expect(requests).toHaveLength(1);
  });

  it("retries POST requests on network errors", async () => {
    const { instance, requests } = setup("ECONNRESET", 201);

    const response = await instance.post("/", {}, noDelay);

    expect(response.status).toBe(201);
    expect(requests).toHaveLength(2);
  });

  it("does not retry POST requests on errors that retrying cannot fix", async () => {
    const { instance, requests } = setup("ENOTFOUND", 201);

    await expect(instance.post("/", {}, noDelay)).rejects.toThrow(
      "network error",
    );
    expect(requests).toHaveLength(1);
  });

  it("does not retry 4xx responses", async () => {
    const { instance, requests } = setup(404, 200);

    await expect(instance.get("/", noDelay)).rejects.toThrow("status 404");
    expect(requests).toHaveLength(1);
  });

  it("retries failed conditional requests without the condition", async () => {
    const { instance, requests } = setup(412, 200);

    const response = await instance.post(
      "/",
      {},
      { ...noDelay, headers: { "if-event-reached": "some-event" } },
    );

    expect(response.status).toBe(200);
    expect(requests).toHaveLength(2);
    expect(requests[0].headers["if-event-reached"]).toBe("some-event");
    expect(requests[1].headers["if-event-reached"]).toBeUndefined();
  });

  it("retries GET requests on 403 only after a POST request", async () => {
    const { instance, requests } = setup(403, 201, 403, 200);

    await expect(instance.get("/", noDelay)).rejects.toThrow("status 403");
    expect(requests).toHaveLength(1);

    await instance.post("/", {}, noDelay);
    const response = await instance.get("/", noDelay);

    expect(response.status).toBe(200);
    expect(requests).toHaveLength(4);
  });
});
