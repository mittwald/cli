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
import { AxiosError } from "@mittwald/api-client-commons";
import axios from "axios";
import { inspect } from "node:util";
import nock from "nock";
import { invokeCommand, listHeadlessCommands } from "./headless.js";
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

describe("headless error scrubbing", () => {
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

  it("scrubs the token from an API error response", async () => {
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/redis-databases/${redisDatabaseId}`)
      .matchHeader("x-access-token", token)
      .reply(403, { message: "placeholder forbidden" });

    const error = await invokeCommand(
      "database:redis:get",
      [redisDatabaseId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(AxiosError);
    const axiosError = error as AxiosError;
    expect(axiosError.status).toBe(403);
    expect(axiosError.code).toBe("ERR_BAD_REQUEST");
    expect(axiosError.message).toBe("Request failed with status code 403");
    expect(axiosError.response?.status).toBe(403);
    expect(axiosError.response?.data).toEqual({
      message: "placeholder forbidden",
    });
    expect(axiosError.request).toBeUndefined();
    expect(axiosError.response?.request).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
    expect(scope.isDone()).toBe(true);
  });

  it("scrubs the token from a network error", async () => {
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

    expect(error).toBeInstanceOf(AxiosError);
    const axiosError = error as AxiosError;
    expect(axiosError.code).toBe("ECONNABORTED");
    expect(axiosError.status).toBeUndefined();
    expect(axiosError.message).toBe("placeholder network failure");
    expect(axiosError.request).toBeUndefined();
    expect(axiosError.response).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
    expect(scope.isDone()).toBe(true);
  });

  it("scrubs an AxiosError carried as the cause", async () => {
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
    );
    const expectedError = Object.assign(new Error("placeholder wrapper"), {
      cause,
    });

    const error = await rejectWith(expectedError);

    expect(error).toBe(expectedError);
    expect(expectedError.cause).toBeInstanceOf(AxiosError);
    expect(cause.request).toBeUndefined();
    expect(cause.config?.headers).toEqual({ "x-keep": "keep" });
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
  });

  it("removes auth headers case-insensitively", async () => {
    const headers = {
      "X-Access-Token": "placeholder-other-token",
      AUTHORIZATION: "Bearer placeholder-other-token",
      "x-keep": "keep",
    };
    const expectedError = new AxiosError(
      "placeholder auth header error",
      "ECONNABORTED",
      { headers } as never,
    );

    const error = await rejectWith(expectedError);

    expect(error).toBe(expectedError);
    expect(headers).toEqual({ "x-keep": "keep" });
    expect(expectedError.config?.headers).toEqual({ "x-keep": "keep" });
    expect(JSON.stringify(error)).not.toContain("placeholder-other-token");
    expect(inspect(error, { depth: null })).not.toContain(
      "placeholder-other-token",
    );
  });

  it("scrubs distinct error and response config headers", async () => {
    const errorHeaders = {
      "x-access-token": token,
      "x-error-keep": "error-keep",
    };
    const responseHeaders = {
      "x-response-token": `prefix-${token}-suffix`,
      "x-response-keep": "response-keep",
    };
    const errorConfig = { headers: errorHeaders };
    const responseConfig = { headers: responseHeaders };
    const response = {
      status: 403,
      statusText: "Forbidden",
      headers: {},
      config: responseConfig,
      data: { message: "placeholder forbidden" },
      request: { rawHeaders: ["x-access-token", token] },
    };
    const expectedError = new AxiosError(
      "placeholder response error",
      "ERR_BAD_REQUEST",
      errorConfig as never,
      { rawHeaders: ["x-access-token", token] } as never,
      response as never,
    );
    expect(expectedError.config).not.toBe(expectedError.response?.config);

    const error = await rejectWith(expectedError);

    expect(error).toBe(expectedError);
    expect((error as AxiosError).status).toBe(403);
    expect(errorHeaders).toEqual({ "x-error-keep": "error-keep" });
    expect(responseHeaders).toEqual({ "x-response-keep": "response-keep" });
    expect(expectedError.request).toBeUndefined();
    expect(response.request).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
  });

  it("scrubs array-valued headers containing the token", async () => {
    const headers = {
      "x-values": ["safe", `prefix-${token}-suffix`],
      "x-keep": "keep",
    };
    const expectedError = new AxiosError(
      "placeholder array header error",
      "ECONNABORTED",
      { headers } as never,
    );

    const error = await rejectWith(expectedError);

    expect(error).toBe(expectedError);
    expect(headers).toEqual({ "x-keep": "keep" });
    expect(JSON.stringify(error)).not.toContain(token);
    expect(inspect(error, { depth: null })).not.toContain(token);
  });

  it("scrubs the token from a container logs error", async () => {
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

      expect(error).toBeInstanceOf(AxiosError);
      const axiosError = error as AxiosError;
      expect(axiosError.status).toBe(403);
      expect(axiosError.response?.status).toBe(403);
      expect(axiosError.response?.headers?.["retry-after"]).toBe("17");
      expect(axiosError.response?.data).toBe(
        '{"message":"placeholder forbidden"}',
      );
      expect(axiosError.request).toBeUndefined();
      expect(axiosError.response?.request).toBeUndefined();
      expect(JSON.stringify(error)).not.toContain(token);
      expect(inspect(error, { depth: null })).not.toContain(token);
    } finally {
      axios.defaults.adapter = originalAdapter;
      setLogsConnectTarget(undefined);
      await server.close();
      nock.activate();
    }
  });
});
