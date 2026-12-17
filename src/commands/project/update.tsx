import type { HeadlessHints } from "../../lib/headless/hints.js";
import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import { processFlags } from "../../rendering/process/process_flags.js";
import { ReactNode } from "react";
import { Flags } from "@oclif/core";
import { Success } from "../../rendering/react/components/Success.js";

type UpdateResult = void;

import {
  projectArgs,
  projectFlags,
} from "../../lib/resources/project/flags.js";
import assertSuccess from "../../lib/apiutil/assert_success.js";
export default class Update extends ExecRenderBaseCommand<
  typeof Update,
  UpdateResult
> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: true,
    idempotent: true,
    openWorld: false,
  };
  static description = "Update an existing project";
  static args = { ...projectArgs };
  static flags = {
    ...processFlags,
    ...projectFlags,
    description: Flags.string({
      description: "Set the project description",
    }),
  };

  protected async exec(): Promise<void> {
    const process = this.makeProcessRenderer("Updating project");
    const projectId = await this.withProjectId(Update);

    const { description } = this.flags;

    if (!description) {
      await process.complete(
        <Success>Nothing to change. Have a good day!</Success>,
      );
    } else {
      await process.runStep("Updating project description", async () => {
        const response = await this.apiClient.project.updateProject({
          projectId,
          data: {
            description,
          },
        });
        assertSuccess(response);
      });

      await process.complete(
        <Success>Your project has successfully been updated.</Success>,
      );
    }
  }

  protected render(): ReactNode {
    return true;
  }
}
