import { useRenderContext } from "../../../rendering/react/context.js";
import { usePromise } from "@mittwald/react-use-promise";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { getProjectDiskUsage } from "./diskUsage.js";
import { getProject } from "./get.js";

type ProjectProject = MittwaldAPIV2.Components.Schemas.ProjectProject;

export function useProject(projectId: string): ProjectProject {
  const { apiClient } = useRenderContext();
  return usePromise((id) => getProject(apiClient, id), [projectId]);
}

export function useProjectDiskUsage(project: ProjectProject) {
  const { apiClient } = useRenderContext();
  return usePromise((p) => getProjectDiskUsage(apiClient, p), [project]);
}
