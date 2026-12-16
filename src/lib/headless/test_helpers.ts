import { readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { jest } from "@jest/globals";
import type { AxiosAdapter, AxiosResponse } from "@mittwald/api-client-commons";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";

export const commandsDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../commands",
);

export async function listCommandFiles(
  dir: string = commandsDir,
): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listCommandFiles(path)));
    } else if (
      /\.tsx?$/.test(entry.name) &&
      !entry.name.includes(".test.") &&
      !entry.name.endsWith(".d.ts")
    ) {
      files.push(path);
    }
  }

  return files.sort();
}

export const projectId = "7f2e4a8c-3c2e-4e66-9a8d-2a1f5e6b7c8d";
export const stackId = "c1d2e3f4-5678-4abc-9def-0123456789ab";
export const serviceId = "9b4e6c0f-5e4a-4a88-bc0f-4c3b7d8e9f0a";

let logsConnectTarget: string | undefined;

export function setLogsConnectTarget(target: string | undefined): void {
  logsConnectTarget = target;
}

jest.unstable_mockModule("node:http2", () => ({
  ...http2,
  connect: (origin: string | URL, ...args: unknown[]) =>
    (http2.connect as (...connectArgs: unknown[]) => unknown)(
      logsConnectTarget ?? origin,
      ...args,
    ),
}));

export async function startLogsServer(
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

export const mockApiAdapter: AxiosAdapter = async (config) => {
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
