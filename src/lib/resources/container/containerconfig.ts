import {
  assertStatus,
  MittwaldAPIV2,
  MittwaldAPIV2Client,
} from "@mittwald/api-client";
import { type HostAccess } from "../../host/host.js";
import {
  parseEnvironmentVariablesFromArray,
  parseEnvironmentVariablesFromStr,
} from "../../util/parser.js";

type ContainerContainerImageConfig =
  MittwaldAPIV2.Components.Schemas.ContainerContainerImageConfig;
type ContainerContainerImageConfigExposedPort =
  MittwaldAPIV2.Components.Schemas.ContainerContainerImageConfigExposedPort;

/**
 * Parses environment variables from command line flags and env files
 *
 * @param envFlags Array of environment variable strings in KEY=VALUE format
 * @param envFiles Array of paths to env files
 * @param host Host access used to resolve KEY entries and read env files
 * @returns An object containing environment variable key-value pairs
 */
export async function parseEnvironmentVariables(
  envFlags: string[] | undefined,
  envFiles: string[] | undefined,
  host: HostAccess,
): Promise<Record<string, string>> {
  return {
    ...parseEnvironmentVariablesFromArray(envFlags, host),
    ...(await parseEnvironmentVariablesFromFile(envFiles, host)),
  };
}

/**
 * Parses environment variables from env files
 *
 * @param envFiles Array of paths to env files
 * @param host Host access used to read env files
 * @returns An object containing environment variable key-value pairs
 */
export async function parseEnvironmentVariablesFromFile(
  envFiles: string[] | undefined,
  host: HostAccess,
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const envFile of envFiles ?? []) {
    let fileContent: string;
    try {
      fileContent = await host.readFile(envFile, "--env KEY=VALUE");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new Error(`Env file not found: ${envFile}`, { cause: error });
      }
      throw error;
    }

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
