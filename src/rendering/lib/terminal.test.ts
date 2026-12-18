import { describe, expect, it } from "@jest/globals";
import { isInteractiveInput, isInteractiveOutput } from "./terminal.js";

describe("isInteractiveOutput", () => {
  it("is interactive for terminal streams", () => {
    expect(isInteractiveOutput({ isTTY: true })).toBe(true);
  });

  it("is not interactive for redirected streams", () => {
    expect(isInteractiveOutput({ isTTY: false })).toBe(false);
    // Streams that are not attached to a terminal may lack isTTY entirely.
    expect(isInteractiveOutput({})).toBe(false);
  });
});

describe("isInteractiveInput", () => {
  it("is interactive for terminal streams", () => {
    expect(isInteractiveInput({ isTTY: true })).toBe(true);
  });

  it("is not interactive for redirected streams", () => {
    expect(isInteractiveInput({})).toBe(false);
  });
});
