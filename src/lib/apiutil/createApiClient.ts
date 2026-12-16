import { MittwaldAPIV2Client } from "@mittwald/api-client";
import { configureAxiosLogging } from "./api_logging.js";
import { configureAxiosRetry } from "./api_retry.js";
import { configureConsistencyHandling } from "./api_consistency.js";

export function createApiClient(opts: {
  token: string;
  userAgent: string;
}): MittwaldAPIV2Client {
  const client = MittwaldAPIV2Client.newWithToken(opts.token);
  client.axios.defaults.headers["User-Agent"] = opts.userAgent;
  configureAxiosLogging(client.axios);
  configureAxiosRetry(client.axios);
  configureConsistencyHandling(client.axios);
  return client;
}
