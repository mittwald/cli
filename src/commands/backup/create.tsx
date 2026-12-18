import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../rendering/process/process_flags.js";
import { projectFlags } from "../../lib/resources/project/flags.js";
import React, { ReactNode } from "react";
import { Flags } from "@oclif/core";
import { Success } from "../../rendering/react/components/Success.js";
import { waitFlags } from "../../lib/wait.js";
import { expireFlags } from "../../lib/flags/expireFlags.js";
import {
  createProjectBackup,
  waitUntilProjectBackupIsCompleted,
} from "../../lib/resources/backup/create.js";

type CreateResult = {
  backupId: string;
};

export class Create extends ExecRenderBaseCommand<typeof Create, CreateResult> {
  static summary = "Create a new backup of a project";
  static flags = {
    ...processFlags,
    ...projectFlags,
    description: Flags.string({
      description: "a description for the backup.",
    }),
    ...expireFlags("backup", true),
    ...waitFlags,
  };

  static aliases = ["project:backup:create"];
  static deprecateAliases = true;

  protected async exec(): Promise<CreateResult> {
    const p = makeProcessRenderer(this.flags, "Creating backup");
    const projectId = await this.withProjectId(Create);
    const { description, expires } = this.flags;

    const backup = await p.runStep("creating backup", () =>
      createProjectBackup(this.apiClient, projectId, { description, expires }),
    );

    if (this.flags.wait) {
      await p.runStep("waiting for backup to be complete", () =>
        waitUntilProjectBackupIsCompleted(
          this.apiClient,
          backup.id,
          this.flags["wait-timeout"],
        ),
      );
    }

    p.complete(<Success>Backup successfully created.</Success>);

    return { backupId: backup.id };
  }

  protected render(executionResult: CreateResult): ReactNode {
    if (this.flags.quiet) {
      return executionResult.backupId;
    }
  }
}
