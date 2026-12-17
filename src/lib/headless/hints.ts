export type HeadlessHints = {
  readOnly: boolean;
  destructive: boolean;
  idempotent: boolean;
  openWorld: boolean;
};

/** Return the hints of a headless command, or throw when it declares none. */
export function requireHints(
  commandId: string,
  hints: HeadlessHints | undefined,
): HeadlessHints {
  if (hints === undefined) {
    throw new Error(`Command "${commandId}" declares no headless hints`);
  }

  return hints;
}
