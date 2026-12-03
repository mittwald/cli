/**
 * This class represents a custom error thrown when the API rejects the API
 * token that the CLI is using (for example, because it has expired or has been
 * revoked).
 *
 * This is a dedicated error class so that the error handler can check for this
 * specific type of error and present it differently to the user.
 */
export default class InvalidTokenError extends Error {
  override name = "InvalidTokenError";

  constructor() {
    super(
      "The API rejected your API token; it might have expired or been revoked. Please run 'mw login token' to store a new token, or provide a valid token using --token or the MITTWALD_API_TOKEN env var.",
    );
  }
}
