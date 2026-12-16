import {
  assertStatus,
  MittwaldAPIV2,
  MittwaldAPIV2Client,
} from "@mittwald/api-client";
import * as fs from "fs/promises";
import { pathExists } from "../../util/fs/pathExists.js";
import {
  parseEnvironmentVariablesFromArray,
  parseEnvironmentVariablesFromStr,
} from "../../util/parser.js";
import { HeadlessInteractionError } from "../../../rendering/process/process_headless.js";

type ContainerContainerImageConfig =
  MittwaldAPIV2.Components.Schemas.ContainerContainerImageConfig;
type ContainerContainerImageConfigExposedPort =
  MittwaldAPIV2.Components.Schemas.ContainerContainerImageConfigExposedPort;

/**
 * Parses environment variables from command line flags and env files
 *
 * @param envFlags Array of environment variable strings in KEY=VALUE format
 * @param envFiles Array of paths to env files
 * @param options Pass allowHostInput: false to refuse reading the caller
 *   environment or host files
 * @returns An object containing environment variable key-value pairs
 */
export async function parseEnvironmentVariables(
  envFlags: string[] = [],
  envFiles: string[] = [],
  options: { allowHostInput: boolean } = { allowHostInput: true },
): Promise<Record<string, string>> {
  return {
    ...parseEnvironmentVariablesFromArray(envFlags, undefined, {
      allowHostInput: options.allowHostInput,
      flag: "--env",
    }),
    ...(await parseEnvironmentVariablesFromFile(envFiles, options)),
  };
}

/**
 * Parses environment variables from env files
 *
 * @param envFiles Array of paths to env files
 * @param options Pass allowHostInput: false to refuse reading host files
 * @returns An object containing environment variable key-value pairs
 */
export async function parseEnvironmentVariablesFromFile(
  envFiles: string[] = [],
  options: { allowHostInput: boolean } = { allowHostInput: true },
): Promise<Record<string, string>> {
  if (!options.allowHostInput && envFiles.length > 0) {
    throw new HeadlessInteractionError(
      "Flag --env-file reads files from the host and is not available when running headless; pass --env KEY=VALUE instead",
    );
  }

  const result: Record<string, string> = {};
  for (const envFile of envFiles) {
    if (!(await pathExists(envFile))) {
      throw new Error(`Env file not found: ${envFile}`);
    }

    const fileContent = await fs.readFile(envFile, { encoding: "utf-8" });
    const parsed = parseEnvironmentVariablesFromStr(fileContent);

    Object.assign(result, parsed);
  }
  return result;
}

/**
 * Determines which ports to expose based on image metadata
 *
 * @param imageMeta Metadata about the container image
 * @param publishAll Whether to publish all ports defined in the image
 * @param publishPorts Array of port mappings specified by the user
 * @returns An array of port mappings
 */
export function getPortMappings(
  imageMeta: ContainerContainerImageConfig,
  publishAll: boolean = false,
  publishPorts: string[] = [],
): string[] {
  if (publishAll) {
    const definedPorts = imageMeta.exposedPorts ?? [];
    const concatPort = (p: ContainerContainerImageConfigExposedPort) => {
      const [port, protocol = "tcp"] = p.port.split("/", 2);
      return `${port}:${port}/${protocol}`;
    };

    return definedPorts.map(concatPort);
  }

  return publishPorts;
}

/**
 * Retrieves metadata for a container image
 *
 * @param apiClient The API client instance
 * @param image The container image reference
 * @param projectId The project ID for credentials
 * @returns Metadata about the container image
 */
export async function getImageMeta(
  apiClient: MittwaldAPIV2Client,
  image: string,
  projectId: string,
): Promise<ContainerContainerImageConfig> {
  const resp = await apiClient.container.getContainerImageConfig({
    queryParameters: {
      imageReference: image,
      useCredentialsForProjectId: projectId,
    },
  });

  assertStatus(resp, 200);
  return resp.data;
}
