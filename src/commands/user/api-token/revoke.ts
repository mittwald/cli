import { Args } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import { DeleteBaseCommand } from "../../../lib/basecommands/DeleteBaseCommand.js";

// The CLI can only authenticate with an API token, so this command can never
// succeed as long as the API denies managing API tokens with an API token.
const deprecationMessage =
  "The 'mw user api-token revoke' command is deprecated and no longer works: for security reasons, API tokens cannot be deleted using an API token. Delete API tokens in mStudio instead: https://studio.mittwald.de/app/profile/api-tokens";

export default class Revoke extends DeleteBaseCommand<typeof Revoke> {
  static summary = "Revoke an API token";
  static description = deprecationMessage;
  static state = "deprecated";
  static deprecationOptions = { message: deprecationMessage };
  static resource = "API token";

  static args = {
    id: Args.string({
      description: "ID of the API token to revoke",
      required: true,
    }),
  };
  static flags = { ...DeleteBaseCommand.baseFlags };

  protected async deleteResource(): Promise<void> {
    const { args } = await this.parse(Revoke);
    const response = await this.apiClient.user.deleteApiToken({
      apiTokenId: args.id,
    });

    assertStatus(response, 204);
  }
}
