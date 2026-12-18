import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import ListDateColumnFormatter from "../../../rendering/formatter/ListDateColumnFormatter.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import {
  listProjectApiTokens,
  ProjectApiToken,
} from "../../../lib/resources/project/apiToken.js";
import { MittwaldAPIV2Client } from "@mittwald/api-client";

type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["project"]["listScopedTokens"]>
>;

export default class List extends ListBaseCommand<
  typeof List,
  ProjectApiToken,
  Response
> {
  static description = "List all API tokens of a project";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
    ...projectFlags,
  };

  public async getData(): Promise<ProjectApiToken[]> {
    const projectId = await this.withProjectId(List);
    return await listProjectApiTokens(this.apiClient, projectId);
  }

  protected getColumns(): ListColumns<ProjectApiToken> {
    const dateColumnBuilder = new ListDateColumnFormatter(this.flags);
    const createdAt = dateColumnBuilder.buildColumn();
    const expiresAt = dateColumnBuilder.buildColumn({
      header: "Expires at",
      column: "expiresAt",
      fallback: "never",
    });

    return {
      id: { header: "ID", minWidth: 36 },
      description: {},
      scopes: { get: (t) => t.scopes.join(", ") },
      createdAt,
      expiresAt,
    };
  }
}
