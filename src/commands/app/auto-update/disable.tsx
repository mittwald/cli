import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React, { ReactNode } from "react";
import { Flags, ux } from "@oclif/core";
import { appInstallationArgs } from "../../../lib/resources/app/flags.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import {
  deactivateAutoUpdatesForProject,
  setAutoUpdatesActivated,
} from "../../../lib/resources/app/autoUpdates.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { ProcessRenderer } from "../../../rendering/process/process.js";

type DisableResult = {
  appInstallationIds: string[];
};

export default class Disable extends ExecRenderBaseCommand<
  typeof Disable,
  DisableResult
> {
  static summary = "Deactivate automatic updates for an app installation";
  static args = { ...appInstallationArgs };
  static examples = [
    {
      description: "Deactivate automatic updates for an app installation",
      command: "<%= config.bin %> <%= command.id %> a-XXXXXX",
    },
    {
      description:
        "Deactivate automatic updates for all app installations in a project",
      command: "<%= config.bin %> <%= command.id %> --all --force",
    },
  ];
  static flags = {
    ...processFlags,
    ...projectFlags,
    all: Flags.boolean({
      summary:
        "deactivate automatic updates for all app installations in the project",
    }),
    force: Flags.boolean({
      char: "f",
      summary: "do not ask for confirmation (only used with --all).",
    }),
  };

  protected async exec(): Promise<DisableResult> {
    const p = makeProcessRenderer(this.flags, "Deactivating automatic updates");

    const appInstallationIds = this.flags.all
      ? await this.disableForProject(p)
      : await this.disableForAppInstallation(p);

    return { appInstallationIds };
  }

  private async disableForProject(p: ProcessRenderer): Promise<string[]> {
    if (this.args["installation-id"]) {
      this.error("an app installation ID must not be combined with --all");
    }

    const projectId = await this.withProjectId(Disable);
    const deactivated = await deactivateAutoUpdatesForProject(
      this.apiClient,
      p,
      projectId,
      { force: this.flags.force },
    );

    if (!deactivated) {
      p.addInfo("automatic updates will not be deactivated");
      await p.complete(<></>);
      ux.exit(1);
    }

    await p.complete(
      <Success>
        Automatic updates deactivated for {deactivated.length} app
        installation(s).
      </Success>,
    );

    return deactivated.map((i) => i.id);
  }

  private async disableForAppInstallation(
    p: ProcessRenderer,
  ): Promise<string[]> {
    const appInstallationId = await this.withAppInstallationId(Disable);

    await p.runStep("deactivating automatic updates", () =>
      setAutoUpdatesActivated(this.apiClient, appInstallationId, false),
    );

    await p.complete(<Success>Automatic updates deactivated.</Success>);

    return [appInstallationId];
  }

  protected render(result: DisableResult): ReactNode {
    if (this.flags.quiet) {
      return result.appInstallationIds.join("\n");
    }
  }
}
