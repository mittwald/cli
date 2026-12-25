import { Simplify } from "@mittwald/api-client-commons";
import { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import { fetchAllPages } from "../../../lib/apiutil/pagination.js";
import ListDateColumnFormatter from "../../../rendering/formatter/ListDateColumnFormatter.js";

type ResponseItem = Simplify<
  MittwaldAPIV2.Paths.V2UsersSelfSessions.Get.Responses.$200.Content.ApplicationJson[number]
>;
type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["user"]["listSessions"]>
>;

export default class List extends ListBaseCommand<
  typeof List,
  ResponseItem,
  Response
> {
  static description = "List all active sessions";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
  };

  public async getData(): Promise<ResponseItem[]> {
    return fetchAllPages((page) =>
      this.apiClient.user.listSessions({ queryParameters: page }),
    );
  }

  protected getColumns(): ListColumns<ResponseItem> {
    const dateColumnBuilder = new ListDateColumnFormatter(this.flags);
    const lastAccess = dateColumnBuilder.buildColumn({
      header: "Last access",
      column: "lastAccess",
      fallback: "(never)",
    });

    return {
      tokenId: { header: "ID", minWidth: 36 },
      device: {
        header: "Device",
        get: (row) =>
          `${row.device.browser ?? "unknown browser"} on ${row.device.os ?? "unknown OS"}`,
      },
      location: {
        header: "Location",
        get: (row) => row.location?.country,
      },
      lastAccess,
    };
  }
}
