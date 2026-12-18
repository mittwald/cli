import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import React from "react";
import {
  appInstallationArgs,
  withAppInstallationId,
} from "../../lib/resources/app/flags.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../rendering/process/process_flags.js";
import { MittwaldAPIV2 } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { Success } from "../../rendering/react/components/Success.js";
import { Flags, ux } from "@oclif/core";
import { CommandFlags } from "../../lib/basecommands/CommandFlags.js";
import { autoUpdateActivationFlags } from "../../lib/resources/app/autoUpdateFlags.js";
import { prepareAutoUpdateActivation } from "../../lib/resources/app/autoUpdates.js";
import { getAppInstallationFromUuid } from "../../lib/resources/app/uuid.js";
import { ProcessRenderer } from "../../rendering/process/process.js";

type AppSavedUserInput = MittwaldAPIV2.Components.Schemas.AppSavedUserInput;

/**
 * This is a carefully selected subset of the "patchAppinstallation" request
 * body; the type needs to be inlined, because it's not exported from the API
 * client.
 */
type UpdateBody = {
  autoUpdatesActivated?: boolean;
  customDocumentRoot?: string;
  description?: string;
  userInputs?: AppSavedUserInput[];
};

export class Update extends ExecRenderBaseCommand<typeof Update, void> {
  static summary =
    "Update properties of an app installation (use 'upgrade' to update the app version)";
  static args = { ...appInstallationArgs };
  static examples = [
    {
      description: "Activate automatic updates without confirmation",
      command:
        "<%= config.bin %> <%= command.id %> a-XXXXXX --auto-updates --force",
    },
    {
      description: "Deactivate automatic updates",
      command: "<%= config.bin %> <%= command.id %> a-XXXXXX --no-auto-updates",
    },
  ];
  static flags = {
    ...processFlags,
    description: Flags.string({
      summary: "update the description of the app installation",
      description:
        "This flag updates the description of the app installation. If omitted, the description will not be changed.",
      default: undefined,
      required: false,
    }),
    entrypoint: Flags.string({
      summary:
        "update the entrypoint of the app installation (Python and Node.js only)",
      description:
        "Updates the entrypoint of the app installation. If omitted, the entrypoint will not be changed. Note that this field is only available for some types of apps (like Python and Node.js).",
      required: false,
      default: undefined,
    }),
    "document-root": Flags.string({
      summary: "update the document root of the app installation",
      description:
        "Updates the document root of the app installation. If omitted, the document root will not be changed. Note that not all apps support this field.",
      required: false,
      default: undefined,
    }),
    "auto-updates": Flags.boolean({
      summary: "activate or deactivate automatic updates",
      description:
        'Activates (--auto-updates) or deactivates (--no-auto-updates) automatic updates of the app installation. If omitted, the setting will not be changed. When an update within the update range is pending, activating automatic updates installs it right away; see "<%= config.bin %> app auto-update enable" for details.',
      allowNo: true,
      required: false,
    }),
    force: {
      ...autoUpdateActivationFlags.force,
      description: `${autoUpdateActivationFlags.force.description} Only takes effect together with --auto-updates.`,
    } as typeof autoUpdateActivationFlags.force,
    "create-backup": {
      ...autoUpdateActivationFlags["create-backup"],
      description: `${autoUpdateActivationFlags["create-backup"].description} Only takes effect together with --auto-updates.`,
    } as (typeof autoUpdateActivationFlags)["create-backup"],
  };

  protected async exec(): Promise<void> {
    const p = makeProcessRenderer(this.flags, "Updating app installation");
    const appInstallationId = await withAppInstallationId(
      this.apiClient,
      Update,
      this.flags,
      this.args,
      this.config,
    );

    const [updateBody, info] = buildUpdateBodyFromFlags(this.flags);

    info.forEach((i) => p.addInfo(i));

    if (Object.keys(updateBody).length === 0) {
      p.addInfo("skipping update");
      await p.complete(<Success>No changes to apply</Success>);
      return;
    }

    if (updateBody.autoUpdatesActivated) {
      await this.prepareAutoUpdateActivation(p, appInstallationId);
    }

    this.debug("updating app installation: %O", updateBody);

    await p.runStep("updating app", async () => {
      const response = await this.apiClient.app.patchAppinstallation({
        appInstallationId,
        data: updateBody,
      });
      assertStatus(response, 204);
    });

    await p.complete(<Success>App installation successfully updated</Success>);
  }

  /**
   * Runs the confirmation and backup steps that precede the activation of
   * automatic updates; exits if the user declines.
   */
  private async prepareAutoUpdateActivation(
    p: ProcessRenderer,
    appInstallationId: string,
  ): Promise<void> {
    const appInstallation = await getAppInstallationFromUuid(
      this.apiClient,
      appInstallationId,
    );
    const pending = await prepareAutoUpdateActivation(
      this.apiClient,
      p,
      appInstallation,
      {
        force: this.flags.force,
        createBackup: this.flags["create-backup"],
      },
    );

    if (!pending) {
      p.addInfo("app installation will not be updated");
      await p.complete(<></>);
      ux.exit(1);
    }
  }

  protected render(): React.ReactNode {
    return undefined;
  }
}

function buildUpdateBodyFromFlags(
  flags: CommandFlags<typeof Update>,
): [UpdateBody, string[]] {
  const updateBody: UpdateBody = {};
  const info: string[] = [];

  if (flags.entrypoint) {
    info.push(`setting entrypoint to ${flags.entrypoint}`);
    updateBody.userInputs = [
      ...(updateBody.userInputs || []),
      {
        name: "entrypoint",
        value: flags.entrypoint,
      },
    ];
  }

  if (flags["document-root"]) {
    info.push(`setting document root to ${flags["document-root"]}`);
    updateBody.customDocumentRoot = flags["document-root"];
  }

  if (flags.description !== undefined) {
    info.push(`setting description to ${flags.description}`);
    updateBody.description = flags.description;
  }

  if (flags["auto-updates"] !== undefined) {
    info.push(
      `${flags["auto-updates"] ? "activating" : "deactivating"} automatic updates`,
    );
    updateBody.autoUpdatesActivated = flags["auto-updates"];
  }

  return [updateBody, info];
}
