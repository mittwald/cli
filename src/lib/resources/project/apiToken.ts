import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus, Simplify } from "@mittwald/api-client-commons";

/**
 * An API token that is bound to a single project and restricted to a set of
 * scopes (called "ScopedToken" in the API).
 */
export type ProjectApiToken =
  Simplify<MittwaldAPIV2.Components.Schemas.SignupScopedToken>;

export type ProjectApiTokenInput =
  MittwaldAPIV2.Paths.V2ProjectsProjectIdScopedTokens.Post.Parameters.RequestBody;

/**
 * The result of creating a project API token. The token secret is only returned
 * by this operation and cannot be retrieved later.
 */
export type CreatedProjectApiToken =
  MittwaldAPIV2.Paths.V2ProjectsProjectIdScopedTokens.Post.Responses.$201.Content.ApplicationJson;

/** Lists the API tokens of a project. */
export async function listProjectApiTokens(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
): Promise<ProjectApiToken[]> {
  const response = await apiClient.project.listScopedTokens({ projectId });
  assertStatus(response, 200);
  return response.data;
}

/** Gets a single API token of a project. */
export async function getProjectApiToken(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  tokenId: string,
): Promise<ProjectApiToken> {
  const response = await apiClient.project.getScopedToken({
    projectId,
    scopedTokenId: tokenId,
  });
  assertStatus(response, 200);
  return response.data;
}

/** Creates a new API token that is bound to a project. */
export async function createProjectApiToken(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  data: ProjectApiTokenInput,
): Promise<CreatedProjectApiToken> {
  const response = await apiClient.project.createScopedToken({
    projectId,
    data,
  });
  assertStatus(response, 201);
  return response.data;
}

/**
 * Updates the description of an API token of a project; the API does not allow
 * changing any other property after creation.
 */
export async function updateProjectApiTokenDescription(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  tokenId: string,
  description: string,
): Promise<ProjectApiToken> {
  const response = await apiClient.project.updateScopedToken({
    projectId,
    scopedTokenId: tokenId,
    data: { description },
  });
  assertStatus(response, 200);
  return response.data;
}

/** Revokes an API token of a project. */
export async function revokeProjectApiToken(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  tokenId: string,
): Promise<void> {
  const response = await apiClient.project.deleteScopedToken({
    projectId,
    scopedTokenId: tokenId,
  });
  assertStatus(response, 204);
}
