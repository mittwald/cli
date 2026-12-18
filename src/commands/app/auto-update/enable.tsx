import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import React, { ReactNode } from "react";
import { Flags, ux } from "@oclif/core";
import { appInstallationArgs } from "../../../lib/resources/app/flags.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { waitFlags } from "../../../lib/wait.js";
import { autoUpdateActivationFlags } from "../../../lib/resources/app/autoUpdateFlags.js";
import {
  activateAutoUpdates,
  activateAutoUpdatesForProject,
  AutoUpdateActivationOptions,
  PendingAutoUpdate,
  waitUntilAutoUpdateIsInstalled,
} from "../../../lib/resources/app/autoUpdates.js";
import { getAppInstallationFromUuid } from "../../../lib/resources/app/uuid.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

type EnableResult = {
  appInstallationIds: string[];
};

export default class Enable extends ExecRenderBaseCommand<
  typeof Enable,
  EnableResult
> {
  static summary = "Activate automatic updates for an app installation";
  static description = `Automatic updates install new versions of an app within an update range that mittwald defines per app version (for example, patch updates only). They run after the daily backup of the project. Plugins, themes and extensions are not updated.

If an update within the update range is already pending, activating automatic updates installs it right away and without a preceding backup. In that case, this command asks for confirmation (use --force to skip it) and creates a project backup first (use --no-create-backup to skip it).

This command also activates automatic updates again after they were stopped because an update failed.`;
  static args = { ...appInstallationArgs };
  static examples = [
    {
      description: "Activate automatic updates for an app installation",
      command: "<%= config.bin %> <%= command.id %> a-XXXXXX",
    },
    {
      description:
        "Activate automatic updates for all app installations in a project",
      command: "<%= config.bin %> <%= command.id %> --all",
    },
    {
      description:
        "Activate automatic updates without a backup and without confirmation",
      command:
        "<%= config.bin %> <%= command.id %> a-XXXXXX --no-create-backup --force",
    },
  ];
  static flags = {
    ...processFlags,
    ...projectFlags,
    all: Flags.boolean({
      summary:
        "activate automatic updates for all app installations in the project",
      description:
        "Activates automatic updates for every app installation in the project that supports them and does not have them activated yet. The affected app installations and pending updates are listed before a single confirmation; if at least one update is pending, a single project backup is created before the first activation.",
      exclusive: ["wait"],
    }),
    ...autoUpdateActivationFlags,
    ...waitFlags,
  };

  protected async exec(): Promise<EnableResult> {
    const p = makeProcessRenderer(this.flags, "Activating automatic updates");

    const appInstallationIds = this.flags.all
      ? await this.enableForProject(p)
      : await this.enableForAppInstallation(p);

    return { appInstallationIds };
  }

  private get activationOptions(): AutoUpdateActivationOptions {
    return {
      force: this.flags.force,
      createBackup: this.flags["create-backup"],
    };
  }

  private async enableForProject(p: ProcessRenderer): Promise<string[]> {
    if (this.args["installation-id"]) {
      this.error("an app installation ID must not be combined with --all");
    }

    const projectId = await this.withProjectId(Enable);
    const activated = await activateAutoUpdatesForProject(
      this.apiClient,
      p,
      projectId,
      this.activationOptions,
    );

    if (!activated) {
      p.addInfo("automatic updates will not be activated");
      await p.complete(<></>);
      ux.exit(1);
    }

    await p.complete(
      <Success>
        Automatic updates activated for {activated.length} app installation(s).
      </Success>,
    );

    return activated.map((a) => a.appInstallation.id);
  }

  private async enableForAppInstallation(
    p: ProcessRenderer,
  ): Promise<string[]> {
    const appInstallationId = await this.withAppInstallationId(Enable);
    const appInstallation = await getAppInstallationFromUuid(
      this.apiClient,
      appInstallationId,
    );

    const pending = await activateAutoUpdates(
      this.apiClient,
      p,
      appInstallation,
      this.activationOptions,
    );

    if (!pending) {
      p.addInfo("automatic updates will not be activated");
      await p.complete(<></>);
      ux.exit(1);
    }

    if (this.flags.wait) {
      await this.waitForPendingUpdate(p, appInstallation, pending);
    }

    await p.complete(<Success>Automatic updates activated.</Success>);

    return [appInstallationId];
  }

  private async waitForPendingUpdate(
    p: ProcessRenderer,
    appInstallation: AppAppInstallation,
    { target }: PendingAutoUpdate,
  ): Promise<void> {
    if (!target) {
      p.addInfo("no update is pending; nothing to wait for");
      return;
    }

    await p.runStep(
      `waiting for the update to ${target.externalVersion} to be installed`,
      () =>
        waitUntilAutoUpdateIsInstalled(
          this.apiClient,
          appInstallation.id,
          target.id,
          appInstallation.lastAutoUpdateFailedAt,
          this.flags["wait-timeout"],
        ),
    );
  }

  protected render(result: EnableResult): ReactNode {
    if (this.flags.quiet) {
      return result.appInstallationIds.join("\n");
    }
  }
}
