import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { waitUntil } from "../../../wait.js";
import Duration from "../../../units/Duration.js";
import { needsOwnershipVerification } from "./ownership.js";

type IngressIngress = MittwaldAPIV2.Components.Schemas.IngressIngress;
type IngressPath = MittwaldAPIV2.Components.Schemas.IngressPath;

/** Creates a virtual host and returns its ID. */
export async function createVirtualHost(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  hostname: string,
  paths: IngressPath[],
): Promise<string> {
  const response = await apiClient.domain.ingressCreateIngress({
    data: { projectId, hostname, paths },
  });
  assertStatus(response, 201);
  return response.data.id;
}

/**
 * Whether a newly created virtual host is ready: it has IP addresses, or its
 * domain still has to be verified (a domain that is not verified gets no IP
 * addresses until it is).
 */
export function isVirtualHostReady(
  ingress: Pick<IngressIngress, "ips" | "ownership">,
): boolean {
  return ingress.ips.v4.length > 0 || needsOwnershipVerification(ingress);
}

export async function waitUntilVirtualHostIsReady(
  apiClient: MittwaldAPIV2Client,
  ingressId: string,
  timeout?: Duration,
): Promise<IngressIngress> {
  return await waitUntil(async () => {
    const response = await apiClient.domain.ingressGetIngress({ ingressId });
    if (response.status !== 200 || !isVirtualHostReady(response.data)) {
      return null;
    }
    return response.data;
  }, timeout);
}
