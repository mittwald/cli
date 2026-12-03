import { MittwaldAPIV2Client } from "@mittwald/api-client";
import { usePromise } from "@mittwald/react-use-promise";
import { getOwnAccount } from "./ownAccount.js";

export default function useOwnAccount(client: MittwaldAPIV2Client) {
  return usePromise((c) => getOwnAccount(c), [client]);
}
