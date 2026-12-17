import * as http2 from "node:http2";
import {
  AxiosAdapter,
  AxiosError,
  AxiosInstance,
  CanceledError,
} from "@mittwald/api-client-commons";

/**
 * Note: This adapter is a workaround for the mStudio logs API behaving
 * erratically; the container logs endpoint tends to reset the HTTP/2 stream
 * instead of correctly closing it, which confuses the default Axios HTTP
 * adapters.
 *
 * For this reason, this adapter is built on the low-level node:http2 library.
 */
export function createHttp2Adapter(axios: AxiosInstance): AxiosAdapter {
  return (config) =>
    new Promise((resolve, reject) => {
      const signal = config.signal;
      if (signal?.aborted) {
        reject(new CanceledError(undefined, config));
        return;
      }

      const parsedUrl = new URL(axios.getUri(config));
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
      let status: number | undefined;
      const responseHeaders: Record<string, string | string[] | undefined> = {};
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
        fail(new CanceledError(undefined, config, req), true);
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
        if (status === undefined) {
          reject(
            new AxiosError(
              "Stream closed before the response headers were received",
              AxiosError.ERR_BAD_RESPONSE,
              config,
              req,
            ),
          );
          return;
        }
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
}
