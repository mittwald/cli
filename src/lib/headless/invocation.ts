import { AsyncLocalStorage } from "node:async_hooks";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";

export type HeadlessInvocation = {
  apiClient: MittwaldAPIV2Client;
  signal?: AbortSignal;
};

const storage = new AsyncLocalStorage<HeadlessInvocation>();

export function runHeadless<T>(
  invocation: HeadlessInvocation,
  fn: () => Promise<T>,
): Promise<T> {
  return storage.run(invocation, fn);
}

export function currentHeadlessInvocation(): HeadlessInvocation | undefined {
  return storage.getStore();
}
