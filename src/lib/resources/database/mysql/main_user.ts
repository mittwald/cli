import { MittwaldAPIV2 } from "@mittwald/api-client";

type DatabaseMySqlDatabase =
  MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;
type DatabaseMySqlUser = MittwaldAPIV2.Components.Schemas.DatabaseMySqlUser;

/**
 * Returns the main user embedded in a MySQL database resource.
 *
 * The API embeds the main user in the database itself, so no separate lookup of
 * the database's users is necessary.
 */
export function getMysqlMainUser(
  database: DatabaseMySqlDatabase,
): DatabaseMySqlUser {
  if (!database.mainUser) {
    throw new Error(`No main user found for database ${database.name}`);
  }

  return database.mainUser;
}
