import { describe, expect, it } from "@jest/globals";
import { isCopyComplete } from "./copy.js";
import { MittwaldAPIV2 } from "@mittwald/api-client";

type Database = MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;
type DatabaseStatus = MittwaldAPIV2.Components.Schemas.DatabaseDatabaseStatus;

const createdAt = "2024-01-01T00:00:00Z";

function database(overrides: {
  status: DatabaseStatus;
  statusSetAt: string;
  isReady?: boolean;
}): Database {
  return {
    id: "83e0cb85-dcf7-4968-8646-87a63980ae91",
    name: "mysql_copy",
    description: "Copy",
    projectId: "p1",
    isReady: overrides.status === "ready",
    isShared: false,
    hostname: "h",
    externalHostname: "eh",
    createdAt,
    updatedAt: createdAt,
    storageUsageInBytes: 0,
    storageUsageInBytesSetAt: createdAt,
    version: "8.4",
    characterSettings: {
      characterSet: "utf8mb4",
      collation: "utf8mb4_unicode_ci",
    },
    ...overrides,
  };
}

describe("isCopyComplete", () => {
  it("is not complete while the status is the one set when the database was created", () => {
    // A status set at creation time may describe the desired state of the new
    // database, before any data has been copied into it.
    const fresh = database({ status: "ready", statusSetAt: createdAt });

    expect(isCopyComplete(fresh)).toBe(false);
  });

  it.each<DatabaseStatus>(["pending", "importing", "migrating", "error"])(
    "is not complete while the database is %s",
    (status) => {
      const copying = database({
        status,
        statusSetAt: "2024-01-01T00:00:05Z",
      });

      expect(isCopyComplete(copying)).toBe(false);
    },
  );

  it("is not complete while the database is not ready yet", () => {
    const notReady = database({
      status: "ready",
      statusSetAt: "2024-01-01T00:00:05Z",
      isReady: false,
    });

    expect(isCopyComplete(notReady)).toBe(false);
  });

  it("is not complete while the status has not been set yet", () => {
    const unset = database({ status: "ready", statusSetAt: "" });

    expect(isCopyComplete(unset)).toBe(false);
  });

  it("is complete once the database became ready after it was created", () => {
    const copied = database({
      status: "ready",
      statusSetAt: "2024-01-01T00:00:05Z",
    });

    expect(isCopyComplete(copied)).toBe(true);
  });

  it("compares the timestamps by time, not by their string representation", () => {
    const copied = database({
      status: "ready",
      statusSetAt: "2024-01-01T01:00:05+01:00",
    });

    expect(isCopyComplete(copied)).toBe(true);
  });
});
