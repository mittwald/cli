import { Args, Flags } from "@oclif/core";
import { ReactNode } from "react";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import { updateProjectApiTokenDescription } from "../../../lib/resources/project/apiToken.js";

export default class Update extends ExecRenderBaseCommand<typeof Update, void> {
  static summary = "Update an API token of a project";
  static description =
    "Only the description of a token can be changed; to change its scopes or expiry, create a new token and revoke the old one.";

  static examples = [
    {
      description: "Change the description of a token",
      command:
        '<%= config.bin %> <%= command.id %> <token-id> --description "Staging deployment pipeline"',
    },
  ];

  static args = {
    "token-id": Args.string({
      description: "ID of the API token to update",
      required: true,
    }),
  };
  static flags = {
    ...processFlags,
    ...projectFlags,
    description: Flags.string({
      description: "new description of the API token",
      required: true,
    }),
  };

  protected async exec(): Promise<void> {
    const process = makeProcessRenderer(this.flags, "Updating an API token");
    const projectId = await this.withProjectId(Update);

    await process.runStep("updating API token", () =>
      updateProjectApiTokenDescription(
        this.apiClient,
        projectId,
        this.args["token-id"],
        this.flags.description,
      ),
    );

    await process.complete(
      <Success>The API token was successfully updated.</Success>,
    );
  }

  protected render(): ReactNode {
    return null;
  }
}
