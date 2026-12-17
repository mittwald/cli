type HeadlessFlagMetadata = {
  mode: "reject" | "ignore" | "required";
  description?: string;
};

export function withHeadless<F extends object>(
  flag: F,
  metadata: HeadlessFlagMetadata["mode"] | HeadlessFlagMetadata,
): F {
  return {
    ...flag,
    headless: typeof metadata === "string" ? { mode: metadata } : metadata,
  };
}

export function headlessFlagMetadata(
  flag: unknown,
): HeadlessFlagMetadata | undefined {
  if (typeof flag === "object" && flag !== null && "headless" in flag) {
    return flag.headless as HeadlessFlagMetadata;
  }

  return undefined;
}
