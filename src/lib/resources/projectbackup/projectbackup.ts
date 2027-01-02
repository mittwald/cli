import { assertStatus } from "@mittwald/api-client-commons";
import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";

type BackupProjectBackup = MittwaldAPIV2.Components.Schemas.BackupProjectBackup;
type BackupProjectBackupPath =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupPath;

export async function getProjectBackup(
  apiClient: MittwaldAPIV2Client,
  projectBackupId: string,
): Promise<BackupProjectBackup> {
  const response = await apiClient.backup.getProjectBackup({
    projectBackupId,
  });
  assertStatus(response, 200);

  return response.data;
}

/**
 * Lists the names of the database dumps contained in a project backup. These
 * names identify the dumps when restoring them.
 */
export async function listProjectBackupDatabaseDumps(
  apiClient: MittwaldAPIV2Client,
  projectBackupId: string,
): Promise<string[]> {
  const response = await apiClient.backup.getProjectBackupDatabaseDumps({
    projectBackupId,
  });
  assertStatus(response, 200);

  return response.data.databases;
}

/**
 * Gets a path inside a project backup; for a directory, `items` contains its
 * contents. Omitting the directory returns the root directory of the backup.
 */
export async function getProjectBackupPath(
  apiClient: MittwaldAPIV2Client,
  projectBackupId: string,
  directory?: string,
): Promise<BackupProjectBackupPath> {
  const response = await apiClient.backup.getProjectBackupDirectories({
    projectBackupId,
    queryParameters: directory ? { directory } : undefined,
  });
  assertStatus(response, 200);

  return response.data;
}
