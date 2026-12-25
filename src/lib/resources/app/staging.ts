import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { getAPIErrorDetails } from "../../error/apiError.js";
import { getVirtualHost } from "../domain/virtualhost/ingress.js";
import { getAppInstallationFromUuid } from "./uuid.js";
import { waitUntil, WaitTimeoutError } from "../../wait.js";
import Duration from "../../units/Duration.js";
import { fetchAllPages } from "../../apiutil/pagination.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type App = MittwaldAPIV2.Components.Schemas.AppApp;
type IngressIngress = MittwaldAPIV2.Components.Schemas.IngressIngress;
type IngressPath = MittwaldAPIV2.Components.Schemas.IngressPath;
type IngressTarget = IngressPath["target"];

/** Renders an app installation for messages, like `"My Shop" (a-abc123)`. */
export function describeInstallation(
  installation: Pick<AppInstallation, "description" | "shortId">,
): string {
  return `"${installation.description}" (${installation.shortId})`;
}

export function isStagingInstallation(
  installation: Pick<AppInstallation, "staging">,
): boolean {
  return installation.staging === true;
}

/**
 * Whether a promotion or detachment of a staging installation has completed.
 *
 * Both operations are asynchronous, and the only signal the API exposes is the
 * staging installation itself: once it is no longer flagged as a staging and
 * has no source installation, the operation has completed. The flag only
 * changes at the end of the operation, so this check cannot complete early. The
 * API does not tell a running operation from a failed one, though; a failed
 * operation leaves the installation a staging installation.
 */
export function isStagingOperationComplete(
  installation: Pick<AppInstallation, "staging" | "sourceAppInstallationId">,
): boolean {
  return !installation.staging && !installation.sourceAppInstallationId;
}

export async function listAppInstallations(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
): Promise<AppInstallation[]> {
  return fetchAllPages((page) =>
    apiClient.app.listAppinstallations({ projectId, queryParameters: page }),
  );
}

/**
 * Finds the staging installation of a source installation. A source has at most
 * one staging installation, and stagings are always created in the source's
 * project; the API has no dedicated endpoint to look them up.
 */
export function findStagingOf(
  installations: AppInstallation[],
  sourceAppInstallationId: string,
): AppInstallation | undefined {
  return installations.find(
    (i) => i.sourceAppInstallationId === sourceAppInstallationId,
  );
}

export async function getStagingForInstallation(
  apiClient: MittwaldAPIV2Client,
  source: Pick<AppInstallation, "id" | "projectId">,
): Promise<AppInstallation | undefined> {
  const installations = await listAppInstallations(apiClient, source.projectId);
  return findStagingOf(installations, source.id);
}

/**
 * Fetches an app installation, resolving to `undefined` instead of failing when
 * it does not exist (yet). A staging installation is created asynchronously, so
 * it might not be readable right after it was requested.
 */
export async function getAppInstallationIfExists(
  apiClient: MittwaldAPIV2Client,
  appInstallationId: string,
): Promise<AppInstallation | undefined> {
  try {
    const response = await apiClient.app.getAppinstallation({
      appInstallationId,
    });
    if (response.status === 404) {
      return undefined;
    }
    assertStatus(response, 200);
    return response.data;
  } catch (err) {
    if (getAPIErrorDetails(err)?.status === 404) {
      return undefined;
    }
    throw err;
  }
}

/**
 * Checks the preconditions of requesting a staging installation that the CLI
 * can check itself. The API rejects such requests, too, but its OpenAPI spec
 * does not document these errors, and the messages below say what to do.
 */
export function assertStagingCanBeRequested(
  source: AppInstallation,
  app: Pick<App, "name" | "stagingAllowed">,
  existingStaging: AppInstallation | undefined,
): void {
  if (isStagingInstallation(source)) {
    throw new Error(
      `${describeInstallation(source)} is a staging installation itself; a staging installation cannot have a staging installation of its own.`,
    );
  }

  if (!app.stagingAllowed) {
    throw new Error(
      `The app ${app.name} does not support staging installations.`,
    );
  }

  if (existingStaging) {
    throw new Error(
      `${describeInstallation(source)} already has a staging installation: ${describeInstallation(existingStaging)}. Promote, detach or uninstall it first ("mw app staging promote", "mw app staging detach" or "mw app uninstall").`,
    );
  }
}

export interface ResolvedStaging {
  staging: AppInstallation;
  source: AppInstallation | undefined;
  /** Whether a source installation was given and its staging was looked up. */
  resolvedFromSource: boolean;
}

/**
 * Resolves the staging installation that a promote or detach command acts on.
 * With `acceptSource`, the given installation may also be a source installation
 * that has a staging; its staging is used then.
 */
export async function resolveStagingInstallation(
  apiClient: MittwaldAPIV2Client,
  appInstallationId: string,
  { acceptSource }: { acceptSource: boolean },
): Promise<ResolvedStaging> {
  const installation = await getAppInstallationFromUuid(
    apiClient,
    appInstallationId,
  );

  if (isStagingInstallation(installation)) {
    const source = installation.sourceAppInstallationId
      ? await getAppInstallationIfExists(
          apiClient,
          installation.sourceAppInstallationId,
        )
      : undefined;
    return { staging: installation, source, resolvedFromSource: false };
  }

  const staging = await getStagingForInstallation(apiClient, installation);
  if (staging && acceptSource) {
    return { staging, source: installation, resolvedFromSource: true };
  }

  if (staging) {
    throw new Error(
      `${describeInstallation(installation)} is not a staging installation. Its staging installation is ${describeInstallation(staging)}; pass that ID instead.`,
    );
  }

  throw new Error(
    `${describeInstallation(installation)} is not a staging installation and has no staging installation.`,
  );
}

/**
 * Extracts the hostname from a domain as accepted by the `domain` parameter of
 * the staging request, which may also be a URL.
 */
export function hostnameFromDomain(domain: string): string {
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(domain);
  try {
    return new URL(hasScheme ? domain : `https://${domain}`).hostname;
  } catch {
    throw new Error(`"${domain}" is not a valid domain.`);
  }
}

/** Finds the virtual host of a project whose hostname matches exactly. */
export async function findVirtualHostForHostname(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  hostname: string,
): Promise<IngressIngress | undefined> {
  const response = await apiClient.domain.ingressListIngresses({
    queryParameters: { projectId, hostnameSubstring: hostname },
  });
  assertStatus(response, 200);

  const wanted = hostname.toLowerCase();
  return response.data.find((i) => i.hostname.toLowerCase() === wanted);
}

export function getRootPathTarget(
  ingress: Pick<IngressIngress, "paths">,
): IngressTarget | undefined {
  return ingress.paths.find((p) => p.path === "/")?.target;
}

export function rootPathPointsTo(
  ingress: Pick<IngressIngress, "paths">,
  appInstallationId: string,
): boolean {
  const target = getRootPathTarget(ingress);
  return (
    target !== undefined &&
    "installationId" in target &&
    target.installationId === appInstallationId
  );
}

/**
 * Describes the target of a virtual host path, or returns `undefined` if the
 * path has no target (and shows the default page).
 */
export function describeIngressTarget(
  target: IngressTarget | undefined,
): string | undefined {
  if (target === undefined) {
    return undefined;
  }
  if ("installationId" in target) {
    return `app installation ${target.installationId}`;
  }
  if ("url" in target) {
    return `a redirect to ${target.url}`;
  }
  if ("container" in target) {
    return `container ${target.container.id} (${target.container.portProtocol})`;
  }
  return undefined;
}

/**
 * Polls whether a requested staging installation is usable. Its `phase` turns
 * "ready" once the files have been copied; the API assigns the domain right
 * after that, so when there is a matching virtual host, this also waits until
 * the virtual host's root path points to the staging installation.
 */
export async function isStagingReady(
  apiClient: MittwaldAPIV2Client,
  stagingAppInstallationId: string,
  ingressId: string | undefined,
): Promise<boolean> {
  const staging = await getAppInstallationIfExists(
    apiClient,
    stagingAppInstallationId,
  );
  if (!staging || staging.phase !== "ready") {
    return false;
  }

  if (ingressId === undefined) {
    return true;
  }

  const ingress = await getVirtualHost(apiClient, ingressId);
  return rootPathPointsTo(ingress, stagingAppInstallationId);
}

/** Polls whether a promotion or detachment has completed. */
export async function hasStagingOperationCompleted(
  apiClient: MittwaldAPIV2Client,
  stagingAppInstallationId: string,
): Promise<boolean> {
  const installation = await getAppInstallationFromUuid(
    apiClient,
    stagingAppInstallationId,
  );
  return isStagingOperationComplete(installation);
}

/**
 * Waits until a promotion or detachment has completed. On timeout, the error
 * says that the operation may also have failed, since the API does not tell the
 * two apart.
 */
export async function waitUntilStagingOperationCompleted(
  apiClient: MittwaldAPIV2Client,
  staging: Pick<AppInstallation, "id" | "shortId" | "description">,
  operation: "promotion" | "detachment",
  timeout: Duration,
): Promise<void> {
  try {
    await waitUntil(
      async () =>
        (await hasStagingOperationCompleted(apiClient, staging.id)) || null,
      timeout,
    );
  } catch (err) {
    if (err instanceof WaitTimeoutError) {
      throw new Error(
        `The ${operation} of ${describeInstallation(staging)} has not completed after ${timeout.toString()}. It may still be running, or it may have failed; the API does not tell the two apart. Check the installation with "mw app get ${staging.shortId}": as long as it is a staging installation, you can request the ${operation} again.`,
        { cause: err },
      );
    }
    throw err;
  }
}

/** Describes what promoting a staging installation will do. */
export function describePromotion(
  staging: AppInstallation,
  source: AppInstallation | undefined,
): string {
  if (!source) {
    return `Promoting ${describeInstallation(staging)}. It will take over the description, the "host" setting and the domains of its source installation, which will be renamed to "Archiv: <description>".`;
  }

  return [
    `Promoting ${describeInstallation(staging)}.`,
    `It will be renamed to "${source.description}" and take over the domains of ${describeInstallation(source)}.`,
    `"${source.description}" will be renamed to "Archiv: ${source.description}" and keep its files and databases, but will no longer be reachable.`,
    `Changes made to "${source.description}" after the staging installation was created will not be carried over.`,
  ].join(" ");
}
