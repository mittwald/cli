import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { Response } from "@mittwald/api-client-commons";
import { Flags } from "@oclif/core";
import { ListBaseCommand } from "../../lib/basecommands/ListBaseCommand.js";
import { backupArgs, withBackupId } from "../../lib/resources/backup/flags.js";
import { getProjectBackupPath } from "../../lib/resources/projectbackup/projectbackup.js";
import { ListColumns } from "../../rendering/formatter/ListFormatter.js";
import ByteQuantity from "../../lib/units/ByteQuantity.js";

type BackupProjectBackupPath =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupPath;

type ListItem = Omit<BackupProjectBackupPath, "items">;

function pathType(path: ListItem): string {
  if (path.isSymlink) {
    return "symlink";
  }
  if (path.isDirectory) {
    return "directory";
  }
  return "file";
}

export class Contents extends ListBaseCommand<
  typeof Contents,
  ListItem,
  Response
> {
  static summary = "List the files and directories in a backup";
  static description =
    'Use the listed paths with "<%= config.bin %> backup restore --path" to restore them.';

  static args = { ...backupArgs };
  static flags = {
    ...ListBaseCommand.baseFlags,
    directory: Flags.string({
      summary: "absolute path of the directory inside the backup to list",
      description: "If omitted, the root directory of the backup is listed.",
    }),
  };

  static examples = [
    {
      description: "List the root directory of a backup",
      command: "<%= config.bin %> <%= command.id %> <backup-id>",
    },
    {
      description: "List a subdirectory of a backup",
      command:
        "<%= config.bin %> <%= command.id %> <backup-id> --directory /html",
    },
  ];

  public async getData(): Promise<ListItem[]> {
    const projectBackupId = await withBackupId(
      this.apiClient,
      Contents,
      this.flags,
      this.args,
      this.config,
    );
    const path = await getProjectBackupPath(
      this.apiClient,
      projectBackupId,
      this.flags.directory,
    );

    // When the requested path is a file, list the file itself.
    const entries =
      path.isDirectory || path.items ? (path.items ?? []) : [path];
    return entries.map(({ items: _, ...entry }) => entry);
  }

  protected getColumns(): ListColumns<ListItem> {
    return {
      name: {},
      type: {
        get: (p) => pathType(p),
      },
      size: {
        get: (p) =>
          p.isDirectory ? "" : ByteQuantity.fromBytes(p.size).format(),
      },
      absolutePath: {
        header: "Path",
      },
      target: {
        header: "Link target",
        extended: true,
      },
    };
  }
}
