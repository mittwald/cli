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
  jest,
} from "@jest/globals";
import { AxiosError } from "@mittwald/api-client-commons";
import type { AxiosAdapter, AxiosResponse } from "@mittwald/api-client-commons";
import axios from "axios";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";
import nock from "nock";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const redisDatabaseId = "4b1f8e2a-1111-4bcd-9abc-1234567890ab";
const stackId = "8a3f5b9d-4d3f-4f77-ab9e-3b2a6c7d8e9f";
const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";
const token = "placeholder-secret-token-7f3a9c";
const headlessOptions = {
  token,
  userAgent: "headless-test",
};

let logsConnectTarget: string | undefined;

jest.unstable_mockModule("node:http2", () => ({
  ...http2,
  connect: (origin: string | URL, ...args: unknown[]) =>
    (http2.connect as (...connectArgs: unknown[]) => unknown)(
      logsConnectTarget ?? origin,
      ...args,
    ),
}));

async function startLogsServer(
  handler: (stream: http2.ServerHttp2Stream) => void,
): Promise<{
  baseURL: string;
  close: () => Promise<void>;
}> {
  const server = http2.createServer();
  server.on("stream", (stream) => {
    stream.on("error", () => undefined);
    handler(stream as http2.ServerHttp2Stream);
  });
  server.on("sessionError", () => undefined);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  return {
    baseURL: `http://127.0.0.1:${address.port}/`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const mockApiAdapter: AxiosAdapter = async (config) => {
  const respond = (data: unknown): AxiosResponse => ({
    data,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  const path = new URL(
    config.url ?? "",
    config.baseURL ?? "http://placeholder.invalid/",
  ).pathname;
  if (config.method?.toLowerCase() === "get") {
    if (path === `/v2/projects/${projectId}`) {
      return respond({ id: projectId });
    }
    if (path === `/v2/projects/${projectId}/services`) {
      return respond([
        {
          id: serviceId,
          shortId: "c-abc123",
          serviceName: "web",
          stackId,
        },
      ]);
    }
  }
  throw new Error(`Unexpected API request: ${config.method} ${config.url}`);
};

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
    logsConnectTarget = undefined;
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

    const error = await invokeCommand("project:list", [], {
      ...headlessOptions,
      onRequest: () => {
        throw expectedError;
      },
    }).catch((err: unknown) => err);

    expect(error).toBe(expectedError);
    expect(expectedError.cause).toBeInstanceOf(AxiosError);
    expect(cause.request).toBeUndefined();
    expect(cause.config?.headers).toEqual({ "x-keep": "keep" });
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
    logsConnectTarget = server.baseURL;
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
      logsConnectTarget = undefined;
      await server.close();
      nock.activate();
    }
  });
});
