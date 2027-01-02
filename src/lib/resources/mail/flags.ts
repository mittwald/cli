import { makeProjectFlagSet } from "../project/flags.js";
import { fetchAllPages } from "../../apiutil/pagination.js";
import { validate as validateUuid } from "uuid";
import FlagSetBuilder from "../../context/FlagSetBuilder.js";

export const {
  flags: mailAddressFlags,
  args: mailAddressArgs,
  withId: withMailAddressId,
} = makeProjectFlagSet("mailaddress", "m", {
  normalize: async (apiClient, projectId, id): Promise<string> => {
    if (validateUuid(id)) {
      return id;
    }

    const addresses = await fetchAllPages((page) =>
      apiClient.mail.listMailAddresses({ projectId, queryParameters: page }),
    );

    const address = addresses.find((address) => address.address === id);
    if (!address) {
      throw new Error(`mail address with id "${id}" not found`);
    }

    return address.id;
  },
  shortIDName: "mail address",
});

export const {
  flags: mailDeliveryBoxFlags,
  args: mailDeliveryBoxArgs,
  withId: withDeliveryBoxId,
} = new FlagSetBuilder("maildeliverybox", "d", {
  retrieveFromContext: false,
}).build();
