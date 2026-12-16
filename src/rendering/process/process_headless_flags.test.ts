import { describe, expect, it } from "@jest/globals";
import {
  HeadlessInteractionError,
  HeadlessProcessRenderer,
} from "./process_headless.js";

describe("HeadlessProcessRenderer prompt hints", () => {
  it("names the replacing flag", async () => {
    const renderer = new HeadlessProcessRenderer();

    await expect(
      renderer.addConfirmation("Continue?", "--force"),
    ).rejects.toThrow('Command needs confirmation: "Continue?"; pass --force');
    await expect(
      renderer.addInput("Password?", true, "--password"),
    ).rejects.toThrow('Command needs input: "Password?"; pass --password');
    await expect(
      renderer.addSelect(
        "Version?",
        [{ value: "8.0", label: "8.0" }],
        "--version",
      ),
    ).rejects.toThrow('Command needs a selection: "Version?"; pass --version');
  });

  it("says that no flag replaces the prompt", async () => {
    const renderer = new HeadlessProcessRenderer();

    const confirmationError = await renderer
      .addConfirmation("Continue?")
      .catch((err: unknown) => err);
    expect(confirmationError).toBeInstanceOf(HeadlessInteractionError);
    expect((confirmationError as Error).message).toBe(
      'Command needs confirmation: "Continue?"; no flag replaces this prompt',
    );

    await expect(renderer.addInput("Password?", true)).rejects.toThrow(
      'Command needs input: "Password?"; no flag replaces this prompt',
    );
    await expect(
      renderer.addSelect("Version?", [{ value: "8.0", label: "8.0" }]),
    ).rejects.toThrow(
      'Command needs a selection: "Version?"; no flag replaces this prompt',
    );
  });
});
