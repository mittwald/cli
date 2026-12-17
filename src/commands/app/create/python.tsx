import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { pythonInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallPython extends ExecRenderBaseCommand<
  typeof InstallPython,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = pythonInstaller.description;
  static flags = pythonInstaller.flags;
  static examples = [
    {
      description: "Create a Python app pinned to the latest 3.11 release",
      command: "<%= config.bin %> <%= command.id %> --set python=~3.11",
    },
  ];

  protected async exec() {
    return pythonInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${pythonInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return pythonInstaller.render(result, this.flags);
  }
}
