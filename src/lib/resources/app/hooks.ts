import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { usePromise } from "@mittwald/react-use-promise";
import { assertStatus } from "@mittwald/api-client-commons";
import { useRenderContext } from "../../../rendering/react/context.js";
import { getPendingAutoUpdate, PendingAutoUpdate } from "./autoUpdates.js";
import { getStagingForInstallation } from "./staging.js";

type AppSystemSoftware = MittwaldAPIV2.Components.Schemas.AppSystemSoftware;
type AppSystemSoftwareVersion =
  MittwaldAPIV2.Components.Schemas.AppSystemSoftwareVersion;
type AppAppVersion = MittwaldAPIV2.Components.Schemas.AppAppVersion;
type AppApp = MittwaldAPIV2.Components.Schemas.AppApp;
type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

export function useApp(appId: string): AppApp {
  const { apiClient } = useRenderContext();
  const app = usePromise((id) => apiClient.app.getApp({ appId: id }), [appId]);
  assertStatus(app, 200);

  return app.data;
}

export function useAppInstallation(
  appInstallationId: string,
): AppAppInstallation {
  const { apiClient } = useRenderContext();
  const appInstallation = usePromise(
    (id) =>
      apiClient.app.getAppinstallation({
        appInstallationId: id,
      }),
    [appInstallationId],
  );
  assertStatus(appInstallation, 200);

  return appInstallation.data;
}

/**
 * Returns the staging installation of a source installation, or `undefined` if
 * it has none.
 */
export function useStagingForInstallation(
  appInstallation: Pick<AppAppInstallation, "id" | "projectId">,
): AppAppInstallation | undefined {
  const { apiClient } = useRenderContext();
  return usePromise(
    (id, projectId) => getStagingForInstallation(apiClient, { id, projectId }),
    [appInstallation.id, appInstallation.projectId],
  );
}

export function useAppVersion(
  appId: string,
  appVersionId: string,
): AppAppVersion {
  const { apiClient } = useRenderContext();
  const appVersion = usePromise(
    (appId, appVersionId) =>
      apiClient.app.getAppversion({
        appId,
        appVersionId,
      }),
    [appId, appVersionId],
  );
  assertStatus(appVersion, 200);

  return appVersion.data;
}

export function usePendingAutoUpdate(
  appInstallation: AppAppInstallation,
): PendingAutoUpdate {
  const { apiClient } = useRenderContext();
  return usePromise(
    (_id: string, _appVersionId: string) =>
      getPendingAutoUpdate(apiClient, appInstallation),
    [
      appInstallation.id,
      appInstallation.appVersion.current ?? appInstallation.appVersion.desired,
    ],
  );
}

export function useSystemSoftware(systemSoftwareId: string): AppSystemSoftware {
  const { apiClient } = useRenderContext();
  const systemSoftware = usePromise(
    (id) =>
      apiClient.app.getSystemsoftware({
        systemSoftwareId: id,
      }),
    [systemSoftwareId],
  );
  assertStatus(systemSoftware, 200);

  return systemSoftware.data;
}

export function useSystemSoftwareVersion(
  systemSoftwareId: string,
  systemSoftwareVersionId: string,
): AppSystemSoftwareVersion {
  const { apiClient } = useRenderContext();
  const systemSoftwareVersion = usePromise(
    (systemSoftwareId, systemSoftwareVersionId) =>
      apiClient.app.getSystemsoftwareversion({
        systemSoftwareId,
        systemSoftwareVersionId,
      }),
    [systemSoftwareId, systemSoftwareVersionId],
  );

  assertStatus(systemSoftwareVersion, 200);
  return systemSoftwareVersion.data;
}
