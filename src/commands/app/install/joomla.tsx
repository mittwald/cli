import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { joomlaInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallJoomla extends ExecRenderBaseCommand<
  typeof InstallJoomla,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = joomlaInstaller.description;
  static flags = joomlaInstaller.flags;

  protected async exec() {
    return joomlaInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${joomlaInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return joomlaInstaller.render(result, this.flags);
  }
}
