import { assertStatus } from "@mittwald/api-client-commons";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { SystemSoftwareUpdateMap } from "./dependencies.js";
import {
  checkAutoUpdateActivation,
  setAutoUpdatesActivated,
  supportsAutoUpdates,
} from "./autoUpdates.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type AppAppVersion = MittwaldAPIV2.Components.Schemas.AppAppVersion;

/** Flags that control the CLI itself and are no user inputs of the app. */
const nonUserInputFlags = ["auto-updates"];

export async function triggerAppInstallation(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  projectId: string,
  flags: {
    "site-title": string;
    "document-root"?: string;
    "install-path"?: string;
    "auto-updates"?: boolean;
  } & {
    [k: string]: unknown;
  },
  appVersion: AppAppVersion,
  systemSoftware?: SystemSoftwareUpdateMap,
): Promise<AppAppInstallation> {
  const activateAutoUpdates = flags["auto-updates"] === true;

  if (activateAutoUpdates && !supportsAutoUpdates(appVersion)) {
    throw new Error(
      `version ${appVersion.externalVersion} does not support automatic updates; omit --auto-updates or choose another version`,
    );
  }

  const appInstallationId = await process.runStep(
    "starting installation",
    async (): Promise<string> => {
      const result = await apiClient.app.requestAppinstallation({
        projectId,
        data: {
          appVersionId: appVersion.id,
          description: flags["site-title"],
          updatePolicy: "none",
          installationPath: flags["install-path"],
          systemSoftware,
          userInputs: Object.keys(flags)
            // skip non-scalar flags (such as the multi-valued "set" flag),
            // which are not valid user inputs
            .filter((k) => typeof flags[k] !== "object")
            .filter((k) => !nonUserInputFlags.includes(k))
            .map((k) => ({
              name: k.replace("-", "_"),
              value: flags[k] as string,
            })),
        },
      });

      assertStatus(result, 201);
      return result.data.id;
    },
  );

  await process.runStep(
    "waiting for installation to be retrievable",
    async () => {
      for (let attempts = 0; attempts < 10; attempts++) {
        const result = await apiClient.app.getAppinstallation({
          appInstallationId,
        });
        if (result.status === 200) {
          return result.data;
        }

        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    },
  );

  if ("document-root" in flags && flags["document-root"] !== "/") {
    await process.runStep("setting document root", async () => {
      const result = await apiClient.app.patchAppinstallation({
        appInstallationId,
        data: {
          customDocumentRoot: flags["document-root"] as string,
        },
      });

      assertStatus(result, 204);
    });
  }

  if (activateAutoUpdates) {
    await activateAutoUpdatesForNewInstallation(
      apiClient,
      process,
      appInstallationId,
    );
  }

  const result = await apiClient.app.getAppinstallation({ appInstallationId });
  assertStatus(result, 200);

  return result.data;
}

/**
 * Activates automatic updates for a new app installation. Since the
 * installation holds no data yet, this neither asks for confirmation nor
 * creates a backup when an update is pending; it only says so.
 */
async function activateAutoUpdatesForNewInstallation(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  appInstallationId: string,
): Promise<void> {
  const appInstallation = await apiClient.app.getAppinstallation({
    appInstallationId,
  });
  assertStatus(appInstallation, 200);

  const pending = await process.runStep("checking for pending updates", () =>
    checkAutoUpdateActivation(apiClient, appInstallation.data),
  );

  if (pending.target) {
    process.addInfo(
      `version ${pending.target.externalVersion} will be installed right away after the installation, since it is within the update range (${pending.updateConstraint})`,
    );
  }

  await process.runStep("activating automatic updates", () =>
    setAutoUpdatesActivated(apiClient, appInstallationId, true),
  );
}
