import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import semver from "semver";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { formatDateLocale } from "../../../rendering/textformat/formatDate.js";
import Duration from "../../units/Duration.js";
import { waitUntil } from "../../wait.js";
import { fetchAllPages } from "../../apiutil/pagination.js";
import {
  createProjectBackup,
  waitUntilProjectBackupIsCompleted,
} from "../backup/create.js";
import { getAppVersionFromUuid } from "./uuid.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type AppAppVersion = MittwaldAPIV2.Components.Schemas.AppAppVersion;

/** How long a backup created before activating automatic updates is kept. */
export const autoUpdateBackupRetention = Duration.fromSeconds(7 * 24 * 3600);

/** How long to wait for a backup created before activating automatic updates. */
export const autoUpdateBackupTimeout = Duration.fromSeconds(3600);

/** The automatic update situation of a single app installation. */
export interface PendingAutoUpdate {
  /**
   * The app version that is currently installed (or being installed, if the
   * installation is not finished yet).
   */
  currentAppVersion: AppAppVersion;

  /**
   * The SemVer constraint that update targets must satisfy; undefined if the
   * current app version does not support automatic updates.
   */
  updateConstraint: string | undefined;

  /**
   * The app version that would be installed right away when automatic updates
   * are activated; undefined if no update within the update range is pending.
   */
  target: AppAppVersion | undefined;
}

export interface AutoUpdateActivationOptions {
  /** Do not ask for confirmation before installing a pending update. */
  force: boolean;

  /** Create a project backup before installing a pending update. */
  createBackup: boolean;

  /** How long to wait for the project backup to complete. */
  backupTimeout?: Duration;
}

/** Determines if an app version supports automatic updates. */
export function supportsAutoUpdates(
  appVersion: Pick<AppAppVersion, "updateConstraint">,
): boolean {
  return (appVersion.updateConstraint ?? "").trim() !== "";
}

/**
 * Converts an (external) app version into a SemVer version. Versions that are
 * not strict SemVer (like "6.4" or "2024.1.0.1") are coerced.
 *
 * @returns The SemVer version, or undefined if the version cannot be
 *   interpreted as SemVer at all.
 */
export function toSemVer(version: string): string | undefined {
  return semver.valid(version) ?? semver.coerce(version)?.version;
}

/** An update candidate together with its external version as SemVer. */
interface UpdateCandidate {
  appVersion: AppAppVersion;
  version: string;
}

/**
 * Selects the update that would be installed automatically from a list of
 * update candidates: the highest candidate whose external version satisfies the
 * update constraint. Candidates with a breaking note are never installed
 * automatically.
 */
export function selectPendingAutoUpdate(
  updateConstraint: string,
  appVersions: AppAppVersion[],
): AppAppVersion | undefined {
  let newest: UpdateCandidate | undefined;

  for (const appVersion of appVersions) {
    const version = toSemVer(appVersion.externalVersion);
    if (version === undefined) {
      continue;
    }

    const candidate = { appVersion, version };
    const isWithinUpdateRange = semver.satisfies(version, updateConstraint);
    const hasBreakingChanges = Boolean(appVersion.breakingNote);
    const isNewerThanSelected =
      newest === undefined || compareCandidates(candidate, newest) > 0;

    if (isWithinUpdateRange && !hasBreakingChanges && isNewerThanSelected) {
      newest = candidate;
    }
  }

  return newest?.appVersion;
}

/**
 * Compares two update candidates by their (coerced) external version. Since
 * coercion drops a fourth version component (both "2024.1.0.1" and "2024.1.0.2"
 * become "2024.1.0"), ties are broken by the internal version.
 */
function compareCandidates(a: UpdateCandidate, b: UpdateCandidate): number {
  const byVersion = semver.compare(a.version, b.version);
  if (byVersion !== 0) {
    return byVersion;
  }

  const aInternal = toSemVer(a.appVersion.internalVersion);
  const bInternal = toSemVer(b.appVersion.internalVersion);
  if (!aInternal || !bInternal) {
    return 0;
  }

  return semver.compare(aInternal, bInternal);
}

/**
 * Determines the update range of an app installation, and the update that would
 * be installed right away when automatic updates are activated.
 */
export async function getPendingAutoUpdate(
  apiClient: MittwaldAPIV2Client,
  appInstallation: AppAppInstallation,
): Promise<PendingAutoUpdate> {
  const { appId } = appInstallation;
  const baseAppVersionId =
    appInstallation.appVersion.current ?? appInstallation.appVersion.desired;
  const currentAppVersion = await getAppVersionFromUuid(
    apiClient,
    appId,
    baseAppVersionId,
  );

  if (!supportsAutoUpdates(currentAppVersion)) {
    return {
      currentAppVersion,
      updateConstraint: undefined,
      target: undefined,
    };
  }

  const updateConstraint = currentAppVersion.updateConstraint as string;
  const candidates = await apiClient.app.listUpdateCandidatesForAppversion({
    appId,
    baseAppVersionId,
  });
  assertStatus(candidates, 200);

  return {
    currentAppVersion,
    updateConstraint,
    target: selectPendingAutoUpdate(updateConstraint, candidates.data),
  };
}

/** Activates or deactivates automatic updates for an app installation. */
export async function setAutoUpdatesActivated(
  apiClient: MittwaldAPIV2Client,
  appInstallationId: string,
  activated: boolean,
): Promise<void> {
  const response = await apiClient.app.patchAppinstallation({
    appInstallationId,
    data: { autoUpdatesActivated: activated },
  });
  assertStatus(response, 204);
}

/**
 * Lists all app installations of a project (across all pages) that match the
 * given automatic update filters.
 */
export async function listAppInstallationsByAutoUpdateState(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  filter: { autoUpdatesSupported?: boolean; autoUpdatesActivated?: boolean },
  pageSize?: number,
): Promise<AppAppInstallation[]> {
  return fetchAllPages(async (page) => {
    const response = await apiClient.app.listAppinstallations({
      projectId,
      queryParameters: { ...filter, ...page },
    });
    assertStatus(response, 200);

    return response.data;
  }, pageSize);
}

export type AutoUpdateState = "on" | "off" | "stopped";

/**
 * Summarizes the automatic update setting of an app installation, without
 * additional API calls; "stopped" means that automatic updates were stopped
 * after a failed update.
 */
export function autoUpdateState(
  appInstallation: Pick<
    AppAppInstallation,
    "autoUpdatesActivated" | "autoUpdatesStoppedAfterFailure"
  >,
): AutoUpdateState {
  if (appInstallation.autoUpdatesActivated) {
    return "on";
  }

  if (appInstallation.autoUpdatesStoppedAfterFailure) {
    return "stopped";
  }

  return "off";
}

/** Builds a short, human-readable label for an app installation. */
export function describeAppInstallation(
  appInstallation: AppAppInstallation,
): string {
  return `${appInstallation.appName} "${appInstallation.description}" (${appInstallation.shortId})`;
}

function addFailureInfo(
  process: ProcessRenderer,
  appInstallation: AppAppInstallation,
) {
  if (!appInstallation.autoUpdatesStoppedAfterFailure) {
    return;
  }

  const failedAt = appInstallation.lastAutoUpdateFailedAt
    ? ` at ${formatDateLocale(appInstallation.lastAutoUpdateFailedAt)}`
    : "";
  const lastError = appInstallation.lastError
    ? `: ${appInstallation.lastError}`
    : "";

  process.addInfo(
    `automatic updates of ${describeAppInstallation(appInstallation)} were stopped after an update failed${failedAt}${lastError}; the same update will most likely be tried again`,
  );
}

/**
 * Determines the pending automatic update of an app installation, and fails if
 * the installed app version does not support automatic updates.
 */
export async function checkAutoUpdateActivation(
  apiClient: MittwaldAPIV2Client,
  appInstallation: AppAppInstallation,
): Promise<PendingAutoUpdate> {
  const pending = await getPendingAutoUpdate(apiClient, appInstallation);
  if (pending.updateConstraint === undefined) {
    throw new Error(
      `${describeAppInstallation(appInstallation)} does not support automatic updates in version ${pending.currentAppVersion.externalVersion}`,
    );
  }

  return pending;
}

/** Creates a project backup and waits until it is completed. */
export async function createBackupBeforeAutoUpdate(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  projectId: string,
  timeout: Duration = autoUpdateBackupTimeout,
): Promise<void> {
  const backup = await process.runStep("creating project backup", () =>
    createProjectBackup(apiClient, projectId, {
      description: "before activating automatic app updates",
      expires: autoUpdateBackupRetention.fromNow(),
    }),
  );

  await process.runStep("waiting for project backup to be complete", () =>
    waitUntilProjectBackupIsCompleted(apiClient, backup.id, timeout),
  );
}

/**
 * Runs all steps that need to happen before automatic updates are activated for
 * an app installation:
 *
 * 1. Fail if the installed app version does not support automatic updates.
 * 2. Determine the pending update within the update range.
 * 3. Show the last failure, if automatic updates were stopped after one.
 * 4. If an update is pending, ask for confirmation (unless `force` is set), and
 *    create a project backup (if `createBackup` is set).
 *
 * @returns The pending automatic update, or undefined if the user declined.
 */
export async function prepareAutoUpdateActivation(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  appInstallation: AppAppInstallation,
  { force, createBackup, backupTimeout }: AutoUpdateActivationOptions,
): Promise<PendingAutoUpdate | undefined> {
  const pending = await process.runStep("checking for pending updates", () =>
    checkAutoUpdateActivation(apiClient, appInstallation),
  );

  addFailureInfo(process, appInstallation);

  if (!pending.target) {
    return pending;
  }

  process.addInfo(
    `${describeAppInstallation(appInstallation)} will be updated from ${pending.currentAppVersion.externalVersion} to ${pending.target.externalVersion} right away when automatic updates are activated` +
      (createBackup ? "" : ", without a preceding backup"),
  );

  const confirmed = await confirmUnlessForced(
    process,
    force,
    createBackup
      ? "create a project backup and activate automatic updates?"
      : "activate automatic updates without a backup?",
  );
  if (!confirmed) {
    return undefined;
  }

  if (createBackup) {
    await createBackupBeforeAutoUpdate(
      apiClient,
      process,
      appInstallation.projectId,
      backupTimeout,
    );
  }

  return pending;
}

async function confirmUnlessForced(
  process: ProcessRenderer,
  force: boolean,
  question: string,
): Promise<boolean> {
  return force || (await process.addConfirmation(question));
}

/**
 * Activates automatic updates for an app installation; see
 * `prepareAutoUpdateActivation` for the steps that precede the activation.
 *
 * @returns The pending automatic update, or undefined if the user declined.
 */
export async function activateAutoUpdates(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  appInstallation: AppAppInstallation,
  options: AutoUpdateActivationOptions,
): Promise<PendingAutoUpdate | undefined> {
  const pending = await prepareAutoUpdateActivation(
    apiClient,
    process,
    appInstallation,
    options,
  );
  if (!pending) {
    return undefined;
  }

  await process.runStep("activating automatic updates", () =>
    setAutoUpdatesActivated(apiClient, appInstallation.id, true),
  );

  return pending;
}

export interface ProjectAutoUpdateActivation {
  appInstallation: AppAppInstallation;
  pending: PendingAutoUpdate;
}

/**
 * Activates automatic updates for all app installations of a project that
 * support them and do not have them activated yet. Asks for confirmation once
 * (unless `force` is set), and creates a single project backup before the first
 * activation if at least one installation has a pending update (if
 * `createBackup` is set).
 *
 * @returns The affected app installations, or undefined if the user declined.
 */
export async function activateAutoUpdatesForProject(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  projectId: string,
  { force, createBackup, backupTimeout }: AutoUpdateActivationOptions,
): Promise<ProjectAutoUpdateActivation[] | undefined> {
  const activations = await process.runStep(
    "checking app installations and pending updates",
    () => findAutoUpdateActivationsForProject(apiClient, projectId),
  );

  if (activations.length === 0) {
    process.addInfo(
      "no app installations found that support automatic updates and do not have them activated",
    );
    return [];
  }

  activations.forEach((activation) => addActivationInfo(process, activation));

  const anyUpdatePending = activations.some((a) => a.pending.target);
  const needsBackup = createBackup && anyUpdatePending;

  const confirmed = await confirmUnlessForced(
    process,
    force,
    `${needsBackup ? "create a project backup and " : ""}activate automatic updates for ${activations.length} app installation(s)?`,
  );
  if (!confirmed) {
    return undefined;
  }

  if (needsBackup) {
    await createBackupBeforeAutoUpdate(
      apiClient,
      process,
      projectId,
      backupTimeout,
    );
  }

  await setAutoUpdatesActivatedForEach(
    apiClient,
    process,
    activations.map((a) => a.appInstallation),
    true,
  );

  return activations;
}

/**
 * Finds the app installations of a project for which automatic updates can be
 * activated, together with their pending automatic update.
 */
async function findAutoUpdateActivationsForProject(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
): Promise<ProjectAutoUpdateActivation[]> {
  const appInstallations = await listAppInstallationsByAutoUpdateState(
    apiClient,
    projectId,
    { autoUpdatesSupported: true, autoUpdatesActivated: false },
  );

  const activations = await Promise.all(
    appInstallations.map(async (appInstallation) => ({
      appInstallation,
      pending: await getPendingAutoUpdate(apiClient, appInstallation),
    })),
  );

  return activations.filter((a) => a.pending.updateConstraint !== undefined);
}

function addActivationInfo(
  process: ProcessRenderer,
  { appInstallation, pending }: ProjectAutoUpdateActivation,
) {
  const { currentAppVersion, target } = pending;
  const name = describeAppInstallation(appInstallation);

  process.addInfo(
    target
      ? `${name}: will be updated from ${currentAppVersion.externalVersion} to ${target.externalVersion} right away`
      : `${name}: no pending update (${currentAppVersion.externalVersion})`,
  );
  addFailureInfo(process, appInstallation);
}

async function setAutoUpdatesActivatedForEach(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  appInstallations: AppAppInstallation[],
  activated: boolean,
): Promise<void> {
  const action = activated ? "activating" : "deactivating";

  for (const appInstallation of appInstallations) {
    await process.runStep(
      `${action} automatic updates for ${describeAppInstallation(appInstallation)}`,
      () => setAutoUpdatesActivated(apiClient, appInstallation.id, activated),
    );
  }
}

/**
 * Deactivates automatic updates for all app installations of a project that
 * have them activated. Asks for confirmation once, unless `force` is set.
 *
 * @returns The affected app installations, or undefined if the user declined.
 */
export async function deactivateAutoUpdatesForProject(
  apiClient: MittwaldAPIV2Client,
  process: ProcessRenderer,
  projectId: string,
  { force }: { force: boolean },
): Promise<AppAppInstallation[] | undefined> {
  const appInstallations = await process.runStep(
    "listing app installations with automatic updates",
    () =>
      listAppInstallationsByAutoUpdateState(apiClient, projectId, {
        autoUpdatesActivated: true,
      }),
  );

  if (appInstallations.length === 0) {
    process.addInfo(
      "no app installations found that have automatic updates activated",
    );
    return [];
  }

  appInstallations.forEach((i) => process.addInfo(describeAppInstallation(i)));

  const confirmed = await confirmUnlessForced(
    process,
    force,
    `deactivate automatic updates for ${appInstallations.length} app installation(s)?`,
  );
  if (!confirmed) {
    return undefined;
  }

  await setAutoUpdatesActivatedForEach(
    apiClient,
    process,
    appInstallations,
    false,
  );

  return appInstallations;
}

/**
 * Waits until a pending automatic update has been installed after activating
 * automatic updates.
 *
 * Right after activation, `appVersion.current == appVersion.desired` may still
 * hold, because the backend has not set the new desired version yet. So this
 * waits until the desired version is the expected target, and the current
 * version has caught up with it.
 *
 * @param apiClient
 * @param appInstallationId
 * @param targetAppVersionId The expected update target, as returned by
 *   `getPendingAutoUpdate`.
 * @param previousFailedAt The `lastAutoUpdateFailedAt` value from before the
 *   activation; used to detect a failure of this update.
 * @param timeout
 */
export async function waitUntilAutoUpdateIsInstalled(
  apiClient: MittwaldAPIV2Client,
  appInstallationId: string,
  targetAppVersionId: string,
  previousFailedAt: string | undefined,
  timeout: Duration,
): Promise<AppAppInstallation> {
  return await waitUntil(async () => {
    const response = await apiClient.app.getAppinstallation({
      appInstallationId,
    });
    if (response.status !== 200) {
      return null;
    }

    const appInstallation = response.data;
    if (
      appInstallation.autoUpdatesStoppedAfterFailure &&
      appInstallation.lastAutoUpdateFailedAt !== previousFailedAt
    ) {
      throw new Error(
        `the automatic update failed and automatic updates were stopped${appInstallation.lastError ? `: ${appInstallation.lastError}` : ""}`,
      );
    }

    const { current, desired } = appInstallation.appVersion;
    if (desired === targetAppVersionId && current === desired) {
      return appInstallation;
    }

    return null;
  }, timeout);
}
