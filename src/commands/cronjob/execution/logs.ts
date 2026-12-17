import type { HeadlessHints } from "../../../lib/headless/hints.js";
import { MittwaldAPIV2 } from "@mittwald/api-client";
import { GetBaseCommand } from "../../../lib/basecommands/GetBaseCommand.js";
import { Args, Flags } from "@oclif/core";
import { BaseCommand } from "../../../lib/basecommands/BaseCommand.js";
import { assertStatus } from "@mittwald/api-client-commons";
import { printToPager } from "../../../lib/util/pager.js";
import { createHeadlessOnBeforeRequest } from "../../../lib/headless/request.js";
import { withHeadless } from "../../../lib/headless/flags.js";

export type PathParams =
  MittwaldAPIV2.Paths.V2CronjobsCronjobIdExecutionsExecutionId.Get.Parameters.Path;

export class Logs extends BaseCommand {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static summary = "Get the log output of a cronjob execution.";
  static description =
    "This command prints the log output of a cronjob execution. " +
    "" +
    'When this command is run in a terminal, the output is piped through a pager. The pager is determined by your PAGER environment variable, with defaulting to "less". You can disable this behavior with the --no-pager flag.';

  static aliases = ["project:cronjob:execution:logs"];
  static deprecateAliases = true;

  static flags = {
    ...GetBaseCommand.baseFlags,
    "no-pager": withHeadless(
      Flags.boolean({
        description: "Disable pager for output.",
      }),
      "ignore",
    ),
  };
  static args = {
    "cronjob-id": Args.string({
      description: "ID of the cronjob the execution belongs to",
      required: true,
    }),
    "execution-id": Args.string({
      description: "ID of the cronjob execution to be retrieved.",
      required: true,
    }),
  };

  public async headlessResult(): Promise<unknown> {
    const { args } = await this.parse(Logs);
    return this.loadLogs({
      cronjobId: args["cronjob-id"],
      executionId: args["execution-id"],
    });
  }

  public async run(): Promise<void> {
    const { flags, args } = await this.parse(Logs);

    const usePager = process.stdin.isTTY && !flags["no-pager"];
    const logs = await this.loadLogs({
      cronjobId: args["cronjob-id"],
      executionId: args["execution-id"],
    });

    if (usePager) {
      printToPager(logs);
    } else {
      this.log(logs);
    }
  }

  private async loadLogs({
    cronjobId,
    executionId,
  }: {
    cronjobId: string;
    executionId: string;
  }): Promise<string> {
    const cronJob = await this.apiClient.cronjob.getCronjob({
      cronjobId,
    });
    const execution = await this.apiClient.cronjob.getExecution({
      cronjobId,
      executionId,
    });

    assertStatus(cronJob, 200);
    assertStatus(execution, 200);

    const projectId = cronJob.data.projectId;
    if (!projectId) {
      throw new Error("Cronjob has no project ID");
    }

    const response = await this.apiClient.projectFileSystem.getFileContent(
      {
        projectId,
        queryParameters: { file: execution.data.logPath, inline: true },
      },
      {
        onBeforeRequest: createHeadlessOnBeforeRequest(
          this.apiClient,
          this.config,
        ),
      },
    );
    assertStatus(response, 200);

    return response.data;
  }
}
