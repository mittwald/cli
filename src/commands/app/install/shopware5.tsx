import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { shopware5Installer } from "../../../lib/resources/app/installers.js";

export default class InstallShopware5 extends ExecRenderBaseCommand<
  typeof InstallShopware5,
  AppInstallationResult
> {
  static description = shopware5Installer.description;
  static flags = shopware5Installer.flags;

  protected async exec() {
    return shopware5Installer.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return shopware5Installer.render(result, this.flags);
  }
}
