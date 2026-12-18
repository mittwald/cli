import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import assertSuccess from "../../apiutil/assert_success.js";

export type ProjectBackupUpdate = NonNullable<
  Parameters<MittwaldAPIV2Client["backup"]["updateProjectBackup"]>[0]["data"]
>;

export interface ProjectBackupUpdateInput {
  description?: string;
  expires?: Date;
}

/**
 * Builds the request body for updating a project backup, containing only the
 * properties that should be changed.
 */
export function buildProjectBackupUpdate({
  description,
  expires,
}: ProjectBackupUpdateInput): ProjectBackupUpdate {
  const data: ProjectBackupUpdate = {};

  if (description !== undefined) {
    data.description = description;
  }

  if (expires !== undefined) {
    data.expirationTime = expires.toJSON();
  }

  return data;
}

/** Changes the description and/or expiration time of a project backup. */
export async function updateProjectBackup(
  apiClient: MittwaldAPIV2Client,
  projectBackupId: string,
  input: ProjectBackupUpdateInput,
): Promise<void> {
  const response = await apiClient.backup.updateProjectBackup({
    projectBackupId,
    data: buildProjectBackupUpdate(input),
  });

  assertSuccess(response);
}
