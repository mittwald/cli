import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { getAppInstallationFromUuid } from "../resources/app/uuid.js";
import { fetchAllPages } from "../apiutil/pagination.js";

type AppLinkedDatabase = MittwaldAPIV2.Components.Schemas.AppLinkedDatabase;

export type LinkedDatabaseSummary = {
  databaseId: string;
  purpose: string;
  kind: "mysql" | "redis" | "unknown";
  name?: string;
};

export type AppSummary = {
  installationId: string;
  installationShortId?: string;
  appId: string;
  appName: string;
  installationPath: string;
  linkedDatabases: LinkedDatabaseSummary[];
};

export type StackSummary = {
  id: string;
  shortId?: string;
  description?: string;
  services: number;
  volumes: number;
};

export type ContainerSummary = {
  id: string;
  shortId?: string;
  name: string;
  status: string;
  stackId?: string;
};

export type ResolvedProjectContext = {
  projectId?: string;
  resolvedFrom?: "project-id" | "installation-id";
  unavailableReason?: string;
};

export type ProjectOverview = {
  projectId?: string;
  projectShortId?: string;
  projectName?: string;
  resolvedFrom?: "project-id" | "installation-id";
  apps: AppSummary[];
  stacks: StackSummary[];
  containers: ContainerSummary[];
  unavailableReason?: string;
  warnings?: string[];
};

async function fetchDatabaseLookup(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  warnings: string[],
): Promise<Map<string, { name: string; kind: "mysql" | "redis" }>> {
  const databaseById = new Map<
    string,
    { name: string; kind: "mysql" | "redis" }
  >();

  try {
    const mysqlResponse = await apiClient.database.listMysqlDatabases({
      projectId,
    });
    assertStatus(mysqlResponse, 200);
    for (const db of mysqlResponse.data) {
      databaseById.set(db.id, { name: db.name, kind: "mysql" });
    }
  } catch {
    warnings.push("Could not fetch MySQL databases for project overview.");
  }

  try {
    const redisResponse = await apiClient.database.listRedisDatabases({
      projectId,
    });
    assertStatus(redisResponse, 200);
    for (const db of redisResponse.data) {
      databaseById.set(db.id, { name: db.name, kind: "redis" });
    }
  } catch {
    warnings.push("Could not fetch Redis databases for project overview.");
  }

  return databaseById;
}

async function fetchStacksAndContainers(
  apiClient: MittwaldAPIV2Client,
  projectId: string,
  warnings: string[],
): Promise<{ stacks: StackSummary[]; containers: ContainerSummary[] }> {
  try {
    const stackItems = await fetchAllPages((page) =>
      apiClient.container.listStacks({
        projectId,
        queryParameters: page,
      }),
    );

    const stacks: StackSummary[] = stackItems.map((stack) => ({
      id: stack.id,
      shortId: (stack as { shortId?: string }).shortId,
      description: stack.description,
      services: stack.services?.length ?? 0,
      volumes: stack.volumes?.length ?? 0,
    }));

    const containers: ContainerSummary[] = stackItems.flatMap((stack) =>
      (stack.services ?? []).map((service) => ({
        id: service.id,
        shortId: service.shortId,
        name: service.serviceName,
        status: service.status,
        stackId: service.stackId,
      })),
    );

    return { stacks, containers };
  } catch {
    warnings.push("Could not fetch container stacks for project overview.");
    return { stacks: [], containers: [] };
  }
}

export type OverviewEntryData = {
  shortId?: string;
  name: string;
  status: string;
  id: string;
};

export function formatOverviewEntry({
  shortId,
  name,
  status,
  id,
}: OverviewEntryData): string {
  if (shortId) {
    return `${name} (${shortId}): ${status} (${id})`;
  } else {
    return `${name}: ${status} (${id})`;
  }
}

export async function resolveProjectContext(
  apiClient: MittwaldAPIV2Client,
  contextProjectId: string | undefined,
  installationId: string | undefined,
): Promise<ResolvedProjectContext> {
  if (contextProjectId) {
    return { projectId: contextProjectId, resolvedFrom: "project-id" };
  }

  if (!installationId) {
    return {
      unavailableReason:
        "no project-id in context and no installation-id to derive it from",
    };
  }

  try {
    const installation = await getAppInstallationFromUuid(
      apiClient,
      installationId,
    );
    return {
      projectId: installation.projectId,
      resolvedFrom: "installation-id",
    };
  } catch {
    return {
      unavailableReason: "could not resolve project from installation-id",
    };
  }
}

export async function fetchProjectOverview(
  apiClient: MittwaldAPIV2Client,
  resolvedProject: ResolvedProjectContext,
): Promise<ProjectOverview> {
  const { projectId, resolvedFrom, unavailableReason } = resolvedProject;
  const warnings: string[] = [];

  if (!projectId) {
    return {
      apps: [],
      stacks: [],
      containers: [],
      unavailableReason: unavailableReason ?? "project could not be resolved",
      warnings,
    };
  }

  try {
    const [projectResponse, appInstallations] = await Promise.all([
      apiClient.project.getProject({
        projectId,
      }),
      fetchAllPages((page) =>
        apiClient.app.listAppinstallations({
          projectId,
          queryParameters: page,
        }),
      ),
    ]);
    assertStatus(projectResponse, 200);

    const [databaseById, stackAndContainerData] = await Promise.all([
      fetchDatabaseLookup(apiClient, projectId, warnings),
      fetchStacksAndContainers(apiClient, projectId, warnings),
    ]);

    const apps: AppSummary[] = appInstallations.map((installation) => {
      const linkedDatabases: LinkedDatabaseSummary[] =
        installation.linkedDatabases.map((linked: AppLinkedDatabase) => {
          const resolved = databaseById.get(linked.databaseId);
          return {
            databaseId: linked.databaseId,
            purpose: linked.purpose,
            kind: resolved?.kind ?? "unknown",
            name: resolved?.name,
          };
        });

      return {
        installationId: installation.id,
        installationShortId: installation.shortId,
        appId: installation.appId,
        appName: installation.appName || installation.appId,
        installationPath: installation.installationPath,
        linkedDatabases,
      };
    });

    return {
      projectId,
      projectShortId: (projectResponse.data as { shortId?: string }).shortId,
      projectName: projectResponse.data.description,
      resolvedFrom,
      apps,
      stacks: stackAndContainerData.stacks,
      containers: stackAndContainerData.containers,
      warnings,
    };
  } catch {
    warnings.push(
      "Could not fetch project-level context data with current access/context.",
    );

    return {
      projectId,
      resolvedFrom,
      apps: [],
      stacks: [],
      containers: [],
      unavailableReason:
        "project-level data could not be fetched with current access/context",
      warnings,
    };
  }
}
