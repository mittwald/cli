import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import { appInstallationArgs } from "../../../lib/resources/app/flags.js";
import {
  canAskForConfirmation,
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { waitFlags } from "../../../lib/wait.js";
import { Flags, ux } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import { ReactNode } from "react";
import {
  describeInstallation,
  describePromotion,
  resolveStagingInstallation,
  waitUntilStagingOperationCompleted,
} from "../../../lib/resources/app/staging.js";
import {
  buildDatabaseCleanupPlan,
  DatabaseCleanupPlan,
  describeDatabaseCleanupPlan,
  uninstallWithDatabases,
} from "../../../lib/resources/app/uninstall.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { Value } from "../../../rendering/react/components/Value.js";

type Result = {
  stagingAppInstallationId: string;
};

export default class Promote extends ExecRenderBaseCommand<
  typeof Promote,
  Result
> {
  static summary = "Promote a staging installation";
  static description = `The staging installation takes over the role of its source installation: it gets the source's description, its "host" setting and all of its domains. The source installation is renamed to "Archiv: <description>" and keeps its files and databases, but is no longer reachable. No data is copied; changes made to the source installation after the staging installation was created are not carried over.

The given installation is usually the staging installation. If it is a source installation that has a staging installation, that staging installation is promoted.

A failed promotion is not rolled back.`;

  static examples = [
    {
      description: "Promote a staging installation, and wait until it is done",
      command: "<%= config.bin %> <%= command.id %> a-def456 --wait",
    },
    {
      description:
        "Promote a staging installation, and uninstall the archived source installation and its databases afterwards",
      command:
        "<%= config.bin %> <%= command.id %> a-def456 --uninstall-source",
    },
  ];

  static args = { ...appInstallationArgs };
  static flags = {
    ...processFlags,
    ...waitFlags,
    force: Flags.boolean({
      char: "f",
      summary: "do not ask for confirmation",
      description:
        "In quiet mode or when the output is not a terminal, the command cannot ask for confirmation, and fails unless --force is given.",
    }),
    "uninstall-source": Flags.boolean({
      summary:
        "uninstall the archived source installation after the promotion, together with its databases",
      description:
        "Implies --wait. Primary databases are repurposed and all databases are unlinked before uninstalling, since the API does not uninstall an app with a linked primary database. Afterwards, the MySQL databases of the source installation are deleted, unless --keep-source-databases is given or they are also linked to another app installation. The staging installation does not need them: it uses its own copies, made when it was created.",
    }),
    "keep-source-databases": Flags.boolean({
      summary:
        "with --uninstall-source, unlink the databases of the source installation instead of deleting them",
      dependsOn: ["uninstall-source"],
    }),
  };

  protected async exec(): Promise<Result> {
    const appInstallationId = await this.withAppInstallationId(Promote);
    const uninstallSource = this.flags["uninstall-source"];
    const wait = this.flags.wait || uninstallSource;

    const p = makeProcessRenderer(
      this.flags,
      "Promoting a staging installation",
    );

    const { staging, source, resolvedFromSource } = await p.runStep(
      "looking up staging installation",
      () =>
        resolveStagingInstallation(this.apiClient, appInstallationId, {
          acceptSource: true,
        }),
    );

    if (resolvedFromSource && source) {
      p.addInfo(
        `${describeInstallation(source)} is not a staging installation; promoting its staging installation ${describeInstallation(staging)}`,
      );
    }

    let cleanupPlan: DatabaseCleanupPlan | undefined;
    if (uninstallSource) {
      cleanupPlan = await p.runStep(
        "looking up databases of the source installation",
        async () => {
          if (!source) {
            throw new Error(
              `The source installation of ${describeInstallation(staging)} could not be found, so it cannot be uninstalled.`,
            );
          }
          return await buildDatabaseCleanupPlan(
            this.apiClient,
            source,
            this.flags["keep-source-databases"],
          );
        },
      );
    }

    p.addInfo(describePromotion(staging, source));
    if (source && cleanupPlan) {
      p.addInfo(
        `After the promotion, ${describeInstallation(source)} will be uninstalled. ${describeDatabaseCleanupPlan(cleanupPlan)}`,
      );
    }

    if (!this.flags.force) {
      if (!canAskForConfirmation(this.flags)) {
        throw new Error(
          "Promoting a staging installation needs confirmation, which cannot be asked for in quiet mode or when the output is not a terminal; use --force to confirm it.",
        );
      }

      const confirmed = await p.addConfirmation(
        uninstallSource
          ? `promote ${describeInstallation(staging)} and uninstall its source installation`
          : `promote ${describeInstallation(staging)}`,
      );
      if (!confirmed) {
        p.addInfo("the staging installation was not promoted");
        await p.complete(<></>);
        ux.exit(1);
      }
    }

    await p.runStep("requesting promotion", async () => {
      const response = await this.apiClient.app.promoteAppinstallationStaging({
        appInstallationId: staging.id,
      });
      assertStatus(response, 204);
    });

    if (wait) {
      await p.runStep("waiting for the promotion to complete", () =>
        waitUntilStagingOperationCompleted(
          this.apiClient,
          staging,
          "promotion",
          this.flags["wait-timeout"],
        ),
      );
    }

    if (source && cleanupPlan) {
      try {
        await uninstallWithDatabases(this.apiClient, p, source, cleanupPlan);
      } catch (err) {
        throw new Error(
          `The promotion of ${describeInstallation(staging)} succeeded, but the source installation could not be removed completely. ${err instanceof Error ? err.message : String(err)}`,
          { cause: err },
        );
      }

      await p.complete(
        <Success>
          The staging installation was promoted, and the archived source
          installation was uninstalled. 🚀
        </Success>,
      );
    } else if (wait) {
      await p.complete(
        <Success>
          The staging installation was promoted. The archived source
          installation still exists; use{" "}
          <Value>mw app uninstall {source?.shortId ?? "<source>"}</Value> to
          remove it. 🚀
        </Success>,
      );
    } else {
      await p.complete(
        <Success>
          The promotion was requested; use{" "}
          <Value>mw app get {staging.shortId}</Value> to check whether it has
          completed. Afterwards, the archived source installation still exists;
          use <Value>mw app uninstall {source?.shortId ?? "<source>"}</Value> to
          remove it.
        </Success>,
      );
    }

    return { stagingAppInstallationId: staging.id };
  }

  protected render(result: Result): ReactNode {
    if (this.flags.quiet) {
      return result.stagingAppInstallationId;
    }
  }
}
