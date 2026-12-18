import { describe, expect, it } from "@jest/globals";
import { SilentProcessRenderer } from "./process_quiet.js";
import { ConfirmationUnavailableError } from "./process.js";

describe("SilentProcessRenderer", () => {
  it("confirms automatically", async () => {
    const renderer = new SilentProcessRenderer();

    await expect(renderer.addConfirmation("delete it")).resolves.toBe(true);
  });

  it("fails for required confirmations, which it cannot ask for", async () => {
    const renderer = new SilentProcessRenderer();

    await expect(
      renderer.addConfirmation("delete it", { required: true }),
    ).rejects.toBeInstanceOf(ConfirmationUnavailableError);
  });
});
