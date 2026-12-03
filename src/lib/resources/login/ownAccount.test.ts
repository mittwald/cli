import { describe, expect, it } from "@jest/globals";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import { AxiosError, AxiosHeaders } from "@mittwald/api-client-commons";
import { getOwnAccount } from "./ownAccount.js";
import InvalidTokenError from "../../error/InvalidTokenError.js";

function clientWithGetUser(getUser: () => Promise<unknown>) {
  return { user: { getUser } } as unknown as MittwaldAPIV2Client;
}

function axiosErrorWithStatus(status: number) {
  return new AxiosError("request failed", undefined, undefined, undefined, {
    status,
    statusText: "",
    data: { type: "Unauthenticated", message: "unauthenticated" },
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

describe("getOwnAccount", () => {
  it("returns the account", async () => {
    const client = clientWithGetUser(async () => ({
      status: 200,
      data: { userId: "user-id" },
    }));

    await expect(getOwnAccount(client)).resolves.toEqual({
      userId: "user-id",
    });
  });

  it("throws an InvalidTokenError if the API rejects the token", async () => {
    const client = clientWithGetUser(async () => {
      throw axiosErrorWithStatus(401);
    });

    await expect(getOwnAccount(client)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it("throws an InvalidTokenError if the API responds with a 401", async () => {
    const client = clientWithGetUser(async () => ({
      status: 401,
      data: { type: "Unauthenticated", message: "unauthenticated" },
    }));

    await expect(getOwnAccount(client)).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it("passes on other API errors", async () => {
    const err = axiosErrorWithStatus(500);
    const client = clientWithGetUser(async () => {
      throw err;
    });

    await expect(getOwnAccount(client)).rejects.toBe(err);
  });
});
