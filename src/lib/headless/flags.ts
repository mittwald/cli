export type HeadlessFlagMode = "reject" | "ignore" | "required";

export function withHeadless<F extends object>(
  flag: F,
  mode: HeadlessFlagMode,
): F {
  return { ...flag, headless: mode } as F;
}

export function headlessFlagMode(flag: unknown): HeadlessFlagMode | undefined {
  if (typeof flag !== "object" || flag === null || !("headless" in flag)) {
    return undefined;
  }

  const mode = flag.headless;
  if (mode === "reject" || mode === "ignore" || mode === "required") {
    return mode;
  }

  return undefined;
}
