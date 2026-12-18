import { MittwaldAPIV2 } from "@mittwald/api-client";
import { Response, Simplify } from "@mittwald/api-client-commons";
import chalk from "chalk";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import {
  projectFlags,
  withProjectId,
} from "../../../lib/resources/project/flags.js";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import {
  isStagingInstallation,
  listAppInstallations,
} from "../../../lib/resources/app/staging.js";

type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

type StagingItem = Simplify<
  AppInstallation & {
    source: AppInstallation | undefined;
    domain: string | undefined;
  }
>;

export default class List extends ListBaseCommand<
  typeof List,
  StagingItem,
  Response
> {
  static description = "List the staging installations of a project";
  static flags = {
    ...ListBaseCommand.baseFlags,
    ...projectFlags,
  };

  protected async getData(): Promise<StagingItem[]> {
    const projectId = await withProjectId(
      this.apiClient,
      List,
      this.flags,
      this.args,
      this.config,
    );
    const installations = await listAppInstallations(this.apiClient, projectId);
    const byId = new Map(installations.map((i) => [i.id, i]));

    return installations.filter(isStagingInstallation).map((staging) => ({
      ...staging,
      source: staging.sourceAppInstallationId
        ? byId.get(staging.sourceAppInstallationId)
        : undefined,
      domain: staging.userInputs.find((input) => input.name === "host")?.value,
    }));
  }

  protected getColumns(rows: StagingItem[]): ListColumns<StagingItem> {
    const { id, shortId } = super.getColumns(rows);
    return {
      id,
      shortId,
      description: {},
      source: {
        header: "Staging of",
        get: (i) =>
          i.source
            ? `${i.source.shortId} (${i.source.description})`
            : (i.sourceAppInstallationId ?? chalk.dim("unknown")),
      },
      app: {
        header: "Application",
        get: (i) => `${i.appName} ${i.appExternalVersion}`,
      },
      status: {
        header: "Status",
        get: (i) => i.phase,
      },
      domain: {
        header: "Domain",
        get: (i) => i.domain ?? chalk.dim("none"),
      },
      installationPath: {
        header: "Installed in",
      },
    };
  }
}
