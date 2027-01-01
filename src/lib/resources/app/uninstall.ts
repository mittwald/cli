import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import assertSuccess from "../../apiutil/assert_success.js";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { describeInstallation, listAppInstallations } from "./staging.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type AppLinkedDatabase = MittwaldAPIV2.Components.Schemas.AppLinkedDatabase;

export interface PlannedDatabase {
  databaseId: string;
  kind: AppLinkedDatabase["kind"];
  purpose: AppLinkedDatabase["purpose"];
  /** The database's name, if known (only looked up for MySQL databases). */
  name?: string;
}

export interface KeptDatabase extends PlannedDatabase {
  reason: "requested" | "shared" | "redis";
}

/**
 * What happens to the databases linked to an app installation when it is
 * uninstalled with {@link uninstallWithDatabases}.
 */
export interface DatabaseCleanupPlan {
  /** Databases that must be unlinked before uninstalling, so they are kept. */
  unlink: PlannedDatabase[];
  /** MySQL databases that the API deletes together with the installation. */
  delete: PlannedDatabase[];
  /** Databases that are kept. */
  keep: KeptDatabase[];
}

export function describeDatabase(db: PlannedDatabase): string {
  return db.name ? `${db.name} (${db.databaseId})` : db.databaseId;
}

/**
 * Decides what happens to the databases linked to an app installation that is
 * about to be uninstalled. MySQL databases are deleted, unless they should be
 * kept or are also linked to another app installation. Redis databases are only
 * unlinked.
 *
 * Primary databases cannot be unlinked. They are only kept if they are also
 * linked to another app installation; otherwise, this function throws an error
 * if they should be kept.
 */
export function planDatabaseCleanup(
  installation: Pick<AppInstallation, "id" | "linkedDatabases">,
  otherInstallations: Pick<AppInstallation, "id" | "linkedDatabases">[],
  keepDatabases: boolean,
  databaseNames: Record<string, string> = {},
): DatabaseCleanupPlan {
  const plan: DatabaseCleanupPlan = {
    unlink: [],
    delete: [],
    keep: [],
  };

  const isShared = (databaseId: string) =>
    otherInstallations.some(
      (other) =>
        other.id !== installation.id &&
        other.linkedDatabases.some((db) => db.databaseId === databaseId),
    );

  for (const linked of installation.linkedDatabases) {
    const db: PlannedDatabase = {
      databaseId: linked.databaseId,
      kind: linked.kind,
      purpose: linked.purpose,
      name: databaseNames[linked.databaseId],
    };

    const shared = isShared(db.databaseId);
    if (db.kind !== "mysql") {
      plan.keep.push({ ...db, reason: "redis" });
    } else if (shared) {
      plan.keep.push({ ...db, reason: "shared" });
    } else if (keepDatabases) {
      plan.keep.push({ ...db, reason: "requested" });
    } else {
      plan.delete.push(db);
      continue;
    }

    if (db.purpose !== "primary") {
      plan.unlink.push(db);
    } else if (!shared) {
      throw new Error(
        `The primary database ${describeDatabase(db)} cannot be kept, because it is deleted together with its app installation. Keep the app installation, or back up the database first.`,
      );
    }
  }

  return plan;
}

/**
 * Looks up the data needed for {@link planDatabaseCleanup}: the other app
 * installations of the project (to find shared databases) and the names of the
 * project's MySQL databases.
 */
export async function buildDatabaseCleanupPlan(
  apiClient: MittwaldAPIV2Client,
  installation: AppInstallation,
  keepDatabases: boolean,
): Promise<DatabaseCleanupPlan> {
  if (installation.linkedDatabases.length === 0) {
    return planDatabaseCleanup(installation, [], keepDatabases);
  }

  const [installations, mysqlDatabases] = await Promise.all([
    listAppInstallations(apiClient, installation.projectId),
    apiClient.database.listMysqlDatabases({
      projectId: installation.projectId,
    }),
  ]);
  assertStatus(mysqlDatabases, 200);

  const names = Object.fromEntries(
    mysqlDatabases.data.map((db) => [db.id, db.name]),
  );

  return planDatabaseCleanup(installation, installations, keepDatabases, names);
}

export function describeDatabaseCleanupPlan(plan: DatabaseCleanupPlan): string {
  const parts: string[] = [];
  if (plan.delete.length > 0) {
    parts.push(
      `The following databases will be deleted: ${plan.delete.map(describeDatabase).join(", ")}.`,
    );
  }

  const kept = (reason: KeptDatabase["reason"]) =>
    plan.keep.filter((db) => db.reason === reason).map(describeDatabase);

  if (kept("requested").length > 0) {
    parts.push(
      `The following databases will be unlinked, but kept: ${kept("requested").join(", ")}.`,
    );
  }
  if (kept("shared").length > 0) {
    parts.push(
      `The following databases are also linked to another app installation and will be kept: ${kept("shared").join(", ")}.`,
    );
  }
  if (kept("redis").length > 0) {
    parts.push(
      `The following Redis databases will be unlinked, but kept: ${kept("redis").join(", ")}.`,
    );
  }

  return parts.join(" ");
}

/**
 * Uninstalls an app installation, together with the databases linked to it.
 *
 * The API deletes the MySQL databases that are linked to an app installation
 * when it is uninstalled, except for those that are also linked to another app
 * installation. So only databases that should be kept are unlinked beforehand.
 *
 * If a step fails, the error names the installation, which still exists then.
 */
export async function uninstallWithDatabases(
  apiClient: MittwaldAPIV2Client,
  p: ProcessRenderer,
  installation: AppInstallation,
  plan: DatabaseCleanupPlan,
): Promise<void> {
  const appInstallationId = installation.id;

  try {
    for (const db of plan.unlink) {
      await p.runStep(
        `unlinking database ${describeDatabase(db)}`,
        async () => {
          const response = await apiClient.app.unlinkDatabase({
            appInstallationId,
            databaseId: db.databaseId,
          });
          assertSuccess(response);
        },
      );
    }

    await p.runStep(
      `uninstalling ${describeInstallation(installation)}`,
      async () => {
        const response = await apiClient.app.uninstallAppinstallation({
          appInstallationId,
        });
        assertStatus(response, 204);
      },
    );
  } catch (err) {
    throw new Error(
      `Uninstalling ${describeInstallation(installation)} failed; it still exists and must be removed manually.`,
      { cause: err },
    );
  }
}
