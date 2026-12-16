import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";

type BackupProjectBackup = MittwaldAPIV2.Components.Schemas.BackupProjectBackup;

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
