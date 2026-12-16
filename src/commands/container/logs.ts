import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { GetBaseCommand } from "../../lib/basecommands/GetBaseCommand.js";
import { Args, Flags } from "@oclif/core";
import { withContainerAndStackId } from "../../lib/resources/container/flags.js";
import { projectFlags } from "../../lib/resources/project/flags.js";
import { printToPager } from "../../lib/util/pager.js";
import { isHeadlessConfig } from "../../lib/headless/config.js";
import * as http2 from "node:http2";
import {
  assertStatus,
  AxiosAdapter,
  AxiosError,
  CanceledError,
} from "@mittwald/api-client-commons";

export class Logs extends BaseCommand {
  static summary = "Display logs of a specific container.";
  static description =
    "This command prints the log output of a specific container. " +
    "" +
    'When this command is run in a terminal, the output is piped through a pager. The pager is determined by your PAGER environment variable, with defaulting to "less". You can disable this behavior with the --no-pager flag.';

  static aliases = ["container:ls"];
  static flags = {
    ...GetBaseCommand.baseFlags,
    ...projectFlags,
    "no-pager": Flags.boolean({
      description: "Disable pager for output.",
    }),
    tail: Flags.integer({
      char: "t",
      description:
        "Number of lines to show from the end of the logs (minimum: 1).",
      min: 1,
    }),
  };
  static args = {
    "container-id": Args.string({
      description: "ID of the container for which to get logs",
      required: true,
    }),
  };

  /**
   * Note: This entire function is just a big workaround for the mStudio logs
   * API behaving erratically; the container logs endpoint tends to reset the
   * HTTP/2 stream instead of correctly closing it, which confuses the default
   * Axios HTTP adapters.
   *
   * For this reason, this function uses a custom Axios adapter built on the
   * low-level node:http2 library.
   */
  private async fetchLogs(
    stackId: string,
    serviceId: string,
    flags: { tail?: number },
  ): Promise<string> {
    const http2Adapter: AxiosAdapter = (config) =>
      new Promise((resolve, reject) => {
        const signal = config.signal;
        if (signal?.aborted) {
          reject(new CanceledError(undefined, config));
          return;
        }

        const parsedUrl = new URL(this.apiClient.axios.getUri(config));
        const headers: http2.OutgoingHttpHeaders = {
          ":method": config.method?.toUpperCase() ?? "GET",
          ":path": parsedUrl.pathname + parsedUrl.search,
        };

        for (const [name, value] of Object.entries(config.headers.toJSON())) {
          if (value !== undefined && value !== null) {
            headers[name] = String(value);
          }
        }

        const client = http2.connect(parsedUrl.origin);
        const req = client.request(headers);

        const chunks: Buffer[] = [];
        let receivedBytes = 0;
        let status = 200;
        const responseHeaders: Record<string, string | string[] | undefined> =
          {};
        let settled = false;
        const maxContentLength = config.maxContentLength;

        function cleanup() {
          signal?.removeEventListener?.("abort", onAbort);
        }

        function fail(err: unknown, closeStream = false) {
          if (settled) {
            return;
          }
          settled = true;
          cleanup();
          if (closeStream) {
            req.close(http2.constants.NGHTTP2_CANCEL);
          }
          client.close();
          reject(err);
        }

        function onAbort() {
          if (settled) {
            return;
          }
          settled = true;
          cleanup();
          req.close(http2.constants.NGHTTP2_CANCEL);
          client.close();
          reject(new CanceledError(undefined, config, req));
        }

        signal?.addEventListener?.("abort", onAbort, { once: true });

        req.on("response", (received) => {
          status = Number(received[":status"] ?? 200);
          for (const [name, value] of Object.entries(received)) {
            if (!name.startsWith(":") && typeof value !== "number") {
              responseHeaders[name] = value;
            }
          }
        });

        req.on("data", (chunk: Buffer) => {
          if (settled) {
            return;
          }
          receivedBytes += chunk.length;
          if (
            typeof maxContentLength === "number" &&
            maxContentLength > -1 &&
            receivedBytes > maxContentLength
          ) {
            fail(
              new AxiosError(
                `maxContentLength size of ${maxContentLength} exceeded`,
                AxiosError.ERR_BAD_RESPONSE,
              ),
              true,
            );
            return;
          }
          chunks.push(chunk);
        });

        // 'close' fires after all data is received, even on RST_STREAM
        req.on("close", () => {
          if (settled) {
            return;
          }
          settled = true;
          cleanup();
          client.close();
          const response = {
            data: Buffer.concat(chunks).toString("utf8"),
            status,
            statusText: "",
            headers: responseHeaders,
            config,
            request: req,
          };
          if (config.validateStatus && !config.validateStatus(status)) {
            reject(
              new AxiosError(
                `Request failed with status code ${status}`,
                status >= 400 && status < 500
                  ? AxiosError.ERR_BAD_REQUEST
                  : AxiosError.ERR_BAD_RESPONSE,
                config,
                req,
                response,
              ),
            );
            return;
          }
          resolve(response);
        });

        req.on("error", (err) => {
          // Swallow RST_STREAM / aborted errors if we already have data
          if (
            chunks.length > 0 &&
            (("code" in err && err.code === "ERR_HTTP2_STREAM_ERROR") ||
              err.message?.includes("aborted"))
          ) {
            // 'close' will still fire and resolve — don't reject
            return;
          }
          fail(err);
        });

        client.on("error", (err) => {
          fail(err);
        });

        req.end();
      });

    const response = await this.apiClient.container.getServiceLogs(
      {
        stackId,
        serviceId,
        queryParameters: flags.tail !== undefined ? { tail: flags.tail } : {},
      },
      {
        onBeforeRequest: (request) => {
          this.apiClient.defaultRequestOptions.onBeforeRequest?.(request);
          if (isHeadlessConfig(this.config)) {
            request.requestConfig.maxContentLength = 16 * 1024 * 1024;
          }
          if (request.requestConfig.adapter === undefined) {
            request.requestConfig.adapter = http2Adapter;
            request.requestConfig.transformResponse = [(data) => data];
          }
        },
      },
    );

    assertStatus(response, 200);
    return response.data;
  }

  private async loadLogs(): Promise<{
    logs: string;
    flags: { "no-pager"?: boolean; tail?: number };
  }> {
    const { flags, args } = await this.parse(Logs);

    const [serviceId, stackId] = await withContainerAndStackId(
      this.apiClient,
      Logs,
      flags,
      args,
      this.config,
    );

    return {
      logs: await this.fetchLogs(stackId, serviceId, flags),
      flags,
    };
  }

  public async headlessResult(): Promise<unknown> {
    const { logs } = await this.loadLogs();
    return logs;
  }

  async run(): Promise<void> {
    const { logs, flags } = await this.loadLogs();
    const usePager = process.stdin.isTTY && !flags["no-pager"];

    if (usePager) {
      printToPager(logs);
    } else {
      this.log(logs);
    }
  }
}
