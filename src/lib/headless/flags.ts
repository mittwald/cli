type HeadlessFlagMetadata = {
  mode: "reject" | "ignore" | "required";
  description?: string;
};

export function withHeadless<F extends object>(
  flag: F,
  mode: HeadlessFlagMetadata["mode"],
  options?: Pick<HeadlessFlagMetadata, "description">,
): F {
  return {
    ...flag,
    headless: { mode, ...options },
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
