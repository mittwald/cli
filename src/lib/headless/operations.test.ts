import { describe, expect, it } from "@jest/globals";
import { resolveOperation } from "./operations.js";

describe("resolveOperation", () => {
  it("resolves a container logs request with query parameters", () => {
    expect(
      resolveOperation("GET", "/v2/stacks/s/services/x/logs?tail=1"),
    ).toEqual({
      operationId: "container-get-service-logs",
      method: "GET",
      path: "/v2/stacks/{stackId}/services/{serviceId}/logs",
    });
  });

  it("resolves an absolute URL", () => {
    expect(
      resolveOperation("GET", "https://api.mittwald.de/v2/projects/p"),
    ).toEqual({
      operationId: "project-get-project",
      method: "GET",
      path: "/v2/projects/{projectId}",
    });
  });

  it("resolves a URL with a base path prefix before /v2", () => {
    expect(
      resolveOperation("GET", "https://example.invalid/api/v2/projects/p"),
    ).toEqual({
      operationId: "project-get-project",
      method: "GET",
      path: "/v2/projects/{projectId}",
    });
  });

  it("resolves a literal segment where only a template matches", () => {
    expect(resolveOperation("GET", "/v2/users/self")).toEqual(
      resolveOperation("GET", "/v2/users/{userId}"),
    );
    expect(resolveOperation("GET", "/v2/users/self")?.operationId).toBe(
      "user-get-user",
    );
  });

  it("prefers the descriptor with more literal segments", () => {
    expect(resolveOperation("GET", "/v2/files/f/meta")).toEqual({
      operationId: "file-get-file-meta",
      method: "GET",
      path: "/v2/files/{fileId}/meta",
    });
  });

  it("accepts a lowercase method", () => {
    expect(resolveOperation("get", "/v2/projects")?.operationId).toBe(
      "project-list-projects",
    );
  });

  it("returns undefined for an unknown path", () => {
    expect(resolveOperation("GET", "/v2/unknown")).toBeUndefined();
  });

  it("returns undefined for an unknown method", () => {
    expect(resolveOperation("TRACE", "/v2/projects")).toBeUndefined();
  });
});
