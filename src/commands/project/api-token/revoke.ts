import { Args } from "@oclif/core";
import { DeleteBaseCommand } from "../../../lib/basecommands/DeleteBaseCommand.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import { revokeProjectApiToken } from "../../../lib/resources/project/apiToken.js";

export default class Revoke extends DeleteBaseCommand<typeof Revoke> {
  static description = "Revoke an API token of a project";
  static resourceName = "API token";

  static args = {
    "token-id": Args.string({
      description: "ID of the API token to revoke",
      required: true,
    }),
  };
  static flags = {
    ...DeleteBaseCommand.baseFlags,
    ...projectFlags,
  };

  protected async deleteResource(): Promise<void> {
    const projectId = await this.withProjectId(Revoke);
    await revokeProjectApiToken(
      this.apiClient,
      projectId,
      this.args["token-id"],
    );
  }
}
