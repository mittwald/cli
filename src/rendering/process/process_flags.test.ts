import { afterEach, describe, expect, it } from "@jest/globals";
import { canAskForConfirmation } from "./process_flags.js";

describe("canAskForConfirmation", () => {
  const originalIsTTY = process.stdout.isTTY;

  afterEach(() => {
    process.stdout.isTTY = originalIsTTY;
  });

  it("can ask on an interactive terminal", () => {
    process.stdout.isTTY = true;
    expect(canAskForConfirmation({ quiet: false, json: undefined })).toBe(true);
  });

  it("cannot ask in quiet mode", () => {
    process.stdout.isTTY = true;
    expect(canAskForConfirmation({ quiet: true, json: undefined })).toBe(false);
  });

  it("cannot ask when the output is not a terminal", () => {
    process.stdout.isTTY = false;
    expect(canAskForConfirmation({ quiet: false, json: undefined })).toBe(
      false,
    );
  });
});
