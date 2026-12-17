import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { staticInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallStatic extends ExecRenderBaseCommand<
  typeof InstallStatic,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = staticInstaller.description;
  static flags = staticInstaller.flags;

  protected async exec() {
    return staticInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${staticInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return staticInstaller.render(result, this.flags);
  }
}
