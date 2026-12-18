import { Args } from "@oclif/core";
import { FC, ReactNode } from "react";
import { Box, Text } from "ink";
import { RenderBaseCommand } from "../../../lib/basecommands/RenderBaseCommand.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import { useProjectApiToken } from "../../../lib/resources/project/hooks.js";
import { ProjectApiToken } from "../../../lib/resources/project/apiToken.js";
import { RenderJson } from "../../../rendering/react/json/RenderJson.js";
import { SingleResult } from "../../../rendering/react/components/SingleResult.js";
import { Value } from "../../../rendering/react/components/Value.js";
import { CreatedAt } from "../../../rendering/react/components/CreatedAt.js";
import { FormattedDate } from "../../../rendering/react/components/FormattedDate.js";

const ProjectApiTokenDetails: FC<{ token: ProjectApiToken }> = ({ token }) => {
  const rows = {
    "Token ID": <Value>{token.id}</Value>,
    Description: <Value>{token.description}</Value>,
    Scopes: (
      <Box flexDirection="column">
        {token.scopes.map((scope) => (
          <Value key={scope}>{scope}</Value>
        ))}
      </Box>
    ),
    "Created at": <CreatedAt object={token} />,
    "Created by": <Value>{token.createdBy}</Value>,
    "Expires at": token.expiresAt ? (
      <Value>
        <FormattedDate date={token.expiresAt} relative absolute />
      </Value>
    ) : (
      <Text>never</Text>
    ),
  };

  return (
    <Box flexDirection="column" marginBottom={1}>
      <SingleResult
        title={
          <>
            PROJECT API TOKEN DETAILS: <Value>{token.description}</Value>
          </>
        }
        rows={rows}
      />
    </Box>
  );
};

export default class Get extends RenderBaseCommand<typeof Get> {
  static description = "Get an API token of a project";

  static flags = {
    ...RenderBaseCommand.buildFlags(),
    ...projectFlags,
  };
  static args = {
    "token-id": Args.string({
      description: "ID of the API token",
      required: true,
    }),
  };

  protected render(): ReactNode {
    const projectId = this.useProjectId(Get);
    const token = useProjectApiToken(projectId, this.args["token-id"]);

    if (this.renderFlags.output === "json") {
      return <RenderJson name="token" data={token} />;
    }

    return <ProjectApiTokenDetails token={token} />;
  }
}
