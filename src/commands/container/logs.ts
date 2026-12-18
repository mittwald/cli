import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { GetBaseCommand } from "../../lib/basecommands/GetBaseCommand.js";
import { Args, Flags } from "@oclif/core";
import { withContainerAndStackId } from "../../lib/resources/container/flags.js";
import { projectFlags } from "../../lib/resources/project/flags.js";
import { printToPager, shouldUsePager } from "../../lib/util/pager.js";
import { createHttp2Adapter } from "../../lib/resources/container/http2_adapter.js";
import { assertStatus } from "@mittwald/api-client-commons";

export class Logs extends BaseCommand {
  static summary = "Display logs of a specific container.";
  static description =
    "This command prints the log output of a specific container. " +
    "" +
    'When this command is run in a terminal, the output is piped through a pager. The pager is determined by your PAGER environment variable, with defaulting to "less". You can disable this behavior with the --no-pager flag.';

  static aliases = ["container:ls"];
  static flags = {
    ...GetBaseCommand.baseFlags,
    ...projectFlags,
    "no-pager": Flags.boolean({
      description: "Disable pager for output.",
    }),
    tail: Flags.integer({
      char: "t",
      description:
        "Number of lines to show from the end of the logs (minimum: 1).",
      min: 1,
    }),
  };
  static args = {
    "container-id": Args.string({
      description: "ID of the container for which to get logs",
      required: true,
    }),
  };

  private async fetchLogs(
    stackId: string,
    serviceId: string,
    flags: { tail?: number },
  ): Promise<string> {
    const http2Adapter = createHttp2Adapter(this.apiClient.axios);

    const response = await this.apiClient.container.getServiceLogs(
      {
        stackId,
        serviceId,
        queryParameters: flags.tail !== undefined ? { tail: flags.tail } : {},
      },
      {
        onBeforeRequest: ({ requestConfig }) => {
          requestConfig.adapter = http2Adapter;
          requestConfig.transformResponse = [(data) => data];
        },
      },
    );

    assertStatus(response, 200);
    return response.data;
  }

  async run(): Promise<void> {
    const { flags, args } = await this.parse(Logs);

    const [serviceId, stackId] = await withContainerAndStackId(
      this.apiClient,
      Logs,
      flags,
      args,
      this.config,
    );

    const usePager = shouldUsePager(flags["no-pager"]);
    const logs = await this.fetchLogs(stackId, serviceId, flags);

    if (usePager) {
      printToPager(logs);
    } else {
      this.log(logs);
    }
  }
}
