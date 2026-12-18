import { describe, expect, it, jest } from "@jest/globals";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  createProjectApiToken,
  getProjectApiToken,
  listProjectApiTokens,
  revokeProjectApiToken,
  updateProjectApiTokenDescription,
} from "./apiToken.js";

const projectId = "4b0a3d3e-0b1f-4a5c-9b8e-2d6f1c3a7e90";
const tokenId = "9f2c1a7b-5d3e-4c8a-b1f0-6e2d4a8c3b17";

const token = {
  id: tokenId,
  description: "CI",
  scopes: ["scope:project:read"],
  projectId,
  createdAt: "2026-12-01T00:00:00.000Z",
  createdBy: "user-id",
};

type ProjectClient = MittwaldAPIV2Client["project"];
type Method = keyof ProjectClient;

function mockClient(method: Method, status: number, data: unknown = null) {
  const fn = jest.fn<(request: unknown) => Promise<unknown>>(async () => ({
    status,
    data,
    headers: {},
  }));
  const apiClient = {
    project: { [method]: fn },
  } as unknown as MittwaldAPIV2Client;
  return { apiClient, fn };
}

describe("project API tokens", () => {
  it("lists the tokens of a project", async () => {
    const { apiClient, fn } = mockClient("listScopedTokens", 200, [token]);

    await expect(listProjectApiTokens(apiClient, projectId)).resolves.toEqual([
      token,
    ]);
    expect(fn).toHaveBeenCalledWith({ projectId });
  });

  it("gets a single token of a project", async () => {
    const { apiClient, fn } = mockClient("getScopedToken", 200, token);

    await expect(
      getProjectApiToken(apiClient, projectId, tokenId),
    ).resolves.toEqual(token);
    expect(fn).toHaveBeenCalledWith({ projectId, scopedTokenId: tokenId });
  });

  it("throws if a token cannot be found", async () => {
    const { apiClient } = mockClient("getScopedToken", 404, {
      message: "not found",
    });

    await expect(
      getProjectApiToken(apiClient, projectId, tokenId),
    ).rejects.toThrow();
  });

  it("creates a token with the given input", async () => {
    const created = { id: tokenId, token: "secret" };
    const { apiClient, fn } = mockClient("createScopedToken", 201, created);
    const data = {
      description: "CI",
      scopes: ["project:read", "scope:app:write"] as [string, ...string[]],
      expiresAt: "2027-01-01T00:00:00.000Z",
    };

    await expect(
      createProjectApiToken(apiClient, projectId, data),
    ).resolves.toEqual(created);
    expect(fn).toHaveBeenCalledWith({ projectId, data });
  });

  it("throws if creating a token fails", async () => {
    const { apiClient } = mockClient("createScopedToken", 403, {
      message: "forbidden",
    });

    await expect(
      createProjectApiToken(apiClient, projectId, {
        description: "CI",
        scopes: ["project:read"],
      }),
    ).rejects.toThrow();
  });

  it("updates the description of a token", async () => {
    const updated = { ...token, description: "Staging" };
    const { apiClient, fn } = mockClient("updateScopedToken", 200, updated);

    await expect(
      updateProjectApiTokenDescription(
        apiClient,
        projectId,
        tokenId,
        "Staging",
      ),
    ).resolves.toEqual(updated);
    expect(fn).toHaveBeenCalledWith({
      projectId,
      scopedTokenId: tokenId,
      data: { description: "Staging" },
    });
  });

  it("revokes a token", async () => {
    const { apiClient, fn } = mockClient("deleteScopedToken", 204);

    await revokeProjectApiToken(apiClient, projectId, tokenId);

    expect(fn).toHaveBeenCalledWith({ projectId, scopedTokenId: tokenId });
  });

  it("throws if revoking a token fails", async () => {
    const { apiClient } = mockClient("deleteScopedToken", 403, {
      message: "forbidden",
    });

    await expect(
      revokeProjectApiToken(apiClient, projectId, tokenId),
    ).rejects.toThrow();
  });
});
