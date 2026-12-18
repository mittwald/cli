import { describe, expect, it, jest } from "@jest/globals";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { buildProjectBackupUpdate, updateProjectBackup } from "./update.js";

describe("buildProjectBackupUpdate", () => {
  const expires = new Date("2027-03-18T12:00:00.000Z");

  it("includes both description and expiration time", () => {
    expect(
      buildProjectBackupUpdate({ description: "before update", expires }),
    ).toEqual({
      description: "before update",
      expirationTime: "2027-03-18T12:00:00.000Z",
    });
  });

  it("includes only the description", () => {
    expect(buildProjectBackupUpdate({ description: "before update" })).toEqual({
      description: "before update",
    });
  });

  it("includes only the expiration time", () => {
    expect(buildProjectBackupUpdate({ expires })).toEqual({
      expirationTime: "2027-03-18T12:00:00.000Z",
    });
  });

  it("keeps an empty description", () => {
    expect(buildProjectBackupUpdate({ description: "" })).toEqual({
      description: "",
    });
  });
});

describe("updateProjectBackup", () => {
  function mockClient(status: number) {
    const update = jest.fn(async (request: unknown) => {
      void request;
      return { status, data: {}, headers: {} };
    });
    const client = {
      backup: { updateProjectBackup: update },
    } as unknown as MittwaldAPIV2Client;
    return { client, update };
  }

  it("sends the changed properties to the API", async () => {
    const { client, update } = mockClient(204);

    await updateProjectBackup(client, "backup-id", { description: "label" });

    expect(update).toHaveBeenCalledWith({
      projectBackupId: "backup-id",
      data: { description: "label" },
    });
  });

  it("throws when the API rejects the update", async () => {
    const { client } = mockClient(400);

    await expect(
      updateProjectBackup(client, "backup-id", { description: "label" }),
    ).rejects.toThrow();
  });
});
