import type { HeadlessHints } from "../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { Args } from "@oclif/core";
import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { ComponentPrinter } from "../../rendering/react/ComponentPrinter.js";
import { ReactNode } from "react";
import { usePromise } from "@mittwald/react-use-promise";
import { assertStatus } from "@mittwald/api-client-commons";
import { RenderJson } from "../../rendering/react/json/RenderJson.js";
import { CronJobDetails } from "../../rendering/react/components/CronJob/CronJobDetails.js";
import { GetFormatter } from "../../rendering/formatter/GetFormatter.js";

type CronjobCronjob = MittwaldAPIV2.Components.Schemas.CronjobCronjob;

export class Get extends RenderBaseCommand<typeof Get> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static description = "Get details of a cron job";

  static flags = { ...RenderBaseCommand.buildFlags() };
  static args = {
    "cronjob-id": Args.string({
      description: "ID of the cron job to be retrieved.",
      required: true,
    }),
  };

  protected formatter: GetFormatter = new GetFormatter<CronjobCronjob>(
    new ComponentPrinter((r) => <CronJobDetails cronjob={r} />),
  );

  public async headlessResult(): Promise<CronjobCronjob> {
    return this.loadCronjob(this.args["cronjob-id"]);
  }

  protected render(): ReactNode {
    const { "cronjob-id": cronjobId } = this.args;
    const cronjob = usePromise(
      (cronjobId: string) => this.loadCronjob(cronjobId),
      [cronjobId],
    );

    if (this.flags.output === "json") {
      return <RenderJson name="cronjob" data={cronjob} />;
    }

    return <CronJobDetails cronjob={cronjob} />;
  }

  private async loadCronjob(cronjobId: string): Promise<CronjobCronjob> {
    const response = await this.apiClient.cronjob.getCronjob({ cronjobId });
    assertStatus(response, 200);
    return response.data;
  }
}
