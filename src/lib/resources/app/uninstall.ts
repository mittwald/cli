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
  /** Every linked database; all of them are unlinked before uninstalling. */
  unlink: PlannedDatabase[];
  /** Primary databases, which must be repurposed before they can be unlinked. */
  repurpose: PlannedDatabase[];
  /** MySQL databases that are deleted after uninstalling. */
  delete: PlannedDatabase[];
  /** Databases that are unlinked, but kept. */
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
 */
export function planDatabaseCleanup(
  installation: Pick<AppInstallation, "id" | "linkedDatabases">,
  otherInstallations: Pick<AppInstallation, "id" | "linkedDatabases">[],
  keepDatabases: boolean,
  databaseNames: Record<string, string> = {},
): DatabaseCleanupPlan {
  const plan: DatabaseCleanupPlan = {
    unlink: [],
    repurpose: [],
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

    plan.unlink.push(db);
    if (db.purpose === "primary") {
      plan.repurpose.push(db);
    }

    if (db.kind !== "mysql") {
      plan.keep.push({ ...db, reason: "redis" });
    } else if (keepDatabases) {
      plan.keep.push({ ...db, reason: "requested" });
    } else if (isShared(db.databaseId)) {
      plan.keep.push({ ...db, reason: "shared" });
    } else {
      plan.delete.push(db);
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
 * The API refuses to uninstall an app installation that has a linked primary
 * database, and a primary database cannot be unlinked directly. So primary
 * databases are repurposed to "custom" first (through the `databases` property
 * of the installation's PATCH endpoint), then all databases are unlinked, the
 * installation is uninstalled, and finally the planned MySQL databases are
 * deleted.
 *
 * If a step fails, the error names what has not been removed.
 */
export async function uninstallWithDatabases(
  apiClient: MittwaldAPIV2Client,
  p: ProcessRenderer,
  installation: AppInstallation,
  plan: DatabaseCleanupPlan,
): Promise<void> {
  const appInstallationId = installation.id;
  let uninstalled = false;
  const remaining = new Set(plan.delete.map((db) => db.databaseId));

  try {
    for (const db of plan.repurpose) {
      await p.runStep(
        `repurposing primary database ${describeDatabase(db)}`,
        async () => {
          const response = await apiClient.app.patchAppinstallation({
            appInstallationId,
            data: { databases: { [db.databaseId]: { purpose: "custom" } } },
          });
          assertSuccess(response);
        },
      );
    }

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
    uninstalled = true;

    for (const db of plan.delete) {
      await p.runStep(`deleting database ${describeDatabase(db)}`, async () => {
        const response = await apiClient.database.deleteMysqlDatabase({
          mysqlDatabaseId: db.databaseId,
        });
        assertStatus(response, 204);
      });
      remaining.delete(db.databaseId);
    }
  } catch (err) {
    const leftovers: string[] = [];
    if (!uninstalled) {
      leftovers.push(
        `the app installation ${describeInstallation(installation)}`,
      );
    }
    const remainingDatabases = plan.delete.filter((db) =>
      remaining.has(db.databaseId),
    );
    if (remainingDatabases.length > 0) {
      leftovers.push(
        `the databases ${remainingDatabases.map(describeDatabase).join(", ")}`,
      );
    }

    throw new Error(
      `Uninstalling ${describeInstallation(installation)} failed; ${leftovers.join(" and ")} still exist and must be removed manually.`,
      { cause: err },
    );
  }
}
