import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import { AppInstallationResult } from "../../../lib/resources/app/Installer.js";
import { nodeInstaller } from "../../../lib/resources/app/installers.js";

export default class InstallNode extends ExecRenderBaseCommand<
  typeof InstallNode,
  AppInstallationResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: false,
  };
  static description = nodeInstaller.description;
  static flags = nodeInstaller.flags;
  static examples = [
    {
      description: "Create a Node.js app pinned to the latest 18.x release",
      command: "<%= config.bin %> <%= command.id %> --set node=~18",
    },
  ];

  protected async exec() {
    return nodeInstaller.exec(
      this.apiClient,
      this.args,
      this.flags,
      this.makeProcessRenderer(`Installing ${nodeInstaller.appName}`),
      this.config,
    );
  }

  protected render(result: AppInstallationResult): React.ReactNode {
    return nodeInstaller.render(result, this.flags);
  }
}
