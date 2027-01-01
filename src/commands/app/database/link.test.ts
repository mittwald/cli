import { describe, expect, it } from "@jest/globals";
import Link from "./link.js";

describe("app database link", () => {
  it("does not require the deprecated purpose", () => {
    expect(Link.flags.purpose.required).toBe(false);
    expect(Link.flags.purpose.default).toBeUndefined();
    expect(Link.flags.purpose.deprecated).toBeTruthy();
  });
});
