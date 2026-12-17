import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { phpInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallPhp extends ExecRenderBaseCommand<
  typeof InstallPhp,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = phpInstaller.description;
  static flags = phpInstaller.flags;
  static examples = [
    {
      description: "Create a PHP app pinned to the latest PHP 8.3 release",
      command:
        "<%= config.bin %> <%= command.id %> --document-root /public --set php=~8.3",
    },
  ];

  protected async exec() {
    return phpInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${phpInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return phpInstaller.render(result, this.flags);
  }
}
