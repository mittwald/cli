import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import type { ProcessRenderer } from "../../../rendering/process/process.js";
import Duration from "../../units/Duration.js";
import {
  activateAutoUpdates,
  activateAutoUpdatesForProject,
  autoUpdateState,
  listAppInstallationsByAutoUpdateState,
  selectPendingAutoUpdate,
  toSemVer,
  waitUntilAutoUpdateIsInstalled,
} from "./autoUpdates.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type AppAppVersion = MittwaldAPIV2.Components.Schemas.AppAppVersion;

function appVersion(
  id: string,
  externalVersion: string,
  extra: Partial<AppAppVersion> = {},
): AppAppVersion {
  return {
    appId: "app",
    id,
    externalVersion,
    internalVersion: externalVersion,
    docRoot: "/",
    docRootUserEditable: false,
    ...extra,
  };
}

function appInstallation(
  extra: Partial<AppAppInstallation> = {},
): AppAppInstallation {
  return {
    id: "inst-1",
    shortId: "a-111111",
    appId: "app",
    appName: "WordPress",
    appExternalVersion: "6.2.0",
    appVersion: { current: "v-6.2.0", desired: "v-6.2.0" },
    projectId: "project-1",
    description: "My blog",
    ...extra,
  } as AppAppInstallation;
}

function names(candidates: AppAppVersion[], constraint: string) {
  return selectPendingAutoUpdate(constraint, candidates)?.externalVersion;
}

describe("toSemVer", () => {
  it("keeps strict SemVer versions", () => {
    expect(toSemVer("6.2.1")).toBe("6.2.1");
    expect(toSemVer("6.2.1-rc.1")).toBe("6.2.1-rc.1");
  });

  it("coerces versions that are not strict SemVer", () => {
    expect(toSemVer("6.4")).toBe("6.4.0");
    expect(toSemVer("v13")).toBe("13.0.0");
    expect(toSemVer("2024.1.0.1")).toBe("2024.1.0");
  });

  it("returns undefined for versions that cannot be interpreted", () => {
    expect(toSemVer("latest")).toBeUndefined();
  });
});

describe("selectPendingAutoUpdate", () => {
  const candidates = [
    appVersion("v-6.2.1", "6.2.1"),
    appVersion("v-6.2.3", "6.2.3"),
    appVersion("v-6.3.0", "6.3.0"),
    appVersion("v-7.0.0", "7.0.0"),
  ];

  it("selects the highest patch update for a tilde constraint", () => {
    expect(names(candidates, "~6.2.0")).toBe("6.2.3");
  });

  it("selects the highest minor update for a caret constraint", () => {
    expect(names(candidates, "^6.2.0")).toBe("6.3.0");
  });

  it("selects the highest update for a wildcard constraint", () => {
    expect(names(candidates, "*")).toBe("7.0.0");
  });

  it("returns undefined when no candidate is in range", () => {
    expect(names(candidates, "^5.0.0")).toBeUndefined();
    expect(names([], "*")).toBeUndefined();
  });

  it("matches external versions that are not strict SemVer", () => {
    const loose = [appVersion("a", "5.1"), appVersion("b", "5.2")];
    expect(names(loose, "^5.0.0")).toBe("5.2");
  });

  it("breaks ties of coerced versions by the internal version", () => {
    const revisions = [
      appVersion("r1", "2024.1.0.1", { internalVersion: "2024.1.1" }),
      appVersion("r2", "2024.1.0.2", { internalVersion: "2024.1.2" }),
    ];
    expect(names(revisions, "~2024.1.0")).toBe("2024.1.0.2");
    expect(names([...revisions].reverse(), "~2024.1.0")).toBe("2024.1.0.2");
  });

  it("does not depend on the order of the candidates", () => {
    expect(names([...candidates].reverse(), "~6.2.0")).toBe("6.2.3");
  });

  it("skips candidates with a breaking note", () => {
    const withBreakingNote = [
      appVersion("v-6.2.1", "6.2.1"),
      appVersion("v-6.2.3", "6.2.3", {
        breakingNote: { faqLink: "https://example.com" },
      }),
    ];
    expect(names(withBreakingNote, "~6.2.0")).toBe("6.2.1");
  });
});

describe("autoUpdateState", () => {
  it("maps the installation fields to a state", () => {
    expect(autoUpdateState({ autoUpdatesActivated: true })).toBe("on");
    expect(autoUpdateState({ autoUpdatesActivated: false })).toBe("off");
    expect(autoUpdateState({})).toBe("off");
    expect(
      autoUpdateState({
        autoUpdatesActivated: false,
        autoUpdatesStoppedAfterFailure: true,
      }),
    ).toBe("stopped");
  });
});

function makeProcess(confirm = true) {
  const process = {
    start: jest.fn(),
    addStep: jest.fn(),
    runStep: jest.fn(
      async (
        _title: string,
        fn: (() => Promise<unknown>) | Promise<unknown>,
      ) => (typeof fn === "function" ? fn() : fn),
    ),
    addInfo: jest.fn(),
    addConfirmation: jest.fn(async () => confirm),
    addInput: jest.fn(),
    addSelect: jest.fn(),
    addCleanup: jest.fn(),
    complete: jest.fn(),
    error: jest.fn(),
  };

  return {
    process,
    renderer: process as unknown as ProcessRenderer,
    infos: () => process.addInfo.mock.calls.map((c) => String(c[0])),
  };
}

type ApiMock = (request?: unknown) => Promise<unknown>;

function makeApiClient(opts: {
  updateConstraint?: string;
  candidates?: AppAppVersion[];
  installations?: AppAppInstallation[];
}) {
  const versions: Record<string, AppAppVersion> = {
    "v-6.2.0": appVersion("v-6.2.0", "6.2.0", {
      updateConstraint: opts.updateConstraint,
    }),
  };

  const app = {
    getAppversion: jest.fn<ApiMock>(async (req) => ({
      status: 200,
      data: versions[(req as { appVersionId: string }).appVersionId],
    })),
    listUpdateCandidatesForAppversion: jest.fn<ApiMock>(async () => ({
      status: 200,
      data: opts.candidates ?? [],
    })),
    patchAppinstallation: jest.fn<ApiMock>(async () => ({ status: 204 })),
    listAppinstallations: jest.fn<ApiMock>(async () => ({
      status: 200,
      data: opts.installations ?? [],
    })),
    getAppinstallation: jest.fn<ApiMock>(),
  };
  const backup = {
    createProjectBackup: jest.fn<ApiMock>(async () => ({
      status: 201,
      data: { id: "backup-1" },
    })),
    getProjectBackup: jest.fn<ApiMock>(async () => ({
      status: 200,
      data: { id: "backup-1", status: "Completed" },
    })),
  };

  return {
    app,
    backup,
    client: { app, backup } as unknown as MittwaldAPIV2Client,
  };
}

describe("activateAutoUpdates", () => {
  const pendingCandidates = [appVersion("v-6.2.3", "6.2.3")];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("activates without prompt or backup when no update is pending", async () => {
    const api = makeApiClient({ updateConstraint: "~6.2.0", candidates: [] });
    const { process, renderer } = makeProcess();

    const result = await activateAutoUpdates(
      api.client,
      renderer,
      appInstallation(),
      { force: false, createBackup: true },
    );

    expect(result?.target).toBeUndefined();
    expect(process.addConfirmation).not.toHaveBeenCalled();
    expect(api.backup.createProjectBackup).not.toHaveBeenCalled();
    expect(api.app.patchAppinstallation).toHaveBeenCalledWith({
      appInstallationId: "inst-1",
      data: { autoUpdatesActivated: true },
    });
  });

  it("asks for confirmation and creates a backup when an update is pending", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: pendingCandidates,
    });
    const { process, renderer, infos } = makeProcess();

    const result = await activateAutoUpdates(
      api.client,
      renderer,
      appInstallation(),
      { force: false, createBackup: true },
    );

    expect(result?.target?.externalVersion).toBe("6.2.3");
    expect(infos().some((i) => i.includes("6.2.0 to 6.2.3"))).toBe(true);
    expect(process.addConfirmation).toHaveBeenCalledTimes(1);
    expect(api.backup.createProjectBackup).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "project-1" }),
    );
    expect(api.backup.getProjectBackup).toHaveBeenCalledWith({
      projectBackupId: "backup-1",
    });
    expect(api.app.patchAppinstallation).toHaveBeenCalledTimes(1);

    // the backup must be complete before automatic updates are activated
    const backupDone = api.backup.getProjectBackup.mock.invocationCallOrder[0];
    const patched = api.app.patchAppinstallation.mock.invocationCallOrder[0];
    expect(backupDone).toBeLessThan(patched);
  });

  it("skips the backup with createBackup=false", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: pendingCandidates,
    });
    const { process, renderer, infos } = makeProcess();

    await activateAutoUpdates(api.client, renderer, appInstallation(), {
      force: false,
      createBackup: false,
    });

    expect(process.addConfirmation).toHaveBeenCalledTimes(1);
    expect(infos().some((i) => i.includes("without a preceding backup"))).toBe(
      true,
    );
    expect(api.backup.createProjectBackup).not.toHaveBeenCalled();
    expect(api.app.patchAppinstallation).toHaveBeenCalledTimes(1);
  });

  it("skips the confirmation with force=true", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: pendingCandidates,
    });
    const { process, renderer } = makeProcess();

    await activateAutoUpdates(api.client, renderer, appInstallation(), {
      force: true,
      createBackup: true,
    });

    expect(process.addConfirmation).not.toHaveBeenCalled();
    expect(api.backup.createProjectBackup).toHaveBeenCalledTimes(1);
    expect(api.app.patchAppinstallation).toHaveBeenCalledTimes(1);
  });

  it("changes nothing when the confirmation is declined", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: pendingCandidates,
    });
    const { renderer } = makeProcess(false);

    const result = await activateAutoUpdates(
      api.client,
      renderer,
      appInstallation(),
      { force: false, createBackup: true },
    );

    expect(result).toBeUndefined();
    expect(api.backup.createProjectBackup).not.toHaveBeenCalled();
    expect(api.app.patchAppinstallation).not.toHaveBeenCalled();
  });

  it("shows the last failure when re-activating after a failed update", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: pendingCandidates,
    });
    const { renderer, infos } = makeProcess();

    await activateAutoUpdates(
      api.client,
      renderer,
      appInstallation({
        autoUpdatesActivated: false,
        autoUpdatesStoppedAfterFailure: true,
        lastAutoUpdateFailedAt: "2026-12-01T03:00:00Z",
        lastError: "database migration failed",
      }),
      { force: true, createBackup: true },
    );

    expect(
      infos().some(
        (i) =>
          i.includes("stopped after an update failed") &&
          i.includes("database migration failed"),
      ),
    ).toBe(true);
    expect(api.app.patchAppinstallation).toHaveBeenCalledWith({
      appInstallationId: "inst-1",
      data: { autoUpdatesActivated: true },
    });
  });

  it("fails if the app version does not support automatic updates", async () => {
    const api = makeApiClient({ updateConstraint: undefined });
    const { renderer } = makeProcess();

    await expect(
      activateAutoUpdates(api.client, renderer, appInstallation(), {
        force: true,
        createBackup: true,
      }),
    ).rejects.toThrow("does not support automatic updates");
    expect(api.app.listUpdateCandidatesForAppversion).not.toHaveBeenCalled();
    expect(api.app.patchAppinstallation).not.toHaveBeenCalled();
  });
});

describe("activateAutoUpdatesForProject", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("confirms once, creates a single backup and activates each installation", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      installations: [
        appInstallation({ id: "inst-1", shortId: "a-111111" }),
        appInstallation({ id: "inst-2", shortId: "a-222222" }),
      ],
    });
    api.app.listUpdateCandidatesForAppversion
      .mockResolvedValueOnce({
        status: 200,
        data: [appVersion("v-6.2.3", "6.2.3")],
      })
      .mockResolvedValueOnce({ status: 200, data: [] });
    const { process, renderer } = makeProcess();

    const result = await activateAutoUpdatesForProject(
      api.client,
      renderer,
      "project-1",
      { force: false, createBackup: true },
    );

    expect(result?.map((r) => r.appInstallation.id)).toEqual([
      "inst-1",
      "inst-2",
    ]);
    expect(api.app.listAppinstallations).toHaveBeenCalledWith({
      projectId: "project-1",
      queryParameters: expect.objectContaining({
        autoUpdatesSupported: true,
        autoUpdatesActivated: false,
      }),
    });
    expect(process.addConfirmation).toHaveBeenCalledTimes(1);
    expect(api.backup.createProjectBackup).toHaveBeenCalledTimes(1);
    expect(api.app.patchAppinstallation).toHaveBeenCalledTimes(2);
  });

  it("creates no backup when no update is pending", async () => {
    const api = makeApiClient({
      updateConstraint: "~6.2.0",
      candidates: [],
      installations: [appInstallation()],
    });
    const { renderer } = makeProcess();

    await activateAutoUpdatesForProject(api.client, renderer, "project-1", {
      force: true,
      createBackup: true,
    });

    expect(api.backup.createProjectBackup).not.toHaveBeenCalled();
    expect(api.app.patchAppinstallation).toHaveBeenCalledTimes(1);
  });
});

describe("listAppInstallationsByAutoUpdateState", () => {
  it("fetches all pages", async () => {
    const api = makeApiClient({});
    const page = (n: number) =>
      Array.from({ length: n }, (_, i) => appInstallation({ id: `i-${i}` }));
    api.app.listAppinstallations
      .mockResolvedValueOnce({ status: 200, data: page(2) })
      .mockResolvedValueOnce({ status: 200, data: page(2) })
      .mockResolvedValueOnce({ status: 200, data: page(1) });

    const result = await listAppInstallationsByAutoUpdateState(
      api.client,
      "project-1",
      { autoUpdatesActivated: true },
      2,
    );

    expect(result).toHaveLength(5);
    expect(
      api.app.listAppinstallations.mock.calls.map(
        (c) =>
          (c as unknown as [{ queryParameters: { skip: number } }])[0]
            .queryParameters.skip,
      ),
    ).toEqual([0, 2, 4]);
  });
});

describe("waitUntilAutoUpdateIsInstalled", () => {
  function installationResponse(extra: Partial<AppAppInstallation>) {
    return { status: 200, data: appInstallation(extra) };
  }

  it("does not finish before the backend has set the new desired version", async () => {
    const api = makeApiClient({});
    api.app.getAppinstallation
      // right after activation: desired version not updated yet
      .mockResolvedValueOnce(
        installationResponse({
          appVersion: { current: "v-6.2.0", desired: "v-6.2.0" },
        }),
      )
      // update in progress
      .mockResolvedValueOnce(
        installationResponse({
          appVersion: { current: "v-6.2.0", desired: "v-6.2.3" },
        }),
      )
      // update installed
      .mockResolvedValueOnce(
        installationResponse({
          appVersion: { current: "v-6.2.3", desired: "v-6.2.3" },
        }),
      );

    const result = await waitUntilAutoUpdateIsInstalled(
      api.client,
      "inst-1",
      "v-6.2.3",
      undefined,
      Duration.fromSeconds(10),
    );

    expect(result.appVersion.current).toBe("v-6.2.3");
    expect(api.app.getAppinstallation).toHaveBeenCalledTimes(3);
  }, 15000);

  it("fails when the automatic update fails", async () => {
    const api = makeApiClient({});
    api.app.getAppinstallation.mockResolvedValue(
      installationResponse({
        autoUpdatesActivated: false,
        autoUpdatesStoppedAfterFailure: true,
        lastAutoUpdateFailedAt: "2026-12-18T10:00:00Z",
        lastError: "boom",
      }),
    );

    await expect(
      waitUntilAutoUpdateIsInstalled(
        api.client,
        "inst-1",
        "v-6.2.3",
        "2026-12-01T03:00:00Z",
        Duration.fromSeconds(10),
      ),
    ).rejects.toThrow("boom");
  });

  it("ignores a failure from before the activation", async () => {
    const api = makeApiClient({});
    api.app.getAppinstallation
      // stale state from before the activation
      .mockResolvedValueOnce(
        installationResponse({
          autoUpdatesStoppedAfterFailure: true,
          lastAutoUpdateFailedAt: "2026-12-01T03:00:00Z",
        }),
      )
      .mockResolvedValueOnce(
        installationResponse({
          appVersion: { current: "v-6.2.3", desired: "v-6.2.3" },
          lastAutoUpdateFailedAt: "2026-12-01T03:00:00Z",
        }),
      );

    const result = await waitUntilAutoUpdateIsInstalled(
      api.client,
      "inst-1",
      "v-6.2.3",
      "2026-12-01T03:00:00Z",
      Duration.fromSeconds(10),
    );

    expect(result.appVersion.current).toBe("v-6.2.3");
  }, 15000);
});
