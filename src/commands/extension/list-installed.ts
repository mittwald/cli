import { Simplify } from "@mittwald/api-client-commons";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { ListBaseCommand } from "../../lib/basecommands/ListBaseCommand.js";
import { ListColumns } from "../../rendering/formatter/Table.js";
import { Flags } from "@oclif/core";
import Context, { contextIDNormalizers } from "../../lib/context/Context.js";

type ResponseItem = Simplify<
  MittwaldAPIV2.Paths.V2ExtensionInstances.Get.Responses.$200.Content.ApplicationJson[number]
>;
type Response = Awaited<
  ReturnType<
    MittwaldAPIV2Client["marketplace"]["extensionListExtensionInstances"]
  >
>;

export class ListInstalled extends ListBaseCommand<
  typeof ListInstalled,
  ResponseItem,
  Response
> {
  static description =
    "List installed extensions in an organization or project.";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
    "org-id": Flags.string({
      description: "the ID of the organization to install the extension in",
      exactlyOne: ["org-id", "project-id"],
    }),
    "project-id": Flags.string({
      description: "the ID of the project to install the extension in",
      exactlyOne: ["org-id", "project-id"],
    }),
  };

  public async getData(): Promise<Response> {
    let { "org-id": orgId, "project-id": projectId } = this.flags;

    const ctx = new Context(this.apiClient, this.config);

    if (orgId) {
      const normalizer = contextIDNormalizers["org-id"]!;
      orgId = await normalizer(this.apiClient, orgId, ctx);
    }

    if (projectId) {
      const normalizer = contextIDNormalizers["project-id"]!;
      projectId = await normalizer(this.apiClient, projectId, ctx);
    }

    return await this.apiClient.marketplace.extensionListExtensionInstances({
      queryParameters: {
        context: orgId ? "customer" : "project",
        contextId: (orgId ?? projectId)!,
      },
    });
  }

  protected getColumns(data: ResponseItem[]): ListColumns<ResponseItem> {
    const { id } = super.getColumns(data, {});
    return {
      id,
      extension: {
        header: "Extension",
        get: (row) => row.extensionName,
      },
      state: {
        header: "State",
        get: (row) => {
          if (row.pendingInstallation) {
            return "installing";
          }
          if (row.pendingRemoval) {
            return "removing";
          }
          if (row.disabled) {
            return "disabled";
          }
          return "enabled";
        },
      },
    };
  }
}
