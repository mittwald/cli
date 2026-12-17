import {
  ApiClientError,
  isAxiosError,
  type AxiosError,
} from "@mittwald/api-client-commons";

export type HeadlessApiErrorOptions = {
  message: string;
  status?: number;
  code?: string;
  body?: unknown;
};

export class HeadlessApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly body?: unknown;

  constructor({ message, status, code, body }: HeadlessApiErrorOptions) {
    super(message);
    this.name = "HeadlessApiError";
    if (status !== undefined) {
      this.status = status;
    }
    if (code !== undefined) {
      this.code = code;
    }
    if (body !== undefined) {
      this.body = body;
    }
  }
}

function isApiError(error: unknown): error is AxiosError {
  return error instanceof ApiClientError || isAxiosError(error);
}

export function toHeadlessError(
  error: unknown,
  seen = new WeakSet<object>(),
): unknown {
  if (typeof error !== "object" || error === null || seen.has(error)) {
    return error;
  }
  seen.add(error);

  if (isApiError(error)) {
    return new HeadlessApiError({
      message: error.message,
      status: error.response?.status ?? error.status,
      code: error.code,
      body: error.response?.data,
    });
  }

  if (error instanceof Error && "cause" in error) {
    const record = error as Error & { cause?: unknown };
    const cause = toHeadlessError(record.cause, seen);
    if (cause !== record.cause) {
      record.cause = cause;
    }
  }

  return error;
}
