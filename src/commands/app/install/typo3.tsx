import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { typo3Installer } from "../../../lib/resources/app/installers.js";

export default class InstallTYPO3 extends ExecRenderBaseCommand<
  typeof InstallTYPO3,
  AppInstallationResult
> {
  static description = typo3Installer.description;
  static flags = typo3Installer.flags;

  protected async exec() {
    return typo3Installer.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${typo3Installer.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return typo3Installer.render(result, this.flags);
  }
}
