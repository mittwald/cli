import { assertStatus } from "@mittwald/api-client-commons";
import { DeleteBaseCommand } from "../../lib/basecommands/DeleteBaseCommand.js";
import { matchesAPIError } from "../../lib/error/apiError.js";
import { appInstallationArgs } from "../../lib/resources/app/flags.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import {
  describeInstallation,
  getStagingForInstallation,
} from "../../lib/resources/app/staging.js";
import { getAppInstallationFromUuid } from "../../lib/resources/app/uuid.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

/**
 * Maps an error raised while uninstalling an app installation to a more
 * actionable one. The API answers with an HTTP 412 (Precondition Failed) when
 * the app still has a linked _primary_ database, or when it has a staging
 * installation. We therefore require both the precondition status and a
 * matching error signature before rewriting the message, so unrelated 412 cases
 * are not accidentally swallowed. The staging installation, if known, is named
 * in the message.
 */
export function mapUninstallError(
  err: unknown,
  staging?: Pick<AppInstallation, "description" | "shortId">,
): unknown {
  if (isStagingExistsError(err)) {
    const stagingName = staging
      ? `its staging installation ${describeInstallation(staging)}`
      : 'its staging installation (see "mw app staging list")';
    return new Error(
      `cannot uninstall: app has a staging installation — promote, detach or uninstall ${stagingName} first ("mw app staging promote", "mw app staging detach" or "mw app uninstall")`,
      { cause: err },
    );
  }

  if (
    matchesAPIError(err, {
      status: 412,
      keywords: ["primary", "database"],
    })
  ) {
    return new Error(
      "cannot uninstall: app has a linked primary database — " +
        "unlink or repurpose it first (a primary database must be " +
        "repurposed to custom or cache before it can be unlinked)",
      { cause: err },
    );
  }

  return err;
}

/**
 * The API answers with an HTTP 412 when uninstalling an app installation that
 * has a staging installation.
 */
export function isStagingExistsError(err: unknown): boolean {
  return matchesAPIError(err, { status: 412, keywords: ["staging"] });
}

export default class Uninstall extends DeleteBaseCommand<typeof Uninstall> {
  static description = "Uninstall an app";
  static resourceName = "app installation";

  static args = {
    ...appInstallationArgs,
  };

  protected async deleteResource(): Promise<void> {
    const appInstallationId = await this.withAppInstallationId(Uninstall);

    try {
      const response = await this.apiClient.app.uninstallAppinstallation({
        appInstallationId,
      });

      assertStatus(response, 204);
    } catch (err) {
      const staging = isStagingExistsError(err)
        ? await this.findStaging(appInstallationId)
        : undefined;
      throw mapUninstallError(err, staging);
    }
  }

  /** Looks up the staging installation to name it in the error message. */
  private async findStaging(
    appInstallationId: string,
  ): Promise<AppInstallation | undefined> {
    try {
      const installation = await getAppInstallationFromUuid(
        this.apiClient,
        appInstallationId,
      );
      return await getStagingForInstallation(this.apiClient, installation);
    } catch {
      return undefined;
    }
  }
}
