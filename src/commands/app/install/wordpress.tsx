import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { wordpressInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallWordPress extends ExecRenderBaseCommand<
  typeof InstallWordPress,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = wordpressInstaller.description;
  static flags = wordpressInstaller.flags;

  protected async exec() {
    return wordpressInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${wordpressInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return wordpressInstaller.render(result, this.flags);
  }
}
