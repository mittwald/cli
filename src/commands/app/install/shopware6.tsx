import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { shopware6Installer } from "../../../lib/resources/app/installers.js";

export default class InstallShopware6 extends ExecRenderBaseCommand<
  typeof InstallShopware6,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = shopware6Installer.description;
  static flags = shopware6Installer.flags;

  protected async exec() {
    return shopware6Installer.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${shopware6Installer.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return shopware6Installer.render(result, this.flags);
  }
}
