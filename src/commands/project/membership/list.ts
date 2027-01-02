import { Simplify } from "@mittwald/api-client-commons";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import { formatRelativeDate } from "../../../rendering/textformat/formatDate.js";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import { fetchAllPages } from "../../../lib/apiutil/pagination.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";

type ResponseItem = Simplify<
  MittwaldAPIV2.Paths.V2ProjectsProjectIdMemberships.Get.Responses.$200.Content.ApplicationJson[number]
>;
type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["project"]["listMembershipsForProject"]>
>;

export default class List extends ListBaseCommand<
  typeof List,
  ResponseItem,
  Response
> {
  static description = "List all memberships for a Project.";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
    ...projectFlags,
  };

  public async getData(): Promise<ResponseItem[]> {
    const projectId = await this.withProjectId(List);
    return fetchAllPages((page) =>
      this.apiClient.project.listMembershipsForProject({
        projectId,
        queryParameters: page,
      }),
    );
  }

  protected getColumns(): ListColumns<ResponseItem> {
    return {
      id: {
        header: "ID",
        minWidth: 36,
        extended: true,
      },
      expires: {
        header: "Expires",
        extended: true,
        get: (row) => {
          if (!row.expiresAt) {
            return "never";
          }

          return formatRelativeDate(new Date(row.expiresAt));
        },
      },
      userId: {
        header: "User ID",
        extended: true,
      },
      user: {
        header: "User",
        get: (row) => (!row.emailHidden && row.email) || "unknown",
      },
      name: {
        header: "Name",
        extended: true,
        get: (row) => `${row.firstName} ${row.lastName}`.trim(),
      },
      role: { header: "Role" },
    };
  }
}
