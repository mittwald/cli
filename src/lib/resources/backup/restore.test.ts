import { describe, expect, it } from "@jest/globals";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import {
  assertDumpsExist,
  buildRestoreRequest,
  makeRestoreCompletionCheck,
  parseDatabaseRestoreSpec,
} from "./restore.js";

type Restore = MittwaldAPIV2.Components.Schemas.BackupProjectBackupRestore;

describe("parseDatabaseRestoreSpec", () => {
  it("parses a dump and a target", () => {
    expect(parseDatabaseRestoreSpec("mysql_abc123=mysql_def456")).toEqual({
      dump: "mysql_abc123",
      target: "mysql_def456",
    });
  });

  it("parses a dump without a target", () => {
    expect(parseDatabaseRestoreSpec("mysql_abc123")).toEqual({
      dump: "mysql_abc123",
    });
  });

  it.each(["=mysql_abc123", "mysql_abc123=", "=", ""])(
    "rejects %p",
    (value) => {
      expect(() => parseDatabaseRestoreSpec(value)).toThrow();
    },
  );
});

describe("assertDumpsExist", () => {
  it("accepts dumps that exist in the backup", () => {
    expect(() =>
      assertDumpsExist([{ dump: "a" }, { dump: "b", target: "x" }], ["a", "b"]),
    ).not.toThrow();
  });

  it("rejects missing dumps and lists the available ones", () => {
    expect(() => assertDumpsExist([{ dump: "c" }], ["a", "b"])).toThrow(
      /"c".*available dumps: a, b/,
    );
  });

  it("reports a backup without dumps", () => {
    expect(() => assertDumpsExist([{ dump: "c" }], [])).toThrow(
      /contains no database dumps/,
    );
  });
});

describe("buildRestoreRequest", () => {
  it("builds a path restore", () => {
    expect(
      buildRestoreRequest(
        {
          sourcePaths: ["/html/a", "/html/b"],
          targetPath: "/html/target",
          clearTarget: true,
        },
        [],
      ),
    ).toEqual({
      pathRestore: {
        sourcePaths: ["/html/a", "/html/b"],
        targetRestorePath: "/html/target",
        clearTargetPath: true,
      },
    });
  });

  it("builds database restores", () => {
    expect(
      buildRestoreRequest(undefined, [
        { dump: "mysql_abc123", targetDatabaseId: "db-1" },
        { dump: "mysql_def456", targetDatabaseId: "db-2" },
      ]),
    ).toEqual({
      databaseRestores: [
        { databaseBackupDump: "mysql_abc123", targetDatabaseId: "db-1" },
        { databaseBackupDump: "mysql_def456", targetDatabaseId: "db-2" },
      ],
    });
  });

  it("combines path and database restores", () => {
    const request = buildRestoreRequest(
      { sourcePaths: ["/html"], clearTarget: false },
      [{ dump: "mysql_abc123", targetDatabaseId: "db-1" }],
    );

    expect(request.pathRestore?.sourcePaths).toEqual(["/html"]);
    expect(request.databaseRestores).toHaveLength(1);
  });

  it("rejects a path restore without paths", () => {
    expect(() =>
      buildRestoreRequest({ sourcePaths: [], clearTarget: false }, []),
    ).toThrow();
  });
});

describe("makeRestoreCompletionCheck", () => {
  const pathRestore = (
    phase: Restore["phase"],
    sourcePaths = ["/html/wordpress"],
  ): Restore => ({
    phase,
    pathRestore: {
      sourcePaths,
      clearTargetPath: false,
      determinedTargetPath: "/html/wordpress",
    },
  });

  it("waits while the backup reports no restore", () => {
    const check = makeRestoreCompletionCheck(undefined);

    expect(check(undefined)).toBe(false);
  });

  it("completes once the restore has run and completed", () => {
    const check = makeRestoreCompletionCheck(undefined);

    expect(check(pathRestore("running"))).toBe(false);
    expect(check(pathRestore("completed"))).toBe(true);
  });

  it("completes for a completed restore if the backup had no restore before", () => {
    const check = makeRestoreCompletionCheck(undefined);

    expect(check(pathRestore("completed"))).toBe(true);
  });

  // The API keeps reporting the previous restore for a moment after a new one
  // was started; that must not count as the new restore having completed.
  it("does not complete for a previous, different restore that is still reported", () => {
    const previous = pathRestore("completed", ["/html/other"]);
    const check = makeRestoreCompletionCheck(previous);

    expect(check(previous)).toBe(false);
    expect(check(pathRestore("running"))).toBe(false);
    expect(check(pathRestore("completed"))).toBe(true);
  });

  it("completes for a completed restore that differs from the previous one", () => {
    const check = makeRestoreCompletionCheck(
      pathRestore("completed", ["/html/other"]),
    );

    expect(check(pathRestore("completed"))).toBe(true);
  });

  it("waits for an identical restore until it has been seen running", () => {
    const previous = pathRestore("completed");
    const check = makeRestoreCompletionCheck(previous);

    expect(check(pathRestore("completed"))).toBe(false);
    expect(check(pathRestore("running"))).toBe(false);
    expect(check(pathRestore("completed"))).toBe(true);
  });

  it("compares database restores regardless of their order", () => {
    const previous: Restore = {
      phase: "completed",
      databaseRestores: [
        { databaseBackupDump: "a", targetDatabaseId: "1" },
        { databaseBackupDump: "b", targetDatabaseId: "2" },
      ],
    };
    const check = makeRestoreCompletionCheck(previous);

    expect(
      check({
        phase: "completed",
        databaseRestores: [
          { databaseBackupDump: "b", targetDatabaseId: "2" },
          { databaseBackupDump: "a", targetDatabaseId: "1" },
        ],
      }),
    ).toBe(false);
    expect(
      check({
        phase: "completed",
        databaseRestores: [{ databaseBackupDump: "a", targetDatabaseId: "3" }],
      }),
    ).toBe(true);
  });
});
