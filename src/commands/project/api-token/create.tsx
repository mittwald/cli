import { Flags } from "@oclif/core";
import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { ReactNode } from "react";
import { Newline, Text } from "ink";
import { Value } from "../../../rendering/react/components/Value.js";
import { expireFlags } from "../../../lib/flags/expireFlags.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import {
  createProjectApiToken,
  CreatedProjectApiToken,
} from "../../../lib/resources/project/apiToken.js";

export default class Create extends ExecRenderBaseCommand<
  typeof Create,
  CreatedProjectApiToken
> {
  static summary = "Create a new API token for a project";
  static description =
    "The token can only access the given project, restricted to the given scopes. Its secret is only shown once, after creation; with --quiet, the command prints nothing but the secret.";

  static examples = [
    {
      description:
        "Create a token for a deployment pipeline that expires in 30 days",
      command:
        '<%= config.bin %> <%= command.id %> --description "Deployment pipeline" --scopes project:read --scopes app:write --expires 30d',
    },
    {
      description: "Store the secret of a new token in a variable",
      command:
        'MITTWALD_API_TOKEN=$(<%= config.bin %> <%= command.id %> --quiet --description "CI" --scopes project:read)',
    },
  ];

  static flags = {
    ...processFlags,
    ...projectFlags,
    ...expireFlags("API token", false),
    description: Flags.string({
      description: "description of the API token",
      required: true,
    }),
    scopes: Flags.string({
      summary:
        "scopes the API token is restricted to (for example, project:read or app:write)",
      description:
        'Specify this flag multiple times to grant several scopes. The "scope:" prefix is optional, so project:read and scope:project:read are equivalent. The scope nothing grants no permissions at all.',
      required: true,
      multiple: true,
    }),
  };

  protected async exec(): Promise<CreatedProjectApiToken> {
    const process = makeProcessRenderer(this.flags, "Creating an API token");
    const projectId = await this.withProjectId(Create);
    const { description, scopes, expires } = this.flags;
    const [firstScope, ...otherScopes] = scopes;

    const token = await process.runStep("creating API token", () =>
      createProjectApiToken(this.apiClient, projectId, {
        description,
        scopes: [firstScope, ...otherScopes],
        expiresAt: expires?.toJSON(),
      }),
    );

    await process.complete(
      <Success>
        <Text>
          API token <Value>{token.id}</Value> successfully created. Have fun. 🥳
          <Newline count={2} />
          Your API token is printed below; make sure to store it somewhere safe,
          as it cannot be retrieved again.
        </Text>
      </Success>,
    );

    // Print the secret outside of Ink, which would wrap long lines and make
    // the token hard to copy from the terminal or to capture in a script.
    this.log(token.token);

    return token;
  }

  protected render(): ReactNode {
    return null;
  }
}
