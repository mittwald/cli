import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../rendering/process/process_flags.js";
import { ProcessRenderer } from "../../rendering/process/process.js";
import { Flags, ux } from "@oclif/core";
import { ReactNode } from "react";
import { assertStatus } from "@mittwald/api-client-commons";
import { backupArgs, withBackupId } from "../../lib/resources/backup/flags.js";
import {
  assertDumpsExist,
  buildRestoreRequest,
  DatabaseRestore,
  DatabaseRestoreSpec,
  makeRestoreCompletionCheck,
  parseDatabaseRestoreSpec,
  PathRestore,
} from "../../lib/resources/backup/restore.js";
import {
  getProjectBackup,
  listProjectBackupDatabaseDumps,
} from "../../lib/resources/projectbackup/projectbackup.js";
import { resolveDatabaseId } from "../../lib/resources/app/database/lookup.js";
import { waitFlags, waitUntil } from "../../lib/wait.js";
import {
  isInteractiveInput,
  isInteractiveOutput,
} from "../../rendering/lib/terminal.js";
import { Success } from "../../rendering/react/components/Success.js";
import { Value } from "../../rendering/react/components/Value.js";
import InteractiveInputRequiredError from "../../lib/error/InteractiveInputRequiredError.js";
import { isAxiosError } from "../../lib/error/guards.js";

export class Restore extends ExecRenderBaseCommand<typeof Restore, void> {
  static summary = "Restore files or databases from a backup";
  static description = `\
Use "<%= config.bin %> backup contents" to find the paths inside a backup, and "<%= config.bin %> backup database-dump list" to find the names of its database dumps. At least one --path or --database is required.

Restoring overwrites existing data, so the command shows what it is going to restore and asks for confirmation. Use --force to skip the confirmation; it is required in quiet mode and when the command does not run in an interactive terminal.

The restore runs in the background; use --wait to wait until it has completed.`;

  static args = { ...backupArgs };
  static flags = {
    ...processFlags,
    path: Flags.string({
      summary: "absolute path of a file or directory inside the backup",
      description:
        "Can be given multiple times. Without --target-path, each path is restored to its original location.",
      multiple: true,
      atLeastOne: ["path", "database"],
    }),
    "target-path": Flags.string({
      summary: "directory to restore the paths into",
      description:
        "If omitted, each path is restored to its original location.",
      dependsOn: ["path"],
    }),
    "clear-target": Flags.boolean({
      summary: "delete existing files in the target directory first",
      description:
        "Without this flag, existing files in the target directory are kept, and overwritten where the backup contains a file with the same path.",
      dependsOn: ["path"],
    }),
    database: Flags.custom<DatabaseRestoreSpec>({
      parse: async (value) => parseDatabaseRestoreSpec(value),
      summary:
        "database dump to restore, as <dump>=<database> or <dump> (can be given multiple times)",
      description:
        "<dump> is the name of a database dump in the backup. <database> is the ID of the database to restore it into, or its name if the database belongs to the backup's project; it may be another database than the one the dump was taken from. If the dump is named after a database of the backup's project, you can omit =<database> to restore the dump into that database.",
      multiple: true,
      atLeastOne: ["path", "database"],
    })(),
    force: Flags.boolean({
      char: "f",
      summary: "do not ask for confirmation",
    }),
    ...waitFlags,
  };

  static examples = [
    {
      description:
        "Restore a directory to its original location and wait for the restore to complete",
      command:
        "<%= config.bin %> <%= command.id %> <backup-id> --path /html/wordpress/wp-content/uploads --wait",
    },
    {
      description: "Restore a database dump into a database",
      command:
        "<%= config.bin %> <%= command.id %> <backup-id> --database <dump>=mysql_abc123 --wait",
    },
    {
      description:
        "Restore a directory into another, empty directory without confirmation",
      command:
        "<%= config.bin %> <%= command.id %> <backup-id> --path /html/wordpress --target-path /html/wordpress-staging --clear-target --force",
    },
  ];

  protected async exec(): Promise<void> {
    const paths = this.flags.path ?? [];
    const databaseSpecs = this.flags.database ?? [];

    // The quiet and non-interactive process renderers confirm automatically,
    // which must not happen for an operation that overwrites data.
    if (
      !this.flags.force &&
      (this.flags.quiet || !isInteractiveOutput() || !isInteractiveInput())
    ) {
      throw new InteractiveInputRequiredError();
    }

    const p = makeProcessRenderer(this.flags, "Restoring a backup");
    const projectBackupId = await withBackupId(
      this.apiClient,
      Restore,
      this.flags,
      this.args,
      this.config,
    );

    const backup = await p.runStep("fetching backup", () =>
      getProjectBackup(this.apiClient, projectBackupId),
    );

    if (backup.restore?.phase === "running") {
      p.error(new Error("a restore of this backup is already running"));
      ux.exit(1);
    }

    const pathRestore: PathRestore | undefined =
      paths.length > 0
        ? {
            sourcePaths: paths,
            targetPath: this.flags["target-path"],
            clearTarget: this.flags["clear-target"],
          }
        : undefined;

    const databaseRestores =
      databaseSpecs.length > 0
        ? await this.resolveDatabaseRestores(
            p,
            projectBackupId,
            backup.projectId,
            databaseSpecs,
          )
        : [];

    if (!this.flags.force) {
      this.describeRestore(p, pathRestore, databaseSpecs, databaseRestores);

      const confirmed = await p.addConfirmation(
        `Restore backup ${projectBackupId}? This overwrites existing data.`,
      );
      if (!confirmed) {
        p.addInfo("The backup will not be restored.");
        await p.complete(<></>);
        ux.exit(1);
      }
    }

    const checkCompletion = makeRestoreCompletionCheck(backup.restore);

    await p.runStep("starting restore", async () => {
      const response = await this.apiClient.backup.requestProjectBackupRestore({
        projectBackupId,
        data: buildRestoreRequest(pathRestore, databaseRestores),
      });
      assertStatus(response, 204);
    });

    if (this.flags.wait) {
      await p.runStep("waiting for the restore to complete", () =>
        waitUntil(async () => {
          const current = await getProjectBackup(
            this.apiClient,
            projectBackupId,
          );
          return checkCompletion(current.restore) ? true : null;
        }, this.flags["wait-timeout"]),
      );

      await p.complete(
        <Success>
          The backup <Value>{projectBackupId}</Value> was restored.
        </Success>,
      );
      return;
    }

    await p.complete(
      <Success>
        The restore of backup <Value>{projectBackupId}</Value> has been started.
        Run "{this.config.bin} backup get {projectBackupId}" to see its
        progress.
      </Success>,
    );
  }

  private async resolveDatabaseRestores(
    p: ProcessRenderer,
    projectBackupId: string,
    projectId: string,
    specs: DatabaseRestoreSpec[],
  ): Promise<DatabaseRestore[]> {
    const dumps = await p.runStep("fetching database dumps", () =>
      listProjectBackupDatabaseDumps(this.apiClient, projectBackupId),
    );
    assertDumpsExist(specs, dumps);

    return await p.runStep("resolving target databases", async () => {
      const restores: DatabaseRestore[] = [];
      for (const spec of specs) {
        restores.push({
          dump: spec.dump,
          targetDatabaseId: await this.resolveTargetDatabaseId(projectId, spec),
        });
      }
      return restores;
    });
  }

  private async resolveTargetDatabaseId(
    projectId: string,
    spec: DatabaseRestoreSpec,
  ): Promise<string> {
    if (spec.target !== undefined) {
      return await resolveDatabaseId(this.apiClient, projectId, spec.target);
    }

    try {
      return await resolveDatabaseId(this.apiClient, projectId, spec.dump);
    } catch (err) {
      // Only replace the "no database found" error; keep API errors as they are.
      if (isAxiosError(err)) {
        throw err;
      }
      throw new Error(
        `the backup's project has no database named "${spec.dump}", so the target database for this dump cannot be determined; use --database ${spec.dump}=<database>`,
        { cause: err },
      );
    }
  }

  private describeRestore(
    p: ProcessRenderer,
    pathRestore: PathRestore | undefined,
    databaseSpecs: DatabaseRestoreSpec[],
    databaseRestores: DatabaseRestore[],
  ): void {
    if (pathRestore) {
      const target = pathRestore.targetPath
        ? `into ${pathRestore.targetPath}`
        : "to their original location";
      p.addInfo(`restore ${pathRestore.sourcePaths.join(", ")} ${target}`);

      if (pathRestore.clearTarget) {
        p.addInfo(
          `delete existing files in ${pathRestore.targetPath ?? "the original location"} before restoring`,
        );
      }
    }

    databaseRestores.forEach((restore, idx) => {
      const target = databaseSpecs[idx].target ?? restore.dump;
      const targetLabel =
        target === restore.targetDatabaseId
          ? target
          : `${target} (${restore.targetDatabaseId})`;
      p.addInfo(
        `restore database dump ${restore.dump} into database ${targetLabel}`,
      );
    });
  }

  protected render(): ReactNode {
    return true;
  }
}
