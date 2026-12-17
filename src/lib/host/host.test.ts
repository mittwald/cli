import { describe, expect, it } from "@jest/globals";
import { HeadlessInteractionError } from "../../rendering/process/process_headless.js";
import { headlessHostAccess } from "./host.js";

describe("headlessHostAccess", () => {
  it("rejects environment access and names the replacement", () => {
    let error: unknown;
    try {
      headlessHostAccess.env("FOO", "--env FOO=<value>");
    } catch (thrown: unknown) {
      error = thrown;
    }

    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toBe(
      "Command needs environment variable FOO of the host; pass --env FOO=<value> instead",
    );
  });

  it("rejects file reads and names the replacement", async () => {
    await expect(
      headlessHostAccess.readFile(".env", "--env KEY=VALUE"),
    ).rejects.toThrow(HeadlessInteractionError);
    await expect(
      headlessHostAccess.readFile(".env", "--env KEY=VALUE"),
    ).rejects.toThrow(
      "Command needs file .env of the host; pass --env KEY=VALUE instead",
    );
  });

  it("rejects reading the standard input and names the replacement", async () => {
    await expect(headlessHostAccess.readStdin("--message")).rejects.toThrow(
      "Command needs the standard input of the host; pass --message instead",
    );
  });

  it("rejects opening an editor and names the replacement", async () => {
    await expect(
      headlessHostAccess.openEditor("vim", "--message"),
    ).rejects.toThrow(HeadlessInteractionError);
    await expect(
      headlessHostAccess.openEditor("vim", "--message"),
    ).rejects.toThrow(
      "Command needs an editor on the host; pass --message instead",
    );
  });
});
