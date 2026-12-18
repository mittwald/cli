import { useRenderContext } from "../../../rendering/react/context.js";
import { usePromise } from "@mittwald/react-use-promise";
import { assertStatus } from "@mittwald/api-client-commons";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { getProjectBackup } from "./projectbackup.js";

type BackupProjectBackup = MittwaldAPIV2.Components.Schemas.BackupProjectBackup;
type BackupProjectBackupSchedule =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupSchedule;

export function useProjectBackup(projectBackupId: string): BackupProjectBackup {
  const { apiClient } = useRenderContext();
  return usePromise((id) => getProjectBackup(apiClient, id), [projectBackupId]);
}

export function useProjectBackupSchedule(
  projectBackupScheduleId: string,
): BackupProjectBackupSchedule {
  const { apiClient } = useRenderContext();
  const projectBackupSchedule = usePromise(
    (id) =>
      apiClient.backup.getProjectBackupSchedule({
        projectBackupScheduleId: id,
      }),
    [projectBackupScheduleId],
  );
  assertStatus(projectBackupSchedule, 200);

  return projectBackupSchedule.data;
}
