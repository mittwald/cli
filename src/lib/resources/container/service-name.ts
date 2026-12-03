import path from "path";
import { MittwaldAPIV2 } from "@mittwald/api-client";

type ContainerStackResponse =
  MittwaldAPIV2.Components.Schemas.ContainerStackResponse;

// Service names are also used as image names and domain labels, so they are
// limited to the characters (and length) that are valid in all of these.
const maxServiceNameLength = 63;

/**
 * Derives a service name from a directory name, similar to how docker compose
 * derives a project name: the name is lowercased, every run of characters other
 * than [a-z0-9] is replaced by a single dash, and leading and trailing dashes
 * are removed.
 *
 * @returns The service name, or undefined if the directory name contains no
 *   usable characters.
 */
export function serviceNameFromDirectory(
  directory: string,
): string | undefined {
  const name = path
    .basename(path.resolve(directory))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, maxServiceNameLength)
    .replace(/^-+|-+$/g, "");

  return name || undefined;
}

/**
 * Asserts that a stack does not yet contain a service with the given name.
 * Declaring a service under a name that is already in use replaces the existing
 * service, so commands that are meant to create a new container need to check
 * for this first (just like `docker run --name` refuses to reuse the name of an
 * existing container).
 *
 * @throws Error if the name is already in use by a service of the stack.
 */
export function assertServiceNameAvailable(
  stack: Pick<ContainerStackResponse, "services">,
  serviceName: string,
): void {
  const existing = stack.services?.find((s) => s.serviceName === serviceName);
  if (existing) {
    throw new Error(
      `The container name "${serviceName}" is already in use by container "${existing.shortId}". ` +
        `Remove that container (for example with "mw container rm ${existing.shortId}") or choose a different name.`,
    );
  }
}
