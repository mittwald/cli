import { assertStatus, MittwaldAPIV2Client } from "@mittwald/api-client";
import { matchesAPIError } from "../../error/apiError.js";
import InvalidTokenError from "../../error/InvalidTokenError.js";

/**
 * Fetches the account of the user that the API token belongs to.
 *
 * Throws an InvalidTokenError if the API rejects the token (for example,
 * because it has expired or has been revoked), so that this case can be
 * presented to the user as a login problem instead of a generic API error.
 */
export async function getOwnAccount(apiClient: MittwaldAPIV2Client) {
  let result;
  try {
    result = await apiClient.user.getUser({ userId: "self" });
  } catch (err) {
    if (matchesAPIError(err, { status: 401 })) {
      throw new InvalidTokenError();
    }
    throw err;
  }

  if (result.status === 401) {
    throw new InvalidTokenError();
  }

  assertStatus(result, 200);
  return result.data;
}
