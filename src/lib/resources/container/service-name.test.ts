import { describe, expect, it } from "@jest/globals";
import {
  assertServiceNameAvailable,
  serviceNameFromDirectory,
} from "./service-name.js";
import { MittwaldAPIV2 } from "@mittwald/api-client";

type ContainerServiceResponse =
  MittwaldAPIV2.Components.Schemas.ContainerServiceResponse;

describe("assertServiceNameAvailable", () => {
  const services = [
    { serviceName: "web", shortId: "c-abc123" },
    { serviceName: "db", shortId: "c-def456" },
  ] as ContainerServiceResponse[];

  it("accepts a name that is not in use", () => {
    expect(() =>
      assertServiceNameAvailable({ services }, "cache"),
    ).not.toThrow();
  });

  it("accepts any name if the stack has no services", () => {
    expect(() =>
      assertServiceNameAvailable({ services: [] }, "web"),
    ).not.toThrow();
  });

  it("rejects a name that is already in use", () => {
    expect(() => assertServiceNameAvailable({ services }, "db")).toThrow(
      'The container name "db" is already in use by container "c-def456"',
    );
  });
});

describe("serviceNameFromDirectory", () => {
  it("uses the base name of the directory", () => {
    expect(serviceNameFromDirectory("/home/user/projects/shop")).toBe("shop");
  });

  it("lowercases and replaces unsupported characters with dashes", () => {
    expect(serviceNameFromDirectory("/src/My Shop_v2.0")).toBe("my-shop-v2-0");
  });

  it("trims leading and trailing dashes", () => {
    expect(serviceNameFromDirectory("/src/__shop__")).toBe("shop");
  });

  it("limits the name to 63 characters", () => {
    const name = serviceNameFromDirectory(`/src/${"a".repeat(62)}_b`);
    expect(name).toBe("a".repeat(62));
  });

  it("returns undefined if no usable characters remain", () => {
    expect(serviceNameFromDirectory("/src/___")).toBeUndefined();
  });
});
