import tempfile from "tempfile";
import fs from "fs";
import cp from "child_process";
import { isInteractiveInput } from "../../rendering/lib/terminal.js";

/**
 * Whether output should be shown in a pager: only when the user can interact
 * with it, and has not turned it off with the `--no-pager` flag.
 *
 * @param noPager The value of the `--no-pager` flag
 */
export function shouldUsePager(noPager: boolean): boolean {
  return isInteractiveInput() && !noPager;
}

/**
 * Prints the given content to a pager, such as `less`. This function respects
 * the `PAGER` environment variable.
 *
 * @param content
 */
export function printToPager(content: string): void {
  const t = tempfile();

  try {
    fs.writeFileSync(t, content, { encoding: "utf8" });
    cp.spawnSync(process.env.PAGER || "less", [t], {
      stdio: "inherit",
    });
  } finally {
    fs.unlinkSync(t);
  }
}
