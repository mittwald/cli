import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { usePromise } from "@mittwald/react-use-promise";
import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { ReactNode } from "react";
import { RenderJson } from "../../rendering/react/json/RenderJson.js";
import { AppInstallationDetails } from "../../rendering/react/components/AppInstallation/AppInstallationDetails.js";
import { appInstallationArgs } from "../../lib/resources/app/flags.js";

type AppApp = MittwaldAPIV2.Components.Schemas.AppApp;
type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

export default class Get extends RenderBaseCommand<typeof Get> {
  static description = "Get details about an app installation";
  static flags = { ...RenderBaseCommand.buildFlags() };
  static args = { ...appInstallationArgs };

  public async headlessResult(): Promise<AppAppInstallation> {
    return this.loadAppInstallation();
  }

  protected render(): ReactNode {
    const appInstallation = usePromise(() => this.loadAppInstallation(), []);

    if (this.flags.output === "json") {
      return <RenderJson name="appInstallation" data={appInstallation} />;
    }

    const app = usePromise(
      (appId: string) => this.loadApp(appId),
      [appInstallation.appId],
    );

    return (
      <AppInstallationDetails appInstallation={appInstallation} app={app} />
    );
  }

  private async loadAppInstallation(): Promise<AppAppInstallation> {
    const appInstallationId = await this.withAppInstallationId(Get);
    const response = await this.apiClient.app.getAppinstallation({
      appInstallationId,
    });
    assertStatus(response, 200);
    return response.data;
  }

  private async loadApp(appId: string): Promise<AppApp> {
    const response = await this.apiClient.app.getApp({ appId });
    assertStatus(response, 200);
    return response.data;
  }
}
