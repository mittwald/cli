import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { nextcloudInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallNextcloud extends ExecRenderBaseCommand<
  typeof InstallNextcloud,
  AppInstallationResult
> {
  static description = nextcloudInstaller.description;
  static flags = nextcloudInstaller.flags;

  protected async exec() {
    return nextcloudInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return nextcloudInstaller.render(result, this.flags);
  }
}
