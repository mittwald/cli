type HeadlessFlagBehavior =
  "reject" | "ignore" | "required" | { exactlyOne: string[] };

export function withHeadless<F extends object>(
  flag: F,
  behavior: HeadlessFlagBehavior,
): F {
  return { ...flag, headless: behavior };
}

export function headlessFlagBehavior(
  flag: unknown,
): HeadlessFlagBehavior | undefined {
  if (typeof flag === "object" && flag !== null && "headless" in flag) {
    return flag.headless as HeadlessFlagBehavior;
  }

  return undefined;
}
