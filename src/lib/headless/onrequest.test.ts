// Jest cannot import many command modules concurrently; these command modules are statically imported before Config.load.
import "../../commands/app/list.js";
import "../../commands/conversation/show.js";
import "../../commands/project/list.js";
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
import type { AxiosAdapter, AxiosResponse } from "@mittwald/api-client-commons";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import nock from "nock";
import { Descriptors, MittwaldAPIV2Client } from "@mittwald/api-client";
import type { HeadlessOperation } from "../../api/headless.js";
import { invokeCommand, listHeadlessCommands } from "./headless.js";

const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
const stackId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";
const conversationId = "8a91a2b3-4444-4abc-9def-0123456789ab";
const appId = "5d6e7f80-1111-4abc-9def-0123456789ab";
const currentVersionId = "6e7f8091-2222-4abc-9def-0123456789ab";
const desiredVersionId = "7f8091a2-3333-4abc-9def-0123456789ab";

const headlessOptions = {
  token: "placeholder-a",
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

describe("headless onRequest hook", () => {
  beforeAll(async () => {
    // Static import cannot work: the http2 mock must be registered before the command module loads.
    await import("../../commands/container/logs.js");
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    logsConnectTarget = undefined;
    nock.cleanAll();
    nock.enableNetConnect();
  });

  async function expectAsyncOnRequestRejected(
    onRequest: (operation: HeadlessOperation) => void,
  ): Promise<void> {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      const error = await invokeCommand("project:list", [], {
        ...headlessOptions,
        onRequest,
      }).catch((err: unknown) => err);

      await delay(0);

      expect(error).toBeInstanceOf(Error);
      expect(error).toHaveProperty("message", "onRequest must be synchronous");
      expect(scope.isDone()).toBe(false);
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  }

  it("reports the operations of app:list in order", async () => {
    const installation = {
      id: "8a91a2b3-4444-4abc-9def-0123456789ab",
      appId,
      appName: "WordPress",
      appExternalVersion: "6.0",
      appVersion: {
        current: currentVersionId,
        desired: desiredVersionId,
      },
      description: "Blog",
      disabled: false,
      appInstallationStatus: {
        logFileLocation: "/logs",
        state: "running",
      },
      installationPath: "/html",
      phase: "ready",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const app = {
      id: appId,
      name: "WordPress",
      stagingAllowed: true,
      tags: [],
    };
    const version = (id: string) => ({
      id,
      appId,
      externalVersion: "6.0",
      internalVersion: "6.0",
      docRoot: "/",
      docRootUserEditable: false,
    });

    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}`)
      .reply(200, { id: projectId });
    nock("https://api.mittwald.de")
      .get(`/v2/projects/${projectId}/app-installations`)
      .reply(200, [installation]);
    nock("https://api.mittwald.de").get(`/v2/apps/${appId}`).reply(200, app);
    nock("https://api.mittwald.de")
      .get(`/v2/apps/${appId}/versions/${currentVersionId}`)
      .reply(200, version(currentVersionId));
    nock("https://api.mittwald.de")
      .get(`/v2/apps/${appId}/versions/${desiredVersionId}`)
      .reply(200, version(desiredVersionId));

    const operations: HeadlessOperation[] = [];
    const result = await invokeCommand(
      "app:list",
      ["--project-id", projectId],
      {
        ...headlessOptions,
        onRequest: (operation) => operations.push(operation),
      },
    );

    expect(result).toHaveLength(1);
    expect(operations.map((operation) => operation.operationId)).toEqual([
      "project-get-project",
      "app-list-appinstallations",
      "app-get-app",
      "app-get-appversion",
      "app-get-appversion",
    ]);
    expect(operations[0]).toEqual({
      operationId: "project-get-project",
      method: "GET",
      path: "/v2/projects/{projectId}",
    });
  });

  it("rejects with the callback error before sending the request", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);
    const expectedError = new Error("placeholder-onrequest-error");
    const operations: HeadlessOperation[] = [];

    const error = await invokeCommand("project:list", [], {
      ...headlessOptions,
      onRequest: (operation) => {
        operations.push(operation);
        throw expectedError;
      },
    }).catch((err: unknown) => err);

    expect(error).toBe(expectedError);
    expect(scope.isDone()).toBe(false);
    expect(operations).toEqual([
      {
        operationId: "project-list-projects",
        method: "GET",
        path: "/v2/projects",
      },
    ]);
  });

  it("rejects a promise-returning onRequest callback that resolves", async () => {
    await expectAsyncOnRequestRejected(async () => {
      await delay(0);
    });
  });

  it("rejects a promise-returning onRequest callback that rejects", async () => {
    await expectAsyncOnRequestRejected(async () => {
      throw new Error("placeholder-async-onrequest-error");
    });
  });

  it("rejects an object thenable returned by onRequest", async () => {
    await expectAsyncOnRequestRejected(() => ({
      then: (resolve: (value: unknown) => void) => resolve(undefined),
    }));
  });

  it("rejects a callable thenable returned by onRequest", async () => {
    const thenable = Object.assign(() => undefined, {
      then: (resolve: (value: unknown) => void) => resolve(undefined),
    });

    await expectAsyncOnRequestRejected(() => thenable);
  });

  it("allows a return value whose then property is not callable", async () => {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);
    const result = await invokeCommand("project:list", [], {
      ...headlessOptions,
      onRequest: () => ({ then: 1 }),
    });

    expect(result).toEqual([]);
    expect(scope.isDone()).toBe(true);
  });

  it("rejects conversation:show when the first parallel request fails and the second is vetoed", async () => {
    const expectedError = new Error("placeholder-second-onrequest-error");
    const networkError = Object.assign(new Error("placeholder-network-error"), {
      code: "ECONNABORTED",
    });
    const conversation = {
      conversationId,
      shortId: "CONV-ID",
      createdAt: new Date().toJSON(),
      title: "Test conversation",
      status: "open",
      visibility: "shared",
      mainUser: {
        userId: "6dbd84b5-74e0-43ed-8a81-b0b8a0405a47",
        clearName: "John Doe",
      },
    };
    nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .reply(200, conversation);
    const failingScope = nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}`)
      .replyWithError(networkError);
    const messagesScope = nock("https://api.mittwald.de")
      .get(`/v2/conversations/${conversationId}/messages`)
      .reply(200, []);
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      const error = await invokeCommand("conversation:show", [conversationId], {
        ...headlessOptions,
        onRequest: (operation) => {
          if (
            operation.operationId ===
            "conversation-list-messages-by-conversation"
          ) {
            throw expectedError;
          }
        },
      }).catch((err: unknown) => err);

      await delay(20);

      expect(error).toBeInstanceOf(Error);
      expect(failingScope.isDone()).toBe(true);
      expect(messagesScope.isDone()).toBe(false);
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it.each([undefined, null])(
    "maps a thrown %p to an Error and sends no request",
    async (reason) => {
      const scope = nock("https://api.mittwald.de")
        .get("/v2/projects")
        .reply(200, []);
      const error = await invokeCommand("project:list", [], {
        ...headlessOptions,
        onRequest: () => {
          throw reason;
        },
      }).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(Error);
      expect(error).toHaveProperty("message", "onRequest rejected the request");
      expect(scope.isDone()).toBe(false);
    },
  );

  it("stops container:logs when onRequest throws on the logs operation", async () => {
    let logsRequests = 0;
    const server = await startLogsServer((stream) => {
      logsRequests += 1;
      stream.respond({ ":status": 200 });
      stream.end("{}");
    });
    const originalAdapter = axios.defaults.adapter;
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;
    const expectedError = new Error("placeholder-onrequest-error");
    logsConnectTarget = server.baseURL;
    try {
      const error = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId, "--tail", "5"],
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
      expect(logsRequests).toBe(0);
    } finally {
      axios.defaults.adapter = originalAdapter;
      logsConnectTarget = undefined;
      await server.close();
      nock.activate();
    }
  });

  function mockProjectListRequest(request: {
    operationDescriptor?: unknown;
    requestConfig: { method: string; url: string };
  }) {
    const newWithToken =
      MittwaldAPIV2Client.newWithToken.bind(MittwaldAPIV2Client);
    return jest
      .spyOn(MittwaldAPIV2Client, "newWithToken")
      .mockImplementation((token: string) => {
        const client = newWithToken(token);
        client.project.listProjects = (async () => {
          client.defaultRequestOptions.onBeforeRequest?.(request as never);
          return await client.axios.request(request.requestConfig as never);
        }) as typeof client.project.listProjects;
        return client;
      });
  }

  async function expectDescriptorRejected(request: {
    operationDescriptor?: unknown;
    requestConfig: { method: string; url: string };
  }): Promise<void> {
    const scope = nock("https://api.mittwald.de")
      .get("/v2/projects")
      .reply(200, []);
    const onRequest = jest.fn();
    const spy = mockProjectListRequest(request);
    try {
      const error = await invokeCommand("project:list", [], {
        ...headlessOptions,
        onRequest,
      }).catch((err: unknown) => err);

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain("operation descriptor");
      expect(onRequest).not.toHaveBeenCalled();
      expect(scope.isDone()).toBe(false);
    } finally {
      spy.mockRestore();
    }
  }

  it("rejects an invalid operation descriptor without calling onRequest", async () => {
    await expectDescriptorRejected({
      operationDescriptor: {
        ...Descriptors.projectListProjects,
        operationId: undefined,
      },
      requestConfig: { method: "GET", url: "/v2/projects" },
    });
  });

  it("rejects a request without an operation descriptor without calling onRequest", async () => {
    await expectDescriptorRejected({
      requestConfig: { method: "GET", url: "/v2/projects" },
    });
  });

  it("reports the container:logs operation", async () => {
    let requestHeaders: http2.IncomingHttpHeaders | undefined;
    let requestedPath: string | undefined;
    const server = await startLogsServer((stream, headers) => {
      requestHeaders = headers;
      requestedPath = headers[":path"] as string | undefined;
      stream.respond({ ":status": 200 });
      stream.end('{"level":"info","message":"started"}');
    });
    const originalAdapter = axios.defaults.adapter;
    nock.restore();
    axios.defaults.adapter = mockApiAdapter;

    const operations: HeadlessOperation[] = [];
    logsConnectTarget = server.baseURL;
    try {
      const result = await invokeCommand(
        "container:logs",
        [serviceId, "--project-id", projectId, "--tail", "5"],
        {
          ...headlessOptions,
          onRequest: (operation) => operations.push(operation),
        },
      );

      expect(result).toBe('{"level":"info","message":"started"}');
      expect(requestHeaders?.["x-access-token"]).toBe(headlessOptions.token);
      expect(requestedPath).toBe(
        `/v2/stacks/${stackId}/services/${serviceId}/logs?tail=5`,
      );
    } finally {
      axios.defaults.adapter = originalAdapter;
      logsConnectTarget = undefined;
      await server.close();
      nock.activate();
    }

    expect(operations.map((operation) => operation.operationId)).toEqual([
      "project-get-project",
      "container-list-services",
      "container-get-service-logs",
    ]);
  });
});
