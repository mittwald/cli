import type { HeadlessHints } from "../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { ReactNode } from "react";
import { ProjectBackupDetails } from "../../rendering/react/components/ProjectBackup/ProjectBackupDetails.js";
import { RenderJson } from "../../rendering/react/json/RenderJson.js";
import { Box } from "ink";
import { backupArgs, withBackupId } from "../../lib/resources/backup/flags.js";
import { getProjectBackup } from "../../lib/resources/backup/get.js";
import { usePromise } from "@mittwald/react-use-promise";

type BackupProjectBackup = MittwaldAPIV2.Components.Schemas.BackupProjectBackup;

export default class Get extends RenderBaseCommand<typeof Get> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static description = "Show details of a backup.";
  static args = { ...backupArgs };
  static flags = {
    ...RenderBaseCommand.buildFlags(),
  };
  static aliases = ["project:backup:get"];
  static deprecateAliases = true;

  public async headlessResult(): Promise<BackupProjectBackup> {
    return this.loadProjectBackup();
  }

  protected render(): ReactNode {
    const projectBackup = usePromise(() => this.loadProjectBackup(), []);

    if (this.flags.output === "json") {
      return <RenderJson name="projectBackup" data={projectBackup} />;
    }

    return (
      <Box marginBottom={1}>
        <ProjectBackupDetails projectBackup={projectBackup} />
      </Box>
    );
  }

  private async loadProjectBackup(): Promise<BackupProjectBackup> {
    const backupId = await withBackupId(
      this.apiClient,
      Get,
      this.flags,
      this.args,
      this.config,
    );
    return getProjectBackup(this.apiClient, backupId);
  }
}
