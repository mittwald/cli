import { Simplify } from "@mittwald/api-client-commons";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { MittwaldAPIV2Client } from "@mittwald/api-client";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import { formatRelativeDate } from "../../../rendering/textformat/formatDate.js";

type ResponseItem =
  Simplify<MittwaldAPIV2.Components.Schemas.MembershipCustomerInvite>;
type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["customer"]["listCustomerInvites"]>
>;

export class List extends ListBaseCommand<typeof List, ResponseItem, Response> {
  static description = "List all organization invites for the executing user.";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
  };

  public async getData(): Promise<Response> {
    return await this.apiClient.customer.listCustomerInvites();
  }

  protected getColumns(data: ResponseItem[]): ListColumns<ResponseItem> {
    return {
      id: super.getColumns(data).id,
      role: {},
      org: {
        get: (item) => item.customerName || "(unknown org)",
      },
      expiresAt: {
        header: "Expires",
        get: (item) =>
          item.membershipExpiresAt
            ? formatRelativeDate(item.membershipExpiresAt)
            : "(never)",
      },
    };
  }
}
