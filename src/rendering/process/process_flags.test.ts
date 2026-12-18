import { afterEach, describe, expect, it } from "@jest/globals";
import { canAskForConfirmation } from "./process_flags.js";

describe("canAskForConfirmation", () => {
  const originalIsTTY = process.stdout.isTTY;

  afterEach(() => {
    process.stdout.isTTY = originalIsTTY;
  });

  it("can ask on an interactive terminal", () => {
    process.stdout.isTTY = true;
    expect(canAskForConfirmation({ quiet: false })).toBe(true);
  });

  it("cannot ask in quiet mode", () => {
    process.stdout.isTTY = true;
    expect(canAskForConfirmation({ quiet: true })).toBe(false);
  });

  it("cannot ask when the output is not a terminal", () => {
    process.stdout.isTTY = false;
    expect(canAskForConfirmation({ quiet: false })).toBe(false);
  });
});
