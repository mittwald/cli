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
  it("deletes MySQL databases and unlinks Redis databases", () => {
    const plan = planDatabaseCleanup(source, [source], false);

    expect(plan.unlink.map((db) => db.databaseId)).toEqual(["db-redis"]);
    expect(plan.delete.map((db) => db.databaseId)).toEqual([
      "db-primary",
      "db-custom",
    ]);
    expect(plan.keep).toEqual([
      expect.objectContaining({ databaseId: "db-redis", reason: "redis" }),
    ]);
  });

  it("keeps all databases when requested", () => {
    const plan = planDatabaseCleanup(
      installation("x", [custom, cache]),
      [],
      true,
    );

    expect(plan.delete).toEqual([]);
    expect(plan.unlink.map((db) => db.databaseId)).toEqual([
      "db-custom",
      "db-redis",
    ]);
    expect(plan.keep.map((db) => [db.databaseId, db.reason])).toEqual([
      ["db-custom", "requested"],
      ["db-redis", "redis"],
    ]);
  });

  it("refuses to keep a primary database", () => {
    expect(() => planDatabaseCleanup(source, [source], true)).toThrow(
      "The primary database db-primary cannot be kept",
    );
  });

  it("keeps databases that are linked to another installation", () => {
    const other = installation("other", [custom]);
    const plan = planDatabaseCleanup(source, [source, other], false);

    expect(plan.delete.map((db) => db.databaseId)).toEqual(["db-primary"]);
    expect(plan.unlink).toContainEqual(
      expect.objectContaining({ databaseId: "db-custom" }),
    );
    expect(plan.keep).toContainEqual(
      expect.objectContaining({ databaseId: "db-custom", reason: "shared" }),
    );
  });

  it.each([false, true])(
    "leaves a shared primary database linked (keepDatabases: %s)",
    (keepDatabases) => {
      const other = installation("other", [primary]);
      const plan = planDatabaseCleanup(
        installation("x", [primary]),
        [other],
        keepDatabases,
      );

      expect(plan.delete).toEqual([]);
      expect(plan.unlink).toEqual([]);
      expect(plan.keep).toEqual([
        expect.objectContaining({ databaseId: "db-primary", reason: "shared" }),
      ]);
    },
  );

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
  const record = (name: string) =>
    jest.fn(async (req: { appInstallationId: string; databaseId?: string }) => {
      const call = `${name}:${req.databaseId ?? req.appInstallationId}`;
      calls.push(call);
      if (call === failOn) {
        throw new Error(`${call} failed`);
      }
      return { status: 204, data: {} };
    });

  const apiClient = {
    app: {
      unlinkDatabase: record("unlink"),
      uninstallAppinstallation: record("uninstall"),
    },
  } as unknown as MittwaldAPIV2Client;

  return { apiClient, calls };
}

describe("uninstallWithDatabases", () => {
  it("unlinks only the databases to keep, and leaves deleting the others to the API", async () => {
    const { apiClient, calls } = mockClient();
    const plan = planDatabaseCleanup(source, [source], false);

    await uninstallWithDatabases(apiClient, mockProcess(), source, plan);

    expect(calls).toEqual(["unlink:db-redis", "uninstall:source"]);
  });

  it("does not uninstall the installation when unlinking fails", async () => {
    const { apiClient, calls } = mockClient("unlink:db-redis");
    const plan = planDatabaseCleanup(source, [source], false);

    await expect(
      uninstallWithDatabases(apiClient, mockProcess(), source, plan),
    ).rejects.toThrow('"App source" (a-source) failed; it still exists');
    expect(calls).toEqual(["unlink:db-redis"]);
  });
});
