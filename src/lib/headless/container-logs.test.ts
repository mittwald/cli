import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import axios from "axios";
import * as http2 from "node:http2";
import nock from "nock";
import { invokeCommand, listHeadlessCommands } from "./headless.js";
import { HeadlessApiError } from "./errors.js";
import {
  mockApiAdapter,
  projectId,
  serviceId,
  setLogsConnectTarget,
  stackId,
  startLogsServer,
} from "./logs_test_helpers.js";

const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless container:logs", () => {
  const originalAdapter = axios.defaults.adapter;

  beforeAll(async () => {
    // Dynamic import so the http2 mock is registered before the command module loads.
    await import("../../commands/container/logs.js");
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;
    await listHeadlessCommands();
  }, 30000);

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
    setLogsConnectTarget(undefined);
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
    setLogsConnectTarget(server.baseURL);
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
      if (originalToken === undefined) {
        delete process.env.MITTWALD_API_TOKEN;
      } else {
        process.env.MITTWALD_API_TOKEN = originalToken;
      }
      await server.close();
    }
  });

  it("rejects when the logs endpoint cannot be reached", async () => {
    const server = await startLogsServer(() => undefined);
    const closedBaseURL = server.baseURL;
    await server.close();
    setLogsConnectTarget(closedBaseURL);
    try {
      await expect(
        invokeCommand(
          "container:logs",
          [serviceId, "--project-id", projectId],
          headlessOptions,
        ),
      ).rejects.toThrow(/ECONNREFUSED/);
    } finally {
      setLogsConnectTarget(undefined);
    }
  });

  it("rejects when the logs endpoint responds with 404", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 404 });
      stream.end('{"message":"not found"}');
    });
    setLogsConnectTarget(server.baseURL);
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessApiError);
      const apiError = error as HeadlessApiError;
      expect(apiError.status).toBe(404);
      expect(apiError.code).toBe("ERR_BAD_REQUEST");
      expect(apiError.body).toBe('{"message":"not found"}');
    } finally {
      setLogsConnectTarget(undefined);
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
    setLogsConnectTarget(server.baseURL);
    const controller = new AbortController();
    try {
      const result = invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        { ...headlessOptions, signal: controller.signal },
      ).catch((err: unknown) => err);
      await requestStartedPromise;
      controller.abort();
      const error = await result;
      expect(error).toBeInstanceOf(HeadlessApiError);
      expect((error as HeadlessApiError).code).toBe("ERR_CANCELED");
      expect((error as Error).message).toMatch(/cancel/i);
      await sessionClosedPromise;
    } finally {
      setLogsConnectTarget(undefined);
      await server.close();
    }
  });

  it("keeps the received data when the server resets the stream", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 200 });
      stream.write("partial logs", () => stream.destroy(new Error("reset")));
    });
    setLogsConnectTarget(server.baseURL);
    try {
      const result = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      );

      expect(result).toBe("partial logs");
    } finally {
      setLogsConnectTarget(undefined);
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
    setLogsConnectTarget(server.baseURL);
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(HeadlessApiError);
      expect((error as HeadlessApiError).code).toBe("ERR_BAD_RESPONSE");
      expect((error as Error).message).toBe(
        `maxContentLength size of ${limit} exceeded`,
      );
      expect(requests).toBe(1);
    } finally {
      setLogsConnectTarget(undefined);
      await server.close();
    }
  }, 30000);

  it("rejects when the stream resets before any data", async () => {
    const server = await startLogsServer((stream) => {
      stream.close(http2.constants.NGHTTP2_INTERNAL_ERROR);
    });
    setLogsConnectTarget(server.baseURL);
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        headlessOptions,
      ).catch((err: unknown) => err);

      expect(error).not.toBeInstanceOf(HeadlessApiError);
      expect(error).toHaveProperty("code", "ERR_HTTP2_STREAM_ERROR");
    } finally {
      setLogsConnectTarget(undefined);
      await server.close();
    }
  });

  it("does not open a stream when onRequest vetoes the logs request", async () => {
    let streams = 0;
    const server = await startLogsServer((stream) => {
      streams += 1;
      stream.respond({ ":status": 200 });
      stream.end("{}");
    });
    setLogsConnectTarget(server.baseURL);
    const expectedError = new Error("placeholder-onrequest-error");
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId],
        {
          ...headlessOptions,
          onRequest: (operation) => {
            if (operation.operationId === "container-get-service-logs") {
              throw expectedError;
            }
          },
        },
      ).catch((err: unknown) => err);

      expect(error).toBe(expectedError);
      expect(streams).toBe(0);
    } finally {
      setLogsConnectTarget(undefined);
      await server.close();
    }
  });
});
