import { describe, expect, it } from "@jest/globals";
import { databasePurposeFlag } from "./flags.js";

describe("databasePurposeFlag", () => {
  it("defaults to a purpose that can be unlinked again", () => {
    expect(databasePurposeFlag.default).toBe("custom");
  });
});
