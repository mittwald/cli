import { Simplify } from "@mittwald/api-client-commons";
import { fetchAllPages } from "../../lib/apiutil/pagination.js";
import {
  projectFlags,
  withProjectId,
} from "../../lib/resources/project/flags.js";
import { ListBaseCommand } from "../../lib/basecommands/ListBaseCommand.js";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { SuccessfulResponse } from "../../lib/apiutil/SuccessfulResponse.js";
import { ListColumns } from "../../rendering/formatter/ListFormatter.js";
import { getAppVersionFromUuid } from "../../lib/resources/app/uuid.js";
import { isCustomAppInstallation } from "../../lib/resources/app/custom_installation.js";
import chalk from "chalk";
import { Flags } from "@oclif/core";
import { autoUpdateState } from "../../lib/resources/app/autoUpdates.js";

type ResponseItem = Simplify<
  MittwaldAPIV2.Paths.V2ProjectsProjectIdAppInstallations.Get.Responses.$200.Content.ApplicationJson[number]
>;

type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["app"]["listAppinstallations"]>
>;

type ExtendedResponseItem = ResponseItem & {
  /**
   * Human-readable version string shown in the list. This is the
   * `appExternalVersion` reported by the API, or `current => desired` while an
   * update is in progress.
   */
  versionLabel: string;
  /**
   * For a staging installation, the short ID of its source installation (or its
   * full ID, if the source is not part of the list).
   */
  stagingOf: string | undefined;
};

export default class List extends ListBaseCommand<
  typeof List,
  ResponseItem,
  Response
> {
  static description = "List installed apps in a project.";
  static examples = [
    {
      description:
        "List app installations where automatic updates could be activated",
      command:
        "<%= config.bin %> <%= command.id %> --auto-updates-supported --no-auto-updates-activated",
    },
  ];
  static flags = {
    ...ListBaseCommand.baseFlags,
    ...projectFlags,
    "auto-updates-activated": Flags.boolean({
      summary:
        "only list app installations with (or, when negated, without) activated automatic updates",
      allowNo: true,
      required: false,
    }),
    "auto-updates-supported": Flags.boolean({
      summary:
        "only list app installations that support (or, when negated, do not support) automatic updates",
      allowNo: true,
      required: false,
    }),
  };

  protected async getData(): Promise<ExtendedResponseItem[]> {
    const projectId = await withProjectId(
      this.apiClient,
      List,
      this.flags,
      this.args,
      this.config,
    );
    const apps = await fetchAllPages((page) =>
      this.apiClient.app.listAppinstallations({
        projectId,
        queryParameters: {
          autoUpdatesActivated: this.flags["auto-updates-activated"],
          autoUpdatesSupported: this.flags["auto-updates-supported"],
          ...page,
        },
      }),
    );

    return this.mapData(apps);
  }

  protected mapData(
    data: SuccessfulResponse<Response, 200>["data"],
  ): Promise<ExtendedResponseItem[]> {
    const shortIds = new Map(data.map((item) => [item.id, item.shortId]));
    const stagingOf = (item: ResponseItem) => {
      if (!item.staging || !item.sourceAppInstallationId) {
        return undefined;
      }
      return (
        shortIds.get(item.sourceAppInstallationId) ??
        item.sourceAppInstallationId
      );
    };

    return Promise.all(
      data.map(async (item) => ({
        ...item,
        versionLabel: await this.buildVersionLabel(item),
        stagingOf: stagingOf(item),
      })),
    );
  }

  /**
   * The list response already carries the external version of each
   * installation, so the app versions only need to be resolved while an update
   * is in progress and both the current and the desired version are shown.
   */
  private async buildVersionLabel(item: ResponseItem): Promise<string> {
    const { current, desired } = item.appVersion;
    if (current === undefined || current === desired) {
      return item.appExternalVersion;
    }

    const [currentVersion, desiredVersion] = await Promise.all([
      getAppVersionFromUuid(this.apiClient, item.appId, current),
      getAppVersionFromUuid(this.apiClient, item.appId, desired),
    ]);

    return `${currentVersion.externalVersion} => ${desiredVersion.externalVersion}`;
  }

  protected getColumns(data: ExtendedResponseItem[]) {
    return this.getColumnsExtended(data) as ListColumns<ResponseItem>;
  }

  protected getColumnsExtended(
    rows: ExtendedResponseItem[],
  ): ListColumns<ExtendedResponseItem> {
    const { id, shortId } = super.getColumns(rows);
    return {
      id,
      shortId,
      description: {
        // Only mark staging installations in the human-readable table, so the
        // description column of CSV/TSV output stays unchanged for scripts.
        get: (i) =>
          i.stagingOf && this.flags.output === "txt"
            ? `${i.description} ${chalk.dim(`(staging of ${i.stagingOf})`)}`
            : i.description,
      },
      app: {
        header: "Application",
        minWidth: 8,
        get: (i) => i.appName,
      },
      appVersion: {
        header: "Version",
        get: (i) => {
          if (isCustomAppInstallation(i.appId)) {
            return chalk.dim("n/a");
          }

          return i.versionLabel;
        },
      },
      status: {
        header: "Status",
        get: (i) => {
          if (i.appVersion.current === i.appVersion.desired) {
            return "up-to-date";
          }

          if (!i.appVersion.current) {
            return "installing";
          }

          return "updating";
        },
      },
      autoUpdates: {
        header: "Auto-updates",
        get: (i) => {
          if (isCustomAppInstallation(i.appId)) {
            return chalk.dim("n/a");
          }

          return autoUpdateState(i);
        },
      },
      installationPath: {
        header: "Installed in",
      },
    };
  }
}
