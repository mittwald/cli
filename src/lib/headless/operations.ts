import { Descriptors } from "@mittwald/api-client";
import type { HeadlessOperation } from "./headless.js";

type OperationDescriptor = {
  operationId: string;
  method: string;
  path: string;
};

type OperationEntry = OperationDescriptor & {
  regex: RegExp;
  literalSegments: number;
};

let table: Map<string, OperationEntry[]> | undefined;

function isParameterSegment(segment: string): boolean {
  return /^\{[^}]+\}$/.test(segment);
}

function escapeSegment(segment: string): string {
  if (isParameterSegment(segment)) {
    return "[^/]+";
  }

  return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildEntry(descriptor: OperationDescriptor): OperationEntry {
  const segments = descriptor.path.split("/");
  const regex = new RegExp(`^${segments.map(escapeSegment).join("/")}$`);
  const literalSegments = segments.filter(
    (segment) => segment.length > 0 && !isParameterSegment(segment),
  ).length;

  return { ...descriptor, regex, literalSegments };
}

function getTable(): Map<string, OperationEntry[]> {
  if (table === undefined) {
    table = new Map();
    for (const descriptor of Object.values(
      Descriptors,
    ) as OperationDescriptor[]) {
      const method = descriptor.method.toUpperCase();
      const entries = table.get(method) ?? [];
      entries.push(buildEntry(descriptor));
      table.set(method, entries);
    }
  }

  return table;
}

function extractPath(url: string): string {
  const pathname = new URL(url, "http://placeholder.invalid").pathname;
  const marker = "/v2/";
  const index = pathname.indexOf(marker);
  return index === -1 ? pathname : pathname.slice(index);
}

export function resolveOperation(
  method: string,
  url: string,
): HeadlessOperation | undefined {
  const entries = getTable().get(method.toUpperCase());
  if (entries === undefined) {
    return undefined;
  }

  const path = extractPath(url);
  let best: OperationEntry | undefined;
  for (const entry of entries) {
    if (!entry.regex.test(path)) {
      continue;
    }

    if (best === undefined || entry.literalSegments > best.literalSegments) {
      best = entry;
    }
  }

  if (best === undefined) {
    return undefined;
  }

  return {
    operationId: best.operationId,
    method: best.method,
    path: best.path,
  };
}
