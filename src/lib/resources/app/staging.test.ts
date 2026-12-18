import { describe, expect, it, jest } from "@jest/globals";
import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  assertStagingCanBeRequested,
  describeIngressTarget,
  findStagingOf,
  getAppInstallationIfExists,
  hostnameFromDomain,
  isStagingOperationComplete,
  isStagingReady,
  resolveStagingInstallation,
  rootPathPointsTo,
  waitUntilStagingOperationCompleted,
} from "./staging.js";
import Duration from "../../units/Duration.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;
type IngressIngress = MittwaldAPIV2.Components.Schemas.IngressIngress;

const projectId = "p-1";
const sourceId = "11111111-1111-1111-1111-111111111111";
const stagingId = "22222222-2222-2222-2222-222222222222";
const ingressId = "33333333-3333-3333-3333-333333333333";

function installation(overrides: Partial<AppInstallation>): AppInstallation {
  return {
    id: sourceId,
    shortId: "a-source",
    description: "My Shop",
    projectId,
    appId: "app-1",
    phase: "ready",
    linkedDatabases: [],
    userInputs: [],
    ...overrides,
  } as AppInstallation;
}

const source = installation({});
const staging = installation({
  id: stagingId,
  shortId: "a-staging",
  description: "Staging: My Shop",
  staging: true,
  sourceAppInstallationId: sourceId,
});

function ingressWithRootTarget(
  target: IngressIngress["paths"][number]["target"],
): Pick<IngressIngress, "paths"> {
  return { paths: [{ path: "/", target }] };
}

function notFound() {
  return { response: { status: 404, data: {} } };
}

/**
 * Builds an API client whose `getAppinstallation` answers with the given
 * results for each installation, one per call; the last result repeats.
 */
function mockClient(opts: {
  installations?: Record<string, (AppInstallation | "404")[]>;
  list?: AppInstallation[];
  ingresses?: Pick<IngressIngress, "paths">[];
}) {
  const calls: Record<string, number> = {};
  const next = <T>(key: string, results: T[]): T => {
    const n = calls[key] ?? 0;
    calls[key] = n + 1;
    return results[Math.min(n, results.length - 1)];
  };

  const getAppinstallation = jest.fn(
    async ({ appInstallationId }: { appInstallationId: string }) => {
      const results = opts.installations?.[appInstallationId];
      if (!results) {
        throw notFound();
      }
      const result = next(appInstallationId, results);
      if (result === "404") {
        throw notFound();
      }
      return { status: 200, data: result };
    },
  );

  const apiClient = {
    app: {
      getAppinstallation,
      listAppinstallations: jest.fn(async () => ({
        status: 200,
        data: opts.list ?? [],
      })),
    },
    domain: {
      ingressGetIngress: jest.fn(async () => ({
        status: 200,
        data: next("ingress", opts.ingresses ?? []),
      })),
    },
  } as unknown as MittwaldAPIV2Client;

  return { apiClient, getAppinstallation };
}

describe("isStagingOperationComplete", () => {
  it("is not complete while the installation is a staging installation", () => {
    expect(isStagingOperationComplete(staging)).toBe(false);
  });

  it("is not complete while the installation still has a source", () => {
    expect(
      isStagingOperationComplete({
        staging: false,
        sourceAppInstallationId: sourceId,
      }),
    ).toBe(false);
  });

  it("is complete once the installation is a regular installation", () => {
    expect(isStagingOperationComplete({ staging: false })).toBe(true);
    expect(isStagingOperationComplete({})).toBe(true);
  });
});

describe("findStagingOf", () => {
  it("finds the installation whose source is the given installation", () => {
    expect(findStagingOf([source, staging], sourceId)).toBe(staging);
  });

  it("returns undefined if there is no staging installation", () => {
    expect(findStagingOf([source], sourceId)).toBeUndefined();
  });
});

describe("assertStagingCanBeRequested", () => {
  const app = { name: "Shopware", stagingAllowed: true };

  it("accepts a regular installation of an app that allows staging", () => {
    expect(() =>
      assertStagingCanBeRequested(source, app, undefined),
    ).not.toThrow();
  });

  it("rejects a staging installation as source", () => {
    expect(() => assertStagingCanBeRequested(staging, app, undefined)).toThrow(
      /is a staging installation itself/,
    );
  });

  it("rejects apps that do not allow staging", () => {
    expect(() =>
      assertStagingCanBeRequested(
        source,
        { ...app, stagingAllowed: false },
        undefined,
      ),
    ).toThrow(/does not support staging/);
  });

  it("rejects a source that already has a staging installation, naming it", () => {
    expect(() => assertStagingCanBeRequested(source, app, staging)).toThrow(
      /already has a staging installation: "Staging: My Shop" \(a-staging\)/,
    );
  });
});

describe("hostnameFromDomain", () => {
  it("accepts plain hostnames", () => {
    expect(hostnameFromDomain("staging.example.com")).toBe(
      "staging.example.com",
    );
  });

  it("extracts the hostname from URLs", () => {
    expect(hostnameFromDomain("https://Staging.Example.com/path")).toBe(
      "staging.example.com",
    );
  });

  it("rejects invalid domains", () => {
    expect(() => hostnameFromDomain("https://")).toThrow(/not a valid domain/);
  });
});

describe("virtual host targets", () => {
  it("detects a root path pointing to the installation", () => {
    const ingress = ingressWithRootTarget({ installationId: stagingId });
    expect(rootPathPointsTo(ingress, stagingId)).toBe(true);
    expect(rootPathPointsTo(ingress, sourceId)).toBe(false);
  });

  it("does not treat the default page as a target", () => {
    expect(describeIngressTarget({ useDefaultPage: true })).toBeUndefined();
    expect(describeIngressTarget(undefined)).toBeUndefined();
  });

  it("describes other targets", () => {
    expect(describeIngressTarget({ url: "https://example.com" })).toBe(
      "a redirect to https://example.com",
    );
    expect(describeIngressTarget({ installationId: sourceId })).toContain(
      sourceId,
    );
  });
});

describe("getAppInstallationIfExists", () => {
  it("resolves to undefined for installations that do not exist (yet)", async () => {
    const { apiClient } = mockClient({});
    await expect(
      getAppInstallationIfExists(apiClient, stagingId),
    ).resolves.toBeUndefined();
  });

  it("rethrows other errors", async () => {
    const error = { response: { status: 403, data: {} } };
    const apiClient = {
      app: {
        getAppinstallation: jest.fn(async () => {
          throw error;
        }),
      },
    } as unknown as MittwaldAPIV2Client;

    await expect(getAppInstallationIfExists(apiClient, stagingId)).rejects.toBe(
      error,
    );
  });
});

describe("resolveStagingInstallation", () => {
  it("resolves a staging installation and its source", async () => {
    const { apiClient } = mockClient({
      installations: { [stagingId]: [staging], [sourceId]: [source] },
    });

    const resolved = await resolveStagingInstallation(apiClient, stagingId, {
      acceptSource: false,
    });

    expect(resolved).toEqual({
      staging,
      source,
      resolvedFromSource: false,
    });
  });

  it("resolves the staging installation of a source when accepted", async () => {
    const { apiClient } = mockClient({
      installations: { [sourceId]: [source] },
      list: [source, staging],
    });

    const resolved = await resolveStagingInstallation(apiClient, sourceId, {
      acceptSource: true,
    });

    expect(resolved).toEqual({ staging, source, resolvedFromSource: true });
  });

  it("names the staging installation when a source is not accepted", async () => {
    const { apiClient } = mockClient({
      installations: { [sourceId]: [source] },
      list: [source, staging],
    });

    await expect(
      resolveStagingInstallation(apiClient, sourceId, { acceptSource: false }),
    ).rejects.toThrow(/Its staging installation is "Staging: My Shop"/);
  });

  it("fails for installations that neither are nor have a staging", async () => {
    const { apiClient } = mockClient({
      installations: { [sourceId]: [source] },
      list: [source],
    });

    await expect(
      resolveStagingInstallation(apiClient, sourceId, { acceptSource: true }),
    ).rejects.toThrow(/has no staging installation/);
  });
});

describe("isStagingReady", () => {
  it("follows the asynchronous creation until the virtual host points to the staging", async () => {
    // Models the API: the staging installation cannot be read right after it
    // was requested, then is pending while the files are copied, and the
    // virtual host is only pointed to it a moment after it turned ready.
    const { apiClient } = mockClient({
      installations: {
        [stagingId]: [
          "404",
          installation({ ...staging, phase: "pending" }),
          staging,
        ],
      },
      ingresses: [
        ingressWithRootTarget({ useDefaultPage: true }),
        ingressWithRootTarget({ installationId: stagingId }),
      ],
    });

    const poll = () => isStagingReady(apiClient, stagingId, ingressId);

    expect(await poll()).toBe(false); // not readable yet
    expect(await poll()).toBe(false); // pending
    expect(await poll()).toBe(false); // ready, virtual host not assigned yet
    expect(await poll()).toBe(true);
  });

  it("only waits for the installation when there is no virtual host", async () => {
    const { apiClient } = mockClient({
      installations: {
        [stagingId]: [installation({ ...staging, phase: "pending" }), staging],
      },
    });

    expect(await isStagingReady(apiClient, stagingId, undefined)).toBe(false);
    expect(await isStagingReady(apiClient, stagingId, undefined)).toBe(true);
  });
});

describe("waitUntilStagingOperationCompleted", () => {
  it("resolves once the installation is no longer a staging installation", async () => {
    const { apiClient } = mockClient({
      installations: { [stagingId]: [installation({ id: stagingId })] },
    });

    await expect(
      waitUntilStagingOperationCompleted(
        apiClient,
        staging,
        "promotion",
        Duration.fromSeconds(10),
      ),
    ).resolves.toBeUndefined();
  });

  it("says that the operation may have failed when it times out", async () => {
    const { apiClient } = mockClient({
      installations: { [stagingId]: [staging] },
    });

    await expect(
      waitUntilStagingOperationCompleted(
        apiClient,
        staging,
        "detachment",
        Duration.fromSeconds(0),
      ),
    ).rejects.toThrow(/may still be running, or it may have failed/);
  });
});
