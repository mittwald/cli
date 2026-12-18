import { describe, expect, it, jest } from "@jest/globals";
import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import type { ProcessRenderer } from "../../../rendering/process/process.js";
import {
  describeDatabaseCleanupPlan,
  planDatabaseCleanup,
  uninstallWithDatabases,
} from "./uninstall.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type AppLinkedDatabase = MittwaldAPIV2.Components.Schemas.AppLinkedDatabase;

const primary: AppLinkedDatabase = {
  databaseId: "db-primary",
  kind: "mysql",
  purpose: "primary",
};
const custom: AppLinkedDatabase = {
  databaseId: "db-custom",
  kind: "mysql",
  purpose: "custom",
};
const cache: AppLinkedDatabase = {
  databaseId: "db-redis",
  kind: "redis",
  purpose: "cache",
};

function installation(
  id: string,
  linkedDatabases: AppLinkedDatabase[],
): AppInstallation {
  return {
    id,
    shortId: `a-${id}`,
    description: `App ${id}`,
    projectId: "p-1",
    linkedDatabases,
  } as AppInstallation;
}

const source = installation("source", [primary, custom, cache]);

describe("planDatabaseCleanup", () => {
  it("deletes MySQL databases and repurposes primary databases", () => {
    const plan = planDatabaseCleanup(source, [source], false);

    expect(plan.unlink.map((db) => db.databaseId)).toEqual([
      "db-primary",
      "db-custom",
      "db-redis",
    ]);
    expect(plan.repurpose.map((db) => db.databaseId)).toEqual(["db-primary"]);
    expect(plan.delete.map((db) => db.databaseId)).toEqual([
      "db-primary",
      "db-custom",
    ]);
    expect(plan.keep).toEqual([
      expect.objectContaining({ databaseId: "db-redis", reason: "redis" }),
    ]);
  });

  it("keeps all databases when requested", () => {
    const plan = planDatabaseCleanup(source, [], true);

    expect(plan.delete).toEqual([]);
    expect(plan.keep.map((db) => [db.databaseId, db.reason])).toEqual([
      ["db-primary", "requested"],
      ["db-custom", "requested"],
      ["db-redis", "redis"],
    ]);
  });

  it("keeps databases that are linked to another installation", () => {
    const other = installation("other", [custom]);
    const plan = planDatabaseCleanup(source, [source, other], false);

    expect(plan.delete.map((db) => db.databaseId)).toEqual(["db-primary"]);
    expect(plan.keep).toContainEqual(
      expect.objectContaining({ databaseId: "db-custom", reason: "shared" }),
    );
  });

  it("uses known database names in descriptions", () => {
    const plan = planDatabaseCleanup(installation("x", [primary]), [], false, {
      "db-primary": "mysql_abc",
    });

    expect(describeDatabaseCleanupPlan(plan)).toBe(
      "The following databases will be deleted: mysql_abc (db-primary).",
    );
  });
});

function mockProcess(): ProcessRenderer {
  return {
    runStep: async <T>(_: string, fn: (() => Promise<T>) | Promise<T>) =>
      fn instanceof Promise ? fn : fn(),
  } as unknown as ProcessRenderer;
}

function mockClient(failOn?: string) {
  const calls: string[] = [];
  const record = (name: string, status: number) =>
    jest.fn(async (req: Record<string, unknown>) => {
      const id =
        (req.databaseId as string | undefined) ??
        (req.mysqlDatabaseId as string | undefined) ??
        Object.keys(
          (req.data as { databases?: object } | undefined)?.databases ?? {},
        )[0] ??
        (req.appInstallationId as string);
      const call = `${name}:${id}`;
      calls.push(call);
      if (call === failOn) {
        throw new Error(`${call} failed`);
      }
      return { status, data: {} };
    });

  const apiClient = {
    app: {
      patchAppinstallation: record("repurpose", 204),
      unlinkDatabase: record("unlink", 204),
      uninstallAppinstallation: record("uninstall", 204),
    },
    database: {
      deleteMysqlDatabase: record("delete", 204),
    },
  } as unknown as MittwaldAPIV2Client;

  return { apiClient, calls };
}

describe("uninstallWithDatabases", () => {
  it("repurposes and unlinks databases before uninstalling, and deletes them afterwards", async () => {
    const { apiClient, calls } = mockClient();
    const plan = planDatabaseCleanup(source, [source], false);

    await uninstallWithDatabases(apiClient, mockProcess(), source, plan);

    expect(calls).toEqual([
      "repurpose:db-primary",
      "unlink:db-primary",
      "unlink:db-custom",
      "unlink:db-redis",
      "uninstall:source",
      "delete:db-primary",
      "delete:db-custom",
    ]);
  });

  it("sends the repurposing through the databases property", async () => {
    const { apiClient } = mockClient();
    const plan = planDatabaseCleanup(installation("x", [primary]), [], true);

    await uninstallWithDatabases(apiClient, mockProcess(), source, plan);

    expect(apiClient.app.patchAppinstallation).toHaveBeenCalledWith({
      appInstallationId: "source",
      data: { databases: { "db-primary": { purpose: "custom" } } },
    });
  });

  it("names the installation and databases that remain when uninstalling fails", async () => {
    const { apiClient, calls } = mockClient("uninstall:source");
    const plan = planDatabaseCleanup(source, [source], false);

    await expect(
      uninstallWithDatabases(apiClient, mockProcess(), source, plan),
    ).rejects.toThrow(
      'the app installation "App source" (a-source) and the databases db-primary, db-custom still exist',
    );
    expect(calls).not.toContain("delete:db-primary");
  });

  it("names only the databases that remain when deleting fails", async () => {
    const { apiClient } = mockClient("delete:db-custom");
    const plan = planDatabaseCleanup(source, [source], false);

    await expect(
      uninstallWithDatabases(apiClient, mockProcess(), source, plan),
    ).rejects.toThrow(/; the databases db-custom still exist/);
  });
});
