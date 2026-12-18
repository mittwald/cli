import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../rendering/process/process_flags.js";
import { ReactNode } from "react";
import { Flags } from "@oclif/core";
import { Success } from "../../rendering/react/components/Success.js";
import { backupArgs, withBackupId } from "../../lib/resources/backup/flags.js";
import { expireFlags } from "../../lib/flags/expireFlags.js";
import { updateProjectBackup } from "../../lib/resources/backup/update.js";

type UpdateResult = void;

export default class Update extends ExecRenderBaseCommand<
  typeof Update,
  UpdateResult
> {
  static summary = "Change the description or expiration of a backup";
  static description =
    "At least one of --description and --expires must be given. The expiration time may be at most one year in the future.";
  static args = { ...backupArgs };
  static flags = {
    ...processFlags,
    description: Flags.string({
      description: "a new description for the backup.",
      atLeastOne: ["description", "expires"],
    }),
    ...expireFlags("backup", false),
  };
  static examples = [
    {
      description: "Keep a backup for 90 days and label it",
      command:
        '<%= config.bin %> <%= command.id %> <backup-id> --expires 90d --description "Before WordPress 7.2 update"',
    },
    {
      description: "Change only the description of a backup",
      command:
        '<%= config.bin %> <%= command.id %> <backup-id> --description "Last good state"',
    },
  ];

  protected async exec(): Promise<void> {
    const p = makeProcessRenderer(this.flags, "Updating backup");
    const projectBackupId = await withBackupId(
      this.apiClient,
      Update,
      this.flags,
      this.args,
      this.config,
    );
    const { description, expires } = this.flags;

    await p.runStep("updating backup", () =>
      updateProjectBackup(this.apiClient, projectBackupId, {
        description,
        expires,
      }),
    );

    await p.complete(<Success>Backup successfully updated.</Success>);
  }

  protected render(): ReactNode {
    return true;
  }
}
