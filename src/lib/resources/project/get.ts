import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";

type ProjectProject = MittwaldAPIV2.Components.Schemas.ProjectProject;

export async function getProject(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
): Promise<ProjectProject> {
  const response = await apiClient.project.getProject({ projectId });
  assertStatus(response, 200);
  return response.data;
}
