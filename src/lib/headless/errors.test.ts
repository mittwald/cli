// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/project/list.js";
import "../../commands/database/redis/get.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import {
  ApiClientError,
  AxiosError,
  CanceledError,
} from "@mittwald/api-client-commons";
import axios from "axios";
import { inspect } from "node:util";
import nock from "nock";
import { HeadlessApiError } from "../../api/headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";
import { toHeadlessError } from "./errors.js";
import {
  mockApiAdapter,
  projectId,
  serviceId,
  setLogsConnectTarget,
  startLogsServer,
} from "./logs_test_helpers.js";

const redisDatabaseId = "4b1f8e2a-1111-4bcd-9abc-1234567890ab";
const token = "placeholder-secret-token-7f3a9c";
const headlessOptions = {
  token,
  userAgent: "headless-test",
};

async function rejectWith(error: unknown): Promise<unknown> {
  return await invokeCommand("project:list", [], {
    ...headlessOptions,
    onRequest: () => {
      throw error;
    },
  }).catch((err: unknown) => err);
}

describe("headless error conversion", () => {
  const originalAdapter = axios.defaults.adapter;

  beforeAll(async () => {
    // Dynamic import so the http2 mock is registered before the command module loads.
    await import("../../commands/container/logs.js");
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    setLogsConnectTarget(undefined);
    axios.defaults.adapter = originalAdapter;
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("converts an API error response into HeadlessApiError without the token", async () => {
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/redis-databases/${redisDatabaseId}`)
      .matchHeader("x-access-token", token)
      .reply(403, { message: "placeholder forbidden" });

    const error = await invokeCommand(
      "database:redis:get",
      [redisDatabaseId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessApiError);
    const apiError = error as HeadlessApiError;
    expect(apiError.status).toBe(403);
    expect(apiError.code).toBe("ERR_BAD_REQUEST");
    expect(apiError.message).toBe("Request failed with status code 403");
    expect(apiError.body).toEqual({ message: "placeholder forbidden" });
    expect(apiError).not.toHaveProperty("config");
    expect(apiError).not.toHaveProperty("request");
    expect(apiError).not.toHaveProperty("response");
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
    expect(scope.isDone()).toBe(true);
  });

  it("converts a network error into HeadlessApiError", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .matchHeader("x-access-token", token)
      .replyWithError(
        Object.assign(new Error("placeholder network failure"), {
          code: "ECONNABORTED",
        }),
      );

    const error = await invokeCommand(
      "project:list",
      [],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessApiError);
    const apiError = error as HeadlessApiError;
    expect(apiError.code).toBe("ECONNABORTED");
    expect(apiError.status).toBeUndefined();
    expect(apiError.message).toBe("placeholder network failure");
    expect(apiError.body).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
    expect(scope.isDone()).toBe(true);
  });

  it("replaces an API error carried as the cause", async () => {
    const cause = new AxiosError(
      "placeholder cause",
      "ERR_BAD_RESPONSE",
      {
        headers: {
          "x-access-token": token,
          "x-custom": `prefix-${token}-suffix`,
          "x-keep": "keep",
        },
      } as never,
      { rawHeaders: ["x-access-token", token] } as never,
      {
        status: 502,
        statusText: "Bad Gateway",
        headers: { "x-response-token": token },
        config: { headers: { authorization: `Bearer ${token}` } },
        data: { message: "placeholder upstream" },
      } as never,
    );
    const expectedError = Object.assign(new Error("placeholder wrapper"), {
      cause,
    });

    const error = await rejectWith(expectedError);

    expect(error).toBe(expectedError);
    expect(expectedError.cause).toBeInstanceOf(HeadlessApiError);
    const converted = expectedError.cause as HeadlessApiError;
    expect(converted.status).toBe(502);
    expect(converted.code).toBe("ERR_BAD_RESPONSE");
    expect(converted.message).toBe("placeholder cause");
    expect(converted.body).toEqual({ message: "placeholder upstream" });
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
  });

  it("replaces an API error nested deeper in the cause chain", async () => {
    const cause = new AxiosError(
      "placeholder leaf",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: {},
        data: { message: "placeholder invalid" },
      } as never,
    );
    const middle = Object.assign(new Error("placeholder middle"), { cause });
    const outer = Object.assign(new Error("placeholder outer"), {
      cause: middle,
    });

    const error = await rejectWith(outer);

    expect(error).toBe(outer);
    expect(outer.cause).toBe(middle);
    expect(middle.cause).toBeInstanceOf(HeadlessApiError);
    expect((middle.cause as HeadlessApiError).body).toEqual({
      message: "placeholder invalid",
    });
  });

  it("converts ApiClientError without copying config, request or response metadata", () => {
    const apiError = new ApiClientError(
      "Unexpected response status",
      "ERR_BAD_REQUEST",
      { headers: { "x-access-token": token } } as never,
      { rawHeaders: ["x-access-token", token] } as never,
      {
        status: 403,
        statusText: "Forbidden",
        headers: { "x-response-token": token, "retry-after": "17" },
        config: { headers: { authorization: `Bearer ${token}` } },
        data: { message: "placeholder forbidden" },
        request: { rawHeaders: ["x-access-token", token] },
      } as never,
    );

    const converted = toHeadlessError(apiError);

    expect(converted).toBeInstanceOf(HeadlessApiError);
    const headless = converted as HeadlessApiError;
    expect(headless.status).toBe(403);
    expect(headless.code).toBe("ERR_BAD_REQUEST");
    expect(headless.message).toBe("Unexpected response status");
    expect(headless.body).toEqual({ message: "placeholder forbidden" });
    expect(headless).not.toHaveProperty("config");
    expect(headless).not.toHaveProperty("request");
    expect(headless).not.toHaveProperty("response");
    expect(JSON.stringify(headless)).not.toContain(token);
    expect(JSON.stringify(headless)).not.toContain("retry-after");
    expect(inspect(headless, { depth: null })).not.toContain(token);
  });

  it("converts a canceled request into HeadlessApiError", () => {
    const converted = toHeadlessError(new CanceledError());

    expect(converted).toBeInstanceOf(HeadlessApiError);
    const headless = converted as HeadlessApiError;
    expect(headless.code).toBe("ERR_CANCELED");
    expect(headless.message).toBe("canceled");
  });

  it("keeps non-API errors and their non-API causes unchanged", () => {
    const cause = new Error("placeholder inner");
    const wrapper = Object.assign(new Error("placeholder outer"), { cause });

    const converted = toHeadlessError(wrapper);

    expect(converted).toBe(wrapper);
    expect(wrapper.cause).toBe(cause);
  });

  it("converts the token-free container logs error", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 403, "retry-after": "17" });
      stream.end('{"message":"placeholder forbidden"}');
    });
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;
    setLogsConnectTarget(server.baseURL);
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessApiError);
      const apiError = error as HeadlessApiError;
      expect(apiError.status).toBe(403);
      expect(apiError.code).toBe("ERR_BAD_REQUEST");
      expect(apiError.body).toBe('{"message":"placeholder forbidden"}');
      expect(apiError).not.toHaveProperty("response");
      expect(JSON.stringify(error)).not.toContain(token);
      expect(inspect(error, { depth: null })).not.toContain(token);
    } finally {
      axios.defaults.adapter = originalAdapter;
      setLogsConnectTarget(undefined);
      await server.close();
      nock.activate();
    }
  });

  it("rejects a JSON response over maxContentLength after one request", async () => {
    const limit = 16 * 1024 * 1024;
    let requests = 0;
    nock("https://api.mittwald.de")
      .get("/v2/projects")
      .times(2)
      .reply(() => {
        requests += 1;
        return [200, Buffer.alloc(limit + 1, "a")];
      });

    const error = await invokeCommand(
      "project:list",
      [],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HeadlessApiError);
    expect((error as HeadlessApiError).code).toBe("ERR_BAD_RESPONSE");
    expect((error as Error).message).toBe(
      `maxContentLength size of ${limit} exceeded`,
    );
    expect(requests).toBe(1);
  }, 30000);
});
