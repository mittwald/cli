import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import { processFlags } from "../../../rendering/process/process_flags.js";
import { ReactNode } from "react";
import { assertStatus } from "@mittwald/api-client-commons";
import { Success } from "../../../rendering/react/components/Success.js";
import { Value } from "../../../rendering/react/components/Value.js";

import { projectFlags } from "../../../lib/resources/project/flags.js";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { backupScheduleFlagDefinitions } from "../../../lib/resources/backup/schedule/flags.js";

type Result = {
  projectBackupScheduleId: string;
};
type BackupScheduleCreationData = Parameters<
  MittwaldAPIV2Client["backup"]["createProjectBackupSchedule"]
>[0]["data"];

export class Create extends ExecRenderBaseCommand<typeof Create, Result> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static summary = "Create a new backup schedule";
  static flags = {
    ...projectFlags,
    ...processFlags,
    description: backupScheduleFlagDefinitions.description(),
    schedule: backupScheduleFlagDefinitions.schedule({ required: true }),
    ttl: backupScheduleFlagDefinitions.ttl({ required: true }),
  };

  protected async exec(): Promise<Result> {
    const process = this.makeProcessRenderer("Creating a new backup schedule");
    const projectId = await this.withProjectId(Create);
    const { description, schedule, ttl } = this.flags;

    const backupScheduleCreationPayload: BackupScheduleCreationData = {
      schedule,
      ttl,
    };

    if (description) {
      backupScheduleCreationPayload.description = description;
    }

    const { id: projectBackupScheduleId } = await process.runStep(
      "creating backup schedule",
      async () => {
        const r = await this.apiClient.backup.createProjectBackupSchedule({
          projectId,
          data: backupScheduleCreationPayload,
        });
        assertStatus(r, 201);
        return r.data;
      },
    );

    const projectBackupSchedule = await process.runStep(
      "checking newly created backup schedule",
      async () => {
        const r = await this.apiClient.backup.getProjectBackupSchedule({
          projectBackupScheduleId,
        });
        assertStatus(r, 200);
        return r.data;
      },
    );

    if (description) {
      await process.complete(
        <Success>
          The backup schedule "
          <Value>{projectBackupSchedule.description}</Value>" was successfully
          created.
        </Success>,
      );
    } else {
      await process.complete(
        <Success>The backup schedule was successfully created.</Success>,
      );
    }

    return { projectBackupScheduleId };
  }

  protected render({ projectBackupScheduleId }: Result): ReactNode {
    if (this.flags.quiet) {
      return projectBackupScheduleId;
    }
  }
}
