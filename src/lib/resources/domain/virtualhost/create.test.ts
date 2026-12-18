import { describe, expect, it } from "@jest/globals";
import { isVirtualHostReady } from "./create.js";

const verified = { verified: true };
const unverified = { verified: false, txtRecord: "mittwald-verify=abc" };

describe("isVirtualHostReady", () => {
  it("is ready once the virtual host has IP addresses", () => {
    expect(
      isVirtualHostReady({
        ips: { v4: ["1.2.3.4"], v6: [] },
        ownership: verified,
      }),
    ).toBe(true);
  });

  it("is ready when the domain still has to be verified", () => {
    expect(
      isVirtualHostReady({ ips: { v4: [], v6: [] }, ownership: unverified }),
    ).toBe(true);
  });

  it("is not ready without IP addresses", () => {
    expect(
      isVirtualHostReady({ ips: { v4: [], v6: [] }, ownership: verified }),
    ).toBe(false);
  });
});
