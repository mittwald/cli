import { makeProjectFlagSet } from "../project/flags.js";
import { fetchAllPages } from "../../apiutil/pagination.js";
import { validate as validateUuid } from "uuid";

export const {
  flags: domainFlags,
  args: domainArgs,
  withId: withDomainId,
} = makeProjectFlagSet("domain", "d", {
  normalize: async (apiClient, projectId, id): Promise<string> => {
    if (validateUuid(id)) {
      return id;
    }

    const domains = await fetchAllPages((page) =>
      apiClient.domain.listDomains({
        queryParameters: { projectId, ...page },
      }),
    );

    const domain = domains.find(({ domain }) => domain === id);
    if (!domain) {
      throw new Error(`DNS zone with domain "${id}" not found`);
    }

    return domain.domainId;
  },
  shortIDName: "domain name",
});
