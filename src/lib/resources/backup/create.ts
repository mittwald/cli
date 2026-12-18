import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { waitUntil } from "../../wait.js";
import Duration from "../../units/Duration.js";

type BackupProjectBackup = MittwaldAPIV2.Components.Schemas.BackupProjectBackup;

export interface CreateProjectBackupOptions {
  description?: string;
  expires: Date;
}

/** Requests a new backup of a project. */
export async function createProjectBackup(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  { description, expires }: CreateProjectBackupOptions,
): Promise<BackupProjectBackup> {
  const r = await apiClient.backup.createProjectBackup({
    projectId,
    data: {
      description,
      expirationTime: expires.toJSON(),
    },
  });

  assertStatus(r, 201);

  return r.data;
}

/** Waits until a project backup has the status "Completed". */
export async function waitUntilProjectBackupIsCompleted(
  apiClient: MittwaldAPIV2Client,
  projectBackupId: string,
  timeout: Duration,
): Promise<BackupProjectBackup> {
  return await waitUntil(async () => {
    const backupResponse = await apiClient.backup.getProjectBackup({
      projectBackupId,
    });

    if (
      backupResponse.status === 200 &&
      backupResponse.data.status === "Completed"
    ) {
      return backupResponse.data;
    }

    return null;
  }, timeout);
}
