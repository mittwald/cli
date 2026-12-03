import type { AxiosError, AxiosInstance } from "@mittwald/api-client-commons";
import debug from "debug";
import isRetryAllowed from "is-retry-allowed";
import * as rax from "retry-axios";

const d = debug("mw:api-retry");

const idempotentMethods = ["get", "head", "options", "put", "delete"];

/**
 * Network errors (no response received) are retried for all request methods,
 * except for timeouts, cancellations and errors that will not go away by
 * retrying (like DNS lookup failures or certificate errors). Idempotent
 * requests are retried on those as well (see isIdempotentRequestError).
 *
 * This mirrors the default retry condition of the former axios-retry
 * dependency.
 */
function isNetworkError(error: AxiosError): boolean {
  if (error.response || !error.code) {
    return false;
  }

  if (error.code === "ECONNABORTED" || error.code === "ERR_CANCELED") {
    return false;
  }

  return isRetryAllowed(error);
}

/**
 * Idempotent requests are retried on network errors, on 429 and on 5xx
 * responses.
 */
function isIdempotentRequestError(error: AxiosError): boolean {
  const method = error.config?.method?.toLowerCase();
  if (!method || !idempotentMethods.includes(method)) {
    return false;
  }

  if (error.code === "ECONNABORTED") {
    return false;
  }

  const status = error.response?.status;
  return (
    status === undefined || status === 429 || (status >= 500 && status <= 599)
  );
}

function isNetworkOrIdempotentRequestError(error: AxiosError): boolean {
  return isNetworkError(error) || isIdempotentRequestError(error);
}

export function configureAxiosRetry(axios: AxiosInstance) {
  let shouldRetryAccessDenied = false;

  axios.interceptors.request.use((config) => {
    return {
      ...config,
      validateStatus: (status) => status < 300,
    };
  });

  axios.interceptors.request.use((config) => {
    if (config.method?.toLowerCase() === "post") {
      shouldRetryAccessDenied = true;
    }
    return config;
  });

  axios.defaults.raxConfig = {
    retry: 10,
    backoffType: "exponential",
    // Delays are ((2^n - 1) / 2) * retryDelay for the n-th retry; this sums up
    // to roughly 3.5 minutes over all 10 retries.
    retryDelay: 200,
    async onRetryAttempt(error) {
      if (error.response?.status === 412 && error.config?.headers) {
        delete error.config.headers["if-event-reached"];
      }
      d(
        "retrying request after %d attempts; error: %o",
        rax.getConfig(error)?.currentRetryAttempt,
        error.message,
      );
    },
    shouldRetry(error) {
      if (error.code === "ERR_FR_TOO_MANY_REDIRECTS") {
        return false;
      }

      if (isNetworkOrIdempotentRequestError(error)) {
        return true;
      }

      const isSafeRequest = error.config?.method?.toLowerCase() === "get";
      const isConditionalRequest =
        !!error.config?.headers?.["if-event-reached"];
      const isPreconditionFailed = error.response?.status === 412;
      const isAccessDenied = error.response?.status === 403;

      if (isPreconditionFailed && isConditionalRequest) {
        return true;
      }

      return isSafeRequest && isAccessDenied && shouldRetryAccessDenied;
    },
  };

  rax.attach(axios);
}
