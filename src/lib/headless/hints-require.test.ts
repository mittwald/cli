import { describe, expect, it } from "@jest/globals";
import { requireHints } from "./hints.js";

describe("requireHints", () => {
  it("returns the declared hints", () => {
    const hints = {
      readOnly: true,
      destructive: false,
      idempotent: true,
      openWorld: false,
    };

    expect(requireHints("project:list", hints)).toBe(hints);
  });

  it("rejects a command without hints", () => {
    expect(() => requireHints("project:create", undefined)).toThrow(
      'Command "project:create" declares no headless hints',
    );
  });
});
