import type { HeadlessHints } from "../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { usePromise } from "@mittwald/react-use-promise";
import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { ReactNode } from "react";
import { RenderJson } from "../../rendering/react/json/RenderJson.js";
import { AppInstallationDetails } from "../../rendering/react/components/AppInstallation/AppInstallationDetails.js";
import { appInstallationArgs } from "../../lib/resources/app/flags.js";
import {
  getAppFromUuid,
  getAppInstallationFromUuid,
} from "../../lib/resources/app/uuid.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

export default class Get extends RenderBaseCommand<typeof Get> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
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
      (appId: string) => getAppFromUuid(this.apiClient, appId),
      [appInstallation.appId],
    );

    return (
      <AppInstallationDetails appInstallation={appInstallation} app={app} />
    );
  }

  private async loadAppInstallation(): Promise<AppAppInstallation> {
    const appInstallationId = await this.withAppInstallationId(Get);
    return getAppInstallationFromUuid(this.apiClient, appInstallationId);
  }
}
