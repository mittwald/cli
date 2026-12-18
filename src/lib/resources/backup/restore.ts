import type { MittwaldAPIV2 } from "@mittwald/api-client";

type BackupProjectBackupRestore =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupRestore;
type BackupProjectBackupRestoreRequest =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupRestoreRequest;

/** A database restore as requested with the `--database` flag. */
export interface DatabaseRestoreSpec {
  /** Name of the database dump inside the backup. */
  dump: string;
  /**
   * ID or name of the database to restore the dump into; if omitted, the dump
   * is restored into the database it is named after.
   */
  target?: string;
}

/** A database restore with the ID of the target database. */
export interface DatabaseRestore {
  dump: string;
  targetDatabaseId: string;
}

export interface PathRestore {
  sourcePaths: string[];
  targetPath?: string;
  clearTarget: boolean;
}

/** Parses a value of the `--database` flag (`<dump>` or `<dump>=<database>`). */
export function parseDatabaseRestoreSpec(value: string): DatabaseRestoreSpec {
  const separatorIndex = value.indexOf("=");
  if (separatorIndex < 0) {
    if (value === "") {
      throw new Error("the --database flag requires a database dump name");
    }
    return { dump: value };
  }

  const dump = value.substring(0, separatorIndex);
  const target = value.substring(separatorIndex + 1);
  if (dump === "" || target === "") {
    throw new Error(
      `invalid value "${value}" for --database; expected <dump>=<database>`,
    );
  }

  return { dump, target };
}

/**
 * Ensures that all requested dumps exist in the backup, so that a typo fails
 * before the restore is started.
 */
export function assertDumpsExist(
  specs: DatabaseRestoreSpec[],
  availableDumps: string[],
): void {
  const missing = specs
    .map((s) => s.dump)
    .filter((dump) => !availableDumps.includes(dump));

  if (missing.length === 0) {
    return;
  }

  const available =
    availableDumps.length > 0
      ? `available dumps: ${availableDumps.join(", ")}`
      : "the backup contains no database dumps";

  throw new Error(
    `the backup contains no database dump named ${missing
      .map((d) => `"${d}"`)
      .join(", ")}; ${available}`,
  );
}

export function buildRestoreRequest(
  pathRestore: PathRestore | undefined,
  databaseRestores: DatabaseRestore[],
): BackupProjectBackupRestoreRequest {
  const request: BackupProjectBackupRestoreRequest = {};

  if (pathRestore) {
    const [firstPath, ...otherPaths] = pathRestore.sourcePaths;
    if (firstPath === undefined) {
      throw new Error("at least one path to restore is required");
    }

    request.pathRestore = {
      sourcePaths: [firstPath, ...otherPaths],
      targetRestorePath: pathRestore.targetPath,
      clearTargetPath: pathRestore.clearTarget,
    };
  }

  const [firstDatabase, ...otherDatabases] = databaseRestores.map((r) => ({
    databaseBackupDump: r.dump,
    targetDatabaseId: r.targetDatabaseId,
  }));
  if (firstDatabase) {
    request.databaseRestores = [firstDatabase, ...otherDatabases];
  }

  return request;
}

function describeRestore(restore: BackupProjectBackupRestore): string {
  const paths = restore.pathRestore
    ? {
        sourcePaths: [...restore.pathRestore.sourcePaths].sort(),
        targetRestorePath: restore.pathRestore.targetRestorePath,
        clearTargetPath: restore.pathRestore.clearTargetPath,
      }
    : undefined;
  const databases = (restore.databaseRestores ?? [])
    .map((r) => `${r.databaseBackupDump}=${r.targetDatabaseId}`)
    .sort();

  return JSON.stringify({ paths, databases });
}

/**
 * Builds a function that tells whether a restore that was started after
 * observing `previousRestore` has completed.
 *
 * The API reports only the latest restore of a backup, as `restore` with a
 * `phase` of "running" or "completed". Directly after starting a restore, the
 * backup may still report a previous restore that has completed, so a
 * "completed" phase alone does not prove that the new restore has finished. A
 * "completed" restore counts as the new one if one of the following holds:
 *
 * - The restore was seen running since it was started,
 * - The backup had no restore before, or
 * - The reported restore differs from the previous one.
 *
 * If a backup is restored in the same way twice, the last condition cannot tell
 * the restores apart; then the function waits until it has seen the new restore
 * running.
 *
 * The returned function keeps state, so call it with every polled restore.
 */
export function makeRestoreCompletionCheck(
  previousRestore: BackupProjectBackupRestore | undefined,
): (current: BackupProjectBackupRestore | undefined) => boolean {
  const previousDescription = previousRestore
    ? describeRestore(previousRestore)
    : undefined;
  let seenRunning = false;

  return (current) => {
    if (!current) {
      return false;
    }

    if (current.phase !== "completed") {
      seenRunning = true;
      return false;
    }

    return (
      seenRunning ||
      previousDescription === undefined ||
      describeRestore(current) !== previousDescription
    );
  };
}
