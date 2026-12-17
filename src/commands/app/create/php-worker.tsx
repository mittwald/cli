import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { phpWorkerInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallPhpWorker extends ExecRenderBaseCommand<
  typeof InstallPhpWorker,
  AppInstallationResult
> {
  static description = phpWorkerInstaller.description;
  static flags = phpWorkerInstaller.flags;

  protected async exec() {
    return phpWorkerInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return phpWorkerInstaller.render(result, this.flags);
  }
}
