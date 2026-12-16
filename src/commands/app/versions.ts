import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { Args } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import { validate as validateUuid } from "uuid";
import { MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  getAppNameFromUuid,
  getAppUuidFromAppName,
} from "../../lib/resources/app/uuid.js";

export default class AppVersions extends BaseCommand {
  static description = "List supported Apps and Versions";
  static args = {
    app: Args.string({
      description: "name of specific app to get versions for",
      required: false,
    }),
  };

  public async headlessResult(): Promise<unknown> {
    const { args } = await this.parse(AppVersions);
    return this.loadVersions(args.app);
  }

  async run(): Promise<void> {
    const { args } = await this.parse(AppVersions);
    const apps = await this.loadVersions(args.app);

    for (const { appName, versions } of apps) {
      console.log(`Available ${appName} Versions:`);
      for (const version of versions) {
        console.log(version);
      }
      console.log("");
    }
  }

  private async loadVersions(app?: string) {
    const appUuidsToGetVersionsFor = app
      ? [await this.getApp(this.apiClient, app)]
      : await this.getAllApps(this.apiClient);

    const apps = [];
    for (const appUuid of appUuidsToGetVersionsFor) {
      apps.push({
        appId: appUuid,
        appName: await getAppNameFromUuid(this.apiClient, appUuid),
        versions: await this.getVersionsForAppUuid(this.apiClient, appUuid),
      });
    }

    return apps;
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
