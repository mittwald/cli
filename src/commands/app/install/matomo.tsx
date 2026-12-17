import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { matomoInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallMatomo extends ExecRenderBaseCommand<
  typeof InstallMatomo,
  AppInstallationResult
> {
  static description = matomoInstaller.description;
  static flags = matomoInstaller.flags;

  protected async exec() {
    return matomoInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return matomoInstaller.render(result, this.flags);
  }
}
