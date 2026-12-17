// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import axios from "axios";
import type {
  AxiosAdapter,
  AxiosError,
  AxiosResponse,
} from "@mittwald/api-client-commons";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import nock from "nock";
import {
  invokeCommand,
  listHeadlessCommands,
} from "../../lib/headless/headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const stackId = "8a3f5b9d-4d3f-4f77-ab9e-3b2a6c7d8e9f";
const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";

async function startLogsServer(
  handler: (
    stream: http2.ServerHttp2Stream,
    headers: http2.IncomingHttpHeaders,
  ) => void,
): Promise<{
  baseURL: string;
  close: () => Promise<void>;
}> {
  const server = http2.createServer();
  server.on("stream", (stream, headers) => {
    stream.on("error", () => undefined);
    handler(stream as http2.ServerHttp2Stream, headers);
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

let logsConnectTarget: string | undefined;

jest.unstable_mockModule("node:http2", () => ({
  ...http2,
  connect: (origin: string | URL, ...args: unknown[]) =>
    (http2.connect as (...connectArgs: unknown[]) => unknown)(
      logsConnectTarget ?? origin,
      ...args,
    ),
}));

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("container:logs (headless)", () => {
  const originalAdapter = axios.defaults.adapter;

  beforeAll(async () => {
    // Dynamic import so the http2 mock is registered before the command module loads.
    await import("./logs.js");
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;
    await listHeadlessCommands();
  }, 30000);

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
  });

  beforeEach(() => {
    axios.defaults.adapter = mockApiAdapter;
  });

  it("sends the caller's client token and returns the logs", async () => {
    let requestHeaders: http2.IncomingHttpHeaders | undefined;
    let requestedPath: string | undefined;
    const server = await startLogsServer((stream, headers) => {
      requestHeaders = headers;
      requestedPath = headers[":path"] as string | undefined;
      stream.respond({ ":status": 200 });
      stream.end('{"level":"info","message":"started"}');
    });
    const originalToken = process.env.MITTWALD_API_TOKEN;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    logsConnectTarget = server.baseURL;
    try {
      const result = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId, "--tail", "5"],
        headlessOptions,
      );

      expect(result).toBe('{"level":"info","message":"started"}');
      expect(requestHeaders?.["x-access-token"]).toBe("placeholder-a");
      expect(requestHeaders?.[":method"]).toBe("GET");
      expect(requestedPath).toBe(
        `/v2/stacks/${stackId}/services/${serviceId}/logs?tail=5`,
      );
    } finally {
      logsConnectTarget = undefined;
      if (originalToken === undefined) {
        delete process.env.MITTWALD_API_TOKEN;
      } else {
        process.env.MITTWALD_API_TOKEN = originalToken;
      }
      await server.close();
    }
  });

  it("rejects and closes the session when aborted while the response is stalled", async () => {
    let requestStarted!: () => void;
    const requestStartedPromise = new Promise<void>((resolve) => {
      requestStarted = resolve;
    });
    let sessionClosed!: () => void;
    const sessionClosedPromise = new Promise<void>((resolve) => {
      sessionClosed = resolve;
    });
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 200 });
      stream.write("partial logs");
      stream.session?.once("close", sessionClosed);
      requestStarted();
    });
    logsConnectTarget = server.baseURL;
    const controller = new AbortController();
    try {
      const result = invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        { ...headlessOptions, signal: controller.signal },
      );
      const assertion = expect(result).rejects.toThrow(/cancel/i);
      await requestStartedPromise;
      controller.abort();
      await assertion;
      await sessionClosedPromise;
    } finally {
      logsConnectTarget = undefined;
      await server.close();
    }
  });

  it("rejects a headless response over maxContentLength after one request", async () => {
    const limit = 16 * 1024 * 1024;
    let requests = 0;
    const server = await startLogsServer((stream) => {
      requests += 1;
      stream.respond({ ":status": 200 });
      stream.end(Buffer.alloc(limit + 1, "a"));
    });
    logsConnectTarget = server.baseURL;
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(Error);
      expect((error as AxiosError).code).toBe("ERR_BAD_RESPONSE");
      expect((error as Error).message).toBe(
        `maxContentLength size of ${limit} exceeded`,
      );
      expect(requests).toBe(1);
    } finally {
      logsConnectTarget = undefined;
      await server.close();
    }
  }, 30000);

  it("preserves response headers on a failed response", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 404, "retry-after": "17" });
      stream.end('{"message":"not found"}');
    });
    logsConnectTarget = server.baseURL;
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      const response = (error as AxiosError).response;
      expect(response?.status).toBe(404);
      expect(response?.headers?.["retry-after"]).toBe("17");
    } finally {
      logsConnectTarget = undefined;
      await server.close();
    }
  });
});
