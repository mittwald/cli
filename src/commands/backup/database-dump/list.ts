import { Response } from "@mittwald/api-client-commons";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import {
  backupArgs,
  withBackupId,
} from "../../../lib/resources/backup/flags.js";
import { listProjectBackupDatabaseDumps } from "../../../lib/resources/projectbackup/projectbackup.js";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";

type ListItem = { name: string };

export class List extends ListBaseCommand<typeof List, ListItem, Response> {
  static summary = "List the database dumps in a backup";
  static description =
    'Use the listed names with "<%= config.bin %> backup restore --database" to restore a dump.';

  static args = { ...backupArgs };
  static flags = {
    ...ListBaseCommand.baseFlags,
  };

  public async getData(): Promise<ListItem[]> {
    const projectBackupId = await withBackupId(
      this.apiClient,
      List,
      this.flags,
      this.args,
      this.config,
    );
    const dumps = await listProjectBackupDatabaseDumps(
      this.apiClient,
      projectBackupId,
    );

    return dumps.map((name) => ({ name }));
  }

  protected getColumns(): ListColumns<ListItem> {
    return {
      name: {},
    };
  }
}
