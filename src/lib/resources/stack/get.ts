import {
  assertStatus,
  MittwaldAPIV2,
  MittwaldAPIV2Client,
} from "@mittwald/api-client";

type ContainerStackResponse =
  MittwaldAPIV2.Components.Schemas.ContainerStackResponse;

export async function getStack(
  apiClient: MittwaldAPIV2Client,
  stackId: string,
): Promise<ContainerStackResponse> {
  const resp = await apiClient.container.getStack({ stackId });
  assertStatus(resp, 200);

  return resp.data;
}
