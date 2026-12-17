import type { HeadlessHints } from "../../lib/headless/hints.js";
import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { Args } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import { validate as validateUuid } from "uuid";
import { MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  getAppNameFromUuid,
  getAppUuidFromAppName,
} from "../../lib/resources/app/uuid.js";

type AppVersionsInfo = {
  appId: string;
  appName: string;
  versions: string[];
};

export default class AppVersions extends BaseCommand {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static description = "List supported Apps and Versions";
  static args = {
    app: Args.string({
      description: "name of specific app to get versions for",
      required: false,
    }),
  };

  public async headlessResult(): Promise<unknown> {
    const { args } = await this.parse(AppVersions);
    const apps: AppVersionsInfo[] = [];
    for (const appUuid of await this.getAppUuids(args.app)) {
      apps.push(await this.loadAppVersions(appUuid));
    }
    return apps;
  }

  async run(): Promise<void> {
    const { args } = await this.parse(AppVersions);

    for (const appUuid of await this.getAppUuids(args.app)) {
      const { appName, versions } = await this.loadAppVersions(appUuid);
      console.log(`Available ${appName} Versions:`);
      for (const version of versions) {
        console.log(version);
      }
      console.log("");
    }
  }

  private async getAppUuids(app?: string): Promise<string[]> {
    return app
      ? [await this.getApp(this.apiClient, app)]
      : await this.getAllApps(this.apiClient);
  }

  private async loadAppVersions(appUuid: string): Promise<AppVersionsInfo> {
    return {
      appId: appUuid,
      appName: await getAppNameFromUuid(this.apiClient, appUuid),
      versions: await this.getVersionsForAppUuid(this.apiClient, appUuid),
    };
  }

  protected async getApp(
    apiClient: MittwaldAPIV2Client,
    appId: string,
  ): Promise<string> {
    return validateUuid(appId)
      ? appId
      : await getAppUuidFromAppName(apiClient, appId);
  }

  protected async getAllApps(
    apiClient: MittwaldAPIV2Client,
  ): Promise<string[]> {
    const apps = await apiClient.app.listApps();
    assertStatus(apps, 200);

    return apps.data.map((app) => app.id);
  }

  private async getVersionsForAppUuid(
    apiClient: MittwaldAPIV2Client,
    appUuid: string,
  ): Promise<string[]> {
    const versions = await apiClient.app.listAppversions({
      appId: appUuid,
    });
    assertStatus(versions, 200);
    return versions.data.map((version) => version.externalVersion);
  }
}
