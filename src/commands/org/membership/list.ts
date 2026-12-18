import { Simplify } from "@mittwald/api-client-commons";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { MittwaldAPIV2Client } from "@mittwald/api-client";
import { ListBaseCommand } from "../../../lib/basecommands/ListBaseCommand.js";
import { fetchAllPages } from "../../../lib/apiutil/pagination.js";
import { orgFlags, withOrgId } from "../../../lib/resources/org/flags.js";
import { ListColumns } from "../../../rendering/formatter/ListFormatter.js";
import ListDateColumnFormatter from "../../../rendering/formatter/ListDateColumnFormatter.js";

type ResponseItem =
  Simplify<MittwaldAPIV2.Components.Schemas.MembershipCustomerMembership>;

export type PathParams =
  MittwaldAPIV2.Paths.V2CustomersCustomerIdMemberships.Get.Parameters.Path;
export type Response = Awaited<
  ReturnType<MittwaldAPIV2Client["customer"]["listMembershipsForCustomer"]>
>;

export class List extends ListBaseCommand<typeof List, ResponseItem, Response> {
  static description = "List all memberships belonging to an organization.";

  static args = {};
  static flags = {
    ...ListBaseCommand.baseFlags,
    ...orgFlags,
  };

  public async getData(): Promise<ResponseItem[]> {
    const customerId = await withOrgId(
      this.apiClient,
      List,
      this.flags,
      this.args,
      this.config,
    );

    return fetchAllPages((page) =>
      this.apiClient.customer.listMembershipsForCustomer({
        customerId,
        queryParameters: page,
      }),
    );
  }

  protected getColumns(data: ResponseItem[]): ListColumns<ResponseItem> {
    const baseColumns = super.getColumns(data);
    const dateColumnBuilder = new ListDateColumnFormatter(this.flags);
    return {
      id: baseColumns.id,
      role: {},
      user: {
        get: (item) => (!item.emailHidden && item.email) || "(unknown user)",
      },
      name: {
        header: "Name",
        extended: true,
        get: (item) => `${item.firstName} ${item.lastName}`.trim(),
      },
      memberSince: dateColumnBuilder.buildColumn({
        header: "Member since",
        column: "memberSince",
      }),
    };
  }
}
