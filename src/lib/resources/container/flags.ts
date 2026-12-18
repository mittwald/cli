import { assertStatus, MittwaldAPIV2Client } from "@mittwald/api-client";
import FlagSetBuilder, { CommandType } from "../../context/FlagSetBuilder.js";
import Context, { contextIDNormalizers } from "../../context/Context.js";
import { withProjectId } from "../project/flags.js";
import { Config } from "@oclif/core";
import { fetchAllPages } from "../../apiutil/pagination.js";

async function normalize(
  apiClient: MittwaldAPIV2Client,
  serviceId: string,
  ctx: Context,
): Promise<string> {
  const { value: stackId } = await ctx.mustGetContextValue("stack-id");
  const result = await apiClient.container.getService({
    stackId,
    serviceId,
  });
  assertStatus(result, 200);

  return result.data.id;
}

contextIDNormalizers["container-id"] = normalize;

export const {
  flags: containerFlags,
  args: containerArgs,
  withId: withContainerId,
} = new FlagSetBuilder("container", "c", { normalize }).build();

export async function withContainerAndStackId(
  apiClient: MittwaldAPIV2Client,
  command: CommandType<"project"> | "flag" | "arg",
  flags: { [k: string]: unknown },
  args: { [k: string]: unknown },
  cfg: Config,
): Promise<[string, string]> {
  const projectId = await withProjectId(apiClient, command, flags, args, cfg);
  const containerId = flags["container-id"] ?? args["container-id"];

  if (typeof containerId !== "string") {
    throw new Error("container ID, short ID or name must be specified");
  }

  return findContainerInProject(apiClient, projectId, containerId);
}

/**
 * Resolves a container given by ID, short ID or service name within a project
 * to its full service ID and the ID of the stack it belongs to.
 */
export async function findContainerInProject(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  containerId: string,
): Promise<[string, string]> {
  const containers = await fetchAllPages((page) =>
    apiClient.container.listServices({
      projectId,
      queryParameters: page,
    }),
  );

  for (const container of containers) {
    if (
      container.shortId === containerId ||
      container.id === containerId ||
      container.serviceName === containerId
    ) {
      return [container.id, container.stackId];
    }
  }

  throw new Error(`no container ${containerId} found in project ${projectId}`);
}
