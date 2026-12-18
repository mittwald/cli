import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import { appInstallationArgs } from "../../../lib/resources/app/flags.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { waitFlags } from "../../../lib/wait.js";
import { Flags } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import { ReactNode } from "react";
import {
  resolveStagingInstallation,
  waitUntilStagingOperationCompleted,
} from "../../../lib/resources/app/staging.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { Value } from "../../../rendering/react/components/Value.js";

type Result = {
  appInstallationId: string;
};

export default class Detach extends ExecRenderBaseCommand<
  typeof Detach,
  Result
> {
  static summary = "Detach a staging installation from its source installation";
  static description =
    "The staging installation becomes a regular app installation. It keeps its databases (the copies made when it was created), its cronjobs and its domains. The source installation is not changed.";

  static examples = [
    {
      description:
        "Turn a staging installation into a regular app installation",
      command:
        '<%= config.bin %> <%= command.id %> a-def456 --description "My Shop (relaunch)" --wait',
    },
  ];

  static args = { ...appInstallationArgs };
  static flags = {
    ...processFlags,
    ...waitFlags,
    description: Flags.string({
      summary: "set a description for the detached app installation",
      required: true,
    }),
  };

  protected async exec(): Promise<Result> {
    const appInstallationId = await this.withAppInstallationId(Detach);
    const { description, wait } = this.flags;

    const p = makeProcessRenderer(
      this.flags,
      "Detaching a staging installation",
    );

    const { staging } = await p.runStep("looking up staging installation", () =>
      resolveStagingInstallation(this.apiClient, appInstallationId, {
        acceptSource: false,
      }),
    );

    await p.runStep("requesting detachment", async () => {
      const response = await this.apiClient.app.detachAppinstallationStaging({
        appInstallationId: staging.id,
        data: { description },
      });
      assertStatus(response, 204);
    });

    if (wait) {
      await p.runStep("waiting for the detachment to complete", () =>
        waitUntilStagingOperationCompleted(
          this.apiClient,
          staging,
          "detachment",
          this.flags["wait-timeout"],
        ),
      );
    }

    await p.complete(
      <Success>
        {wait ? (
          <>
            <Value>{description}</Value> is now a regular app installation. 🚀
          </>
        ) : (
          <>
            The detachment was requested; use{" "}
            <Value>mw app get {staging.shortId}</Value> to check whether it has
            completed.
          </>
        )}
      </Success>,
    );

    return { appInstallationId: staging.id };
  }

  protected render(result: Result): ReactNode {
    if (this.flags.quiet) {
      return result.appInstallationId;
    }
  }
}
