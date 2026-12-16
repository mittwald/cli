import { describe, expect, it } from "@jest/globals";
import {
  HeadlessInteractionError,
  HeadlessProcessRenderer,
} from "./process_headless.js";

describe("HeadlessProcessRenderer", () => {
  it("rejects selections with HeadlessInteractionError", async () => {
    const renderer = new HeadlessProcessRenderer();

    const error = await renderer
      .addSelect<string>("Choose an option")
      .catch((err: unknown) => err);

    expect(renderer).toBeInstanceOf(HeadlessProcessRenderer);
    expect(error).toBeInstanceOf(HeadlessInteractionError);
    expect((error as Error).message).toContain("Choose an option");
  });

  it("throws an Error with the given message from error()", () => {
    const renderer = new HeadlessProcessRenderer();

    expect(() => renderer.error("x")).toThrow(Error);
    expect(() => renderer.error("x")).toThrow("x");
  });
});
