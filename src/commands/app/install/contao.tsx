import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { contaoInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallContao extends ExecRenderBaseCommand<
  typeof InstallContao,
  AppInstallationResult
> {
  static description = contaoInstaller.description;
  static flags = contaoInstaller.flags;

  protected async exec() {
    return contaoInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return contaoInstaller.render(result, this.flags);
  }
}
