import type { HeadlessHints } from "../../lib/headless/hints.js";
import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { GetBaseCommand } from "../../lib/basecommands/GetBaseCommand.js";
import { Args, Flags } from "@oclif/core";
import { withContainerAndStackId } from "../../lib/resources/container/flags.js";
import { projectFlags } from "../../lib/resources/project/flags.js";
import { printToPager } from "../../lib/util/pager.js";
import { createHeadlessOnBeforeRequest } from "../../lib/headless/request.js";
import { createHttp2Adapter } from "../../lib/resources/container/http2_adapter.js";
import { assertStatus } from "@mittwald/api-client-commons";
import { withHeadless } from "../../lib/headless/flags.js";

export class Logs extends BaseCommand {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static summary = "Display logs of a specific container.";
  static description =
    "This command prints the log output of a specific container. " +
    "" +
    'When this command is run in a terminal, the output is piped through a pager. The pager is determined by your PAGER environment variable, with defaulting to "less". You can disable this behavior with the --no-pager flag.';

  static aliases = ["container:ls"];
  static flags = {
    ...GetBaseCommand.baseFlags,
    ...projectFlags,
    "no-pager": withHeadless(
      Flags.boolean({
        description: "Disable pager for output.",
      }),
      "ignore",
    ),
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
        onBeforeRequest: createHeadlessOnBeforeRequest(
          this.apiClient,
          this.config,
          (requestConfig) => {
            if (requestConfig.adapter === undefined) {
              requestConfig.adapter = http2Adapter;
              requestConfig.transformResponse = [(data) => data];
            }
          },
        ),
      },
    );

    assertStatus(response, 200);
    return response.data;
  }

  private async loadLogs(): Promise<{
    logs: string;
    flags: { "no-pager"?: boolean; tail?: number };
  }> {
    const { flags, args } = await this.parse(Logs);

    const [serviceId, stackId] = await withContainerAndStackId(
      this.apiClient,
      Logs,
      flags,
      args,
      this.config,
    );

    return {
      logs: await this.fetchLogs(stackId, serviceId, flags),
      flags,
    };
  }

  public async headlessResult(): Promise<unknown> {
    const { logs } = await this.loadLogs();
    return logs;
  }

  async run(): Promise<void> {
    const { logs, flags } = await this.loadLogs();
    const usePager = process.stdin.isTTY && !flags["no-pager"];

    if (usePager) {
      printToPager(logs);
    } else {
      this.log(logs);
    }
  }
}
