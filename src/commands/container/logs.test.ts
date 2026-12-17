// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import { run } from "@oclif/core";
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
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nock from "nock";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const stackId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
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

async function runCli(args: string[]) {
  const originalLog = console.log;
  const originalError = console.error;
  const originalStdoutWrite = process.stdout.write;
  const originalStderrWrite = process.stderr.write;
  const originalExitCode = process.exitCode;
  const stdout: string[] = [];
  const stderr: string[] = [];
  const capture = (bucket: string[]) =>
    ((chunk: unknown, encoding?: unknown, callback?: unknown) => {
      bucket.push(
        typeof chunk === "string"
          ? chunk
          : Buffer.from(chunk as Uint8Array).toString(),
      );
      if (typeof encoding === "function") {
        (encoding as () => void)();
      } else if (typeof callback === "function") {
        (callback as () => void)();
      }
      return true;
    }) as typeof process.stdout.write;
  process.stdout.write = capture(stdout);
  process.stderr.write = capture(stderr);
  console.log = (...values: unknown[]) => {
    process.stdout.write(`${values.map(String).join(" ")}\n`);
  };
  console.error = (...values: unknown[]) => {
    process.stderr.write(`${values.map(String).join(" ")}\n`);
  };
  try {
    await run(args, { root: packageRoot });
    return {
      stdout: stdout.join(""),
      stderr: stderr.join(""),
      error: undefined as Error | undefined,
    };
  } catch (error) {
    return {
      stdout: stdout.join(""),
      stderr: stderr.join(""),
      error: error as Error,
    };
  } finally {
    console.log = originalLog;
    console.error = originalError;
    process.stdout.write = originalStdoutWrite;
    process.stderr.write = originalStderrWrite;
    process.exitCode = originalExitCode;
  }
}

function cliArgs(extraArgs: string[] = []): string[] {
  return [
    "container:logs",
    serviceId,
    "--project-id",
    projectId,
    "--no-pager",
    ...extraArgs,
  ];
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

describe("container:logs", () => {
  const originalAdapter = axios.defaults.adapter;
  let originalToken: string | undefined;
  let originalBaseUrl: string | undefined;

  beforeAll(async () => {
    await import("./logs.js");
    nock.restore();
    await runCli(["--version"]);
  }, 30000);

  afterAll(() => {
    nock.activate();
  });

  beforeEach(() => {
    originalToken = process.env.MITTWALD_API_TOKEN;
    originalBaseUrl = process.env.MITTWALD_API_BASE_URL;
    axios.defaults.adapter = mockApiAdapter;
  });

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
    if (originalToken === undefined) {
      delete process.env.MITTWALD_API_TOKEN;
    } else {
      process.env.MITTWALD_API_TOKEN = originalToken;
    }
    if (originalBaseUrl === undefined) {
      delete process.env.MITTWALD_API_BASE_URL;
    } else {
      process.env.MITTWALD_API_BASE_URL = originalBaseUrl;
    }
  });

  it("sends the token from --token even when MITTWALD_API_TOKEN is set", async () => {
    let requestHeaders: http2.IncomingHttpHeaders | undefined;
    let requestedPath: string | undefined;
    const server = await startLogsServer((stream, headers) => {
      requestHeaders = headers;
      requestedPath = headers[":path"] as string | undefined;
      stream.respond({ ":status": 200 });
      stream.end('{"level":"info","message":"started"}');
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(
        cliArgs(["--token", "placeholder-flag", "--tail", "5"]),
      );

      expect(error).toBeUndefined();
      expect(stdout).toBe('{"level":"info","message":"started"}\n');
      expect(requestHeaders?.["x-access-token"]).toBe("placeholder-flag");
      expect(requestedPath).toBe(
        `/v2/stacks/${stackId}/services/${serviceId}/logs?tail=5`,
      );
    } finally {
      await server.close();
    }
  });

  it("uses the token from MITTWALD_API_TOKEN when --token is absent", async () => {
    let requestHeaders: http2.IncomingHttpHeaders | undefined;
    const server = await startLogsServer((stream, headers) => {
      requestHeaders = headers;
      stream.respond({ ":status": 200 });
      stream.end("env token logs");
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(cliArgs());

      expect(error).toBeUndefined();
      expect(stdout).toBe("env token logs\n");
      expect(requestHeaders?.["x-access-token"]).toBe("placeholder-env");
    } finally {
      await server.close();
    }
  });

  it("fails when the logs endpoint responds with 404", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 404 });
      stream.end('{"message":"placeholder not found"}');
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(cliArgs());

      expect(error).toBeInstanceOf(Error);
      expect(stdout).toBe("");
    } finally {
      await server.close();
    }
  });

  it("prints the received data when the server resets the stream", async () => {
    const server = await startLogsServer((stream) => {
      stream.respond({ ":status": 200 });
      stream.write("partial logs", () => stream.destroy(new Error("reset")));
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(cliArgs());

      expect(error).toBeUndefined();
      expect(stdout).toBe("partial logs\n");
    } finally {
      await server.close();
    }
  });

  it("fails when the stream resets before any data", async () => {
    const server = await startLogsServer((stream) => {
      stream.close(http2.constants.NGHTTP2_INTERNAL_ERROR);
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(cliArgs());

      expect(error).toHaveProperty("code", "ERR_HTTP2_STREAM_ERROR");
      expect(stdout).toBe("");
    } finally {
      await server.close();
    }
  });

  it("fails when the stream closes without a response", async () => {
    const server = await startLogsServer((stream) => {
      stream.close(http2.constants.NGHTTP2_NO_ERROR);
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    jest.useFakeTimers({ doNotFake: ["setImmediate"] });
    try {
      const { stdout, error } = await settleWithFakeTimers(runCli(cliArgs()));

      expect(error).toBeDefined();
      expect((error as Error).message).toBe(
        "Stream closed before the response headers were received",
      );
      expect(stdout).toBe("");
    } finally {
      jest.useRealTimers();
      await server.close();
    }
  }, 30000);

  it("fails when the logs endpoint cannot be reached", async () => {
    const probe = http2.createServer();
    await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const port = (probe.address() as AddressInfo).port;
    await new Promise<void>((resolve, reject) =>
      probe.close((err) => (err ? reject(err) : resolve())),
    );
    process.env.MITTWALD_API_BASE_URL = `http://127.0.0.1:${port}/`;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    jest.useFakeTimers({ doNotFake: ["setImmediate"] });
    try {
      const { stdout, error } = await settleWithFakeTimers(runCli(cliArgs()));

      expect(error).toBeDefined();
      expect(stdout).toBe("");
    } finally {
      jest.useRealTimers();
    }
  }, 30000);

  it("retries a stream that closes before the response headers", async () => {
    let requests = 0;
    const server = await startLogsServer((stream) => {
      requests += 1;
      if (requests === 1) {
        stream.close(http2.constants.NGHTTP2_NO_ERROR);
        return;
      }
      stream.respond({ ":status": 200 });
      stream.end("retried logs");
    });
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    jest.useFakeTimers({ doNotFake: ["setImmediate"] });
    try {
      const { stdout, error } = await settleWithFakeTimers(runCli(cliArgs()));

      expect(error).toBeUndefined();
      expect(stdout).toBe("retried logs\n");
      expect(requests).toBe(2);
    } finally {
      jest.useRealTimers();
      await server.close();
    }
  }, 30000);

  it("retries a 500 response and prints the logs of the following 200", async () => {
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
    process.env.MITTWALD_API_BASE_URL = server.baseURL;
    process.env.MITTWALD_API_TOKEN = "placeholder-env";
    try {
      const { stdout, error } = await runCli(cliArgs());

      expect(error).toBeUndefined();
      expect(stdout).toBe("recovered logs\n");
      expect(requests).toBe(2);
    } finally {
      await server.close();
    }
  }, 30000);
});
