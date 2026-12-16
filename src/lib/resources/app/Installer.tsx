import { makeProcessRenderer } from "../../../rendering/process/process_flags.js";
import { OutputFlags } from "@oclif/core/interfaces";
import { withProjectId } from "../project/flags.js";
import {
  assertHeadlessAdminFlags,
  autofillFlags,
  AvailableFlagName,
  provideSupportedFlags,
  RelevantFlagInput,
} from "./flags.js";
import { normalizeToAppVersionUuid } from "./versions.js";
import {
  resolveSystemSoftwareUpdates,
  SystemSoftwareUpdateMap,
} from "./dependencies.js";
import { triggerAppInstallation } from "./install.js";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { waitUntilAppStateHasNormalized } from "./wait.js";
import { Success } from "../../../rendering/react/components/Success.js";
import AppUsageHints from "../../../rendering/react/components/AppInstallation/AppUsageHints.js";
import React from "react";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { Config } from "@oclif/core";
import Context from "../../context/Context.js";
import { isHeadlessConfig } from "../../headless/config.js";
import { HeadlessInteractionError } from "../../../rendering/process/process_headless.js";

type AppVersion = MittwaldAPIV2.Components.Schemas.AppAppVersion;
type AppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

type ImplicitDefaultFlag =
  "wait" | "wait-timeout" | "site-title" | "install-path" | "update-context";

export interface AppInstallationResult {
  appInstallation: AppInstallation;
  appVersion: AppVersion;
  host?: string;
}

export class AppInstaller<TFlagName extends AvailableFlagName> {
  public readonly appId: string;
  public readonly appName: string;
  public readonly appSupportedFlags: readonly TFlagName[];
  public readonly defaultFlagValues: Partial<Record<AvailableFlagName, string>>;
  public readonly description: string;

  public mutateFlags?: (
    flags: RelevantFlagInput<readonly (TFlagName | ImplicitDefaultFlag)[]>,
  ) => unknown;

  private static makeDescription(appName: string): string {
    return `Creates new ${appName} installation.`;
  }

  constructor(
    appId: string,
    appName: string,
    appSupportedFlags: readonly TFlagName[],
    defaultFlagValues: Partial<Record<AvailableFlagName, string>> = {},
  ) {
    this.appId = appId;
    this.appName = appName;
    this.appSupportedFlags = appSupportedFlags;
    this.defaultFlagValues = defaultFlagValues;
    this.description = AppInstaller.makeDescription(appName);
  }

  public get flags(): RelevantFlagInput<
    readonly (TFlagName | ImplicitDefaultFlag)[]
  > {
    const flags = provideSupportedFlags(
      [
        ...this.appSupportedFlags,
        "wait",
        "wait-timeout",
        "site-title",
        "install-path",
        "update-context",
      ],
      this.appName,
    );

    if (this.mutateFlags) {
      this.mutateFlags(flags);
    }

    return flags;
  }

  public async exec(
    apiClient: MittwaldAPIV2Client,
    args: { [k: string]: unknown },
    flags: OutputFlags<RelevantFlagInput<(TFlagName | ImplicitDefaultFlag)[]>>,
    config: Config,
  ): Promise<AppInstallationResult> {
    if (isHeadlessConfig(config) && flags["update-context"]) {
      throw new HeadlessInteractionError(
        "Flag --update-context is not available when running headless",
      );
    }

    assertHeadlessAdminFlags(
      this.appSupportedFlags,
      flags as Partial<Record<AvailableFlagName, unknown>>,
      config,
    );

    const process = makeProcessRenderer(
      flags,
      `Installing ${this.appName}`,
      config,
    );
    const projectId = await withProjectId(
      apiClient,
      "flag",
      flags,
      args,
      config,
    );

    await autofillFlags(
      apiClient,
      process,
      this.appSupportedFlags,
      flags,
      projectId,
      this.appName,
      this.defaultFlagValues,
    );

    const appVersion: AppVersion = await normalizeToAppVersionUuid(
      apiClient,
      "version" in flags ? (flags.version as string) : "latest",
      process,
      this.appId,
    );

    const systemSoftware = await this.resolveSystemSoftware(
      apiClient,
      process,
      flags,
    );

    const appInstallation = await triggerAppInstallation(
      apiClient,
      process,
      projectId,
      flags,
      appVersion,
      systemSoftware,
    );

    let successText: string;
    if (flags.wait) {
      await waitUntilAppStateHasNormalized(
        apiClient,
        process,
        appInstallation.id,
        "waiting for app installation to be ready",
        flags["wait-timeout"],
      );
      successText = `Your ${this.appName} installation is now complete. Have fun! 🎉`;
    } else {
      successText = `Your ${this.appName} installation has started. Have fun when it's ready! 🎉`;
    }

    if (flags["update-context"]) {
      const context = new Context(apiClient, config);
      await context.setProjectId(appInstallation.projectId);
      await context.setAppInstallationId(appInstallation.id);
    }

    await process.complete(<Success>{successText}</Success>);

    return {
      appInstallation,
      appVersion,
      host:
        "host" in flags && typeof flags.host === "string"
          ? flags.host
          : undefined,
    };
  }

  private async resolveSystemSoftware(
    apiClient: MittwaldAPIV2Client,
    process: ProcessRenderer,
    flags: OutputFlags<RelevantFlagInput<(TFlagName | ImplicitDefaultFlag)[]>>,
  ): Promise<SystemSoftwareUpdateMap | undefined> {
    const specs =
      "set" in flags && Array.isArray(flags.set) ? (flags.set as string[]) : [];
    if (specs.length === 0) {
      return undefined;
    }

    return resolveSystemSoftwareUpdates(
      apiClient,
      process,
      specs,
      "patchLevel",
    );
  }

  public render(
    result: AppInstallationResult,
    flags: { quiet: boolean },
  ): React.ReactNode {
    if (flags.quiet) {
      return result.appInstallation.id;
    }

    return (
      <AppUsageHints
        appInstallation={result.appInstallation}
        appVersion={result.appVersion}
        appName={this.appName}
        appHost={result.host}
      />
    );
  }
}
