import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import axios from "axios";
import type { AxiosAdapter, AxiosResponse } from "@mittwald/api-client-commons";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import nock from "nock";
import { HeadlessApiError } from "../../lib/headless/errors.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const stackId = "8a3f5b9d-4d3f-4f77-ab9e-3b2a6c7d8e9f";
const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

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

let logsConnectTarget: string | undefined;

type HeadlessApi = {
  invokeCommand: (
    commandId: string,
    argv: string[],
    opts: { token: string; userAgent: string },
  ) => Promise<unknown>;
  listHeadlessCommands: () => Promise<unknown>;
};

let headlessApi: HeadlessApi;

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
): Promise<{ baseURL: string; close: () => Promise<void> }> {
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

async function settleWithFakeTimers<T>(promise: Promise<T>): Promise<T> {
  let settled = false;
  promise.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  for (let i = 0; i < 100 && !settled; i++) {
    await new Promise<void>((resolve) => setImmediate(resolve));
    await jest.runOnlyPendingTimersAsync();
  }
  return promise;
}

describe("container:logs 5xx responses", () => {
  const originalAdapter = axios.defaults.adapter;

  beforeAll(async () => {
    // Dynamic import so the http2 mock is registered before the command modules load.
    await import("./logs.js");
    headlessApi = await import("../../lib/headless/headless.js");
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;
    await headlessApi.listHeadlessCommands();
  }, 30000);

  afterAll(() => {
    nock.activate();
  });

  beforeEach(() => {
    axios.defaults.adapter = mockApiAdapter;
  });

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
  });

  it("retries a 500 response and returns the logs", async () => {
    let requests = 0;
    const server = await startLogsServer((stream) => {
      requests += 1;
      if (requests === 1) {
        stream.respond({ ":status": 500 });
        stream.end('{"message":"placeholder server failure"}');
        return;
      }
      stream.respond({ ":status": 200 });
      stream.end("recovered logs");
    });
    logsConnectTarget = server.baseURL;
    jest.useFakeTimers({ doNotFake: ["setImmediate"] });
    try {
      const result = await settleWithFakeTimers(
        headlessApi.invokeCommand(
          "container:logs",
          [serviceId, "--project-id", projectId],
          headlessOptions,
        ),
      );

      expect(result).toBe("recovered logs");
      expect(requests).toBe(2);
    } finally {
      jest.useRealTimers();
      logsConnectTarget = undefined;
      await server.close();
    }
  });

  it("rejects with ERR_BAD_RESPONSE when retries are exhausted", async () => {
    let requests = 0;
    const server = await startLogsServer((stream) => {
      requests += 1;
      stream.respond({ ":status": 500 });
      stream.end('{"message":"placeholder server failure"}');
    });
    logsConnectTarget = server.baseURL;
    jest.useFakeTimers({ doNotFake: ["setImmediate"] });
    try {
      const error = await settleWithFakeTimers(
        headlessApi
          .invokeCommand(
            "container:logs",
            [serviceId, "--project-id", projectId],
            headlessOptions,
          )
          .catch((err: unknown) => err),
      );

      expect(error).toBeInstanceOf(HeadlessApiError);
      expect((error as HeadlessApiError).code).toBe("ERR_BAD_RESPONSE");
      expect((error as HeadlessApiError).status).toBe(500);
      expect(requests).toBe(11);
    } finally {
      jest.useRealTimers();
      logsConnectTarget = undefined;
      await server.close();
    }
  });
});
