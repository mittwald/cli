import * as fs from "fs";
import * as cp from "child_process";
import tempfile from "tempfile";
import { HeadlessInteractionError } from "../../rendering/process/process_headless.js";

/** Access to resources on the host that runs the CLI. */
export interface HostAccess {
  env(name: string, replacedBy: string): string | undefined;
  readFile(path: string, replacedBy: string): Promise<string>;
  readStdin(replacedBy: string): Promise<string>;
  openEditor(editor: string, replacedBy: string): Promise<string | undefined>;
}

export const cliHostAccess: HostAccess = {
  env(name) {
    return process.env[name];
  },

  async readFile(path) {
    return fs.promises.readFile(path, "utf-8");
  },

  async readStdin() {
    return fs.readFileSync(process.stdin.fd, "utf-8");
  },

  async openEditor(editor) {
    const tmp = tempfile({ extension: ".md" });

    try {
      let args = [tmp];

      if (editor === "vim") {
        args = ["-c", "syntax on", "-c", "set filetype=markdown", ...args];
      }

      cp.spawnSync(editor, args, {
        stdio: "inherit",
      });

      return fs.readFileSync(tmp, "utf-8");
    } finally {
      fs.unlinkSync(tmp);
    }
  },
};

export const headlessHostAccess: HostAccess = {
  env(name, replacedBy) {
    throw new HeadlessInteractionError(
      `Command needs environment variable ${name} of the host; pass ${replacedBy} instead`,
    );
  },

  async readFile(path, replacedBy) {
    throw new HeadlessInteractionError(
      `Command needs file ${path} of the host; pass ${replacedBy} instead`,
    );
  },

  async readStdin(replacedBy) {
    throw new HeadlessInteractionError(
      `Command needs the standard input of the host; pass ${replacedBy} instead`,
    );
  },

  async openEditor(_editor, replacedBy) {
    throw new HeadlessInteractionError(
      `Command needs an editor on the host; pass ${replacedBy} instead`,
    );
  },
};
