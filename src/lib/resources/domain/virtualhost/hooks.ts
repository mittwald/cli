import { assertStatus } from "@mittwald/api-client";
import { useRenderContext } from "../../../../rendering/react/context.js";
import { usePromise } from "@mittwald/react-use-promise";
import { getVirtualHost } from "./ingress.js";

export function useVirtualHost(ingressId: string) {
  const { apiClient } = useRenderContext();
  return usePromise((id) => getVirtualHost(apiClient, id), [ingressId]);
}

export function useVirtualHostsForAppInstallation(appInstallationId: string) {
  const { apiClient } = useRenderContext();
  const virtualHosts = usePromise(
    (appInstallationId) =>
      apiClient.domain.ingressListIngresses({
        queryParameters: { appInstallationId },
      }),
    [appInstallationId],
  );
  assertStatus(virtualHosts, 200);

  return virtualHosts.data;
}
