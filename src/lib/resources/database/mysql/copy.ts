import { MittwaldAPIV2 } from "@mittwald/api-client";

type Database = MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;

/**
 * Determines whether the database created by copying another MySQL database has
 * finished copying.
 *
 * The copy is created asynchronously: the API returns the ID of the new
 * database right away, and the database becomes ready once the data has been
 * copied into it.
 *
 * Besides "ready", the status must have been set after the database was
 * created. A status set at creation time may describe the desired state rather
 * than the actual one, so it does not prove that the copy has finished. Both
 * timestamps come from the API, so comparing them is not affected by clock skew
 * on the client.
 */
export function isCopyComplete(database: Database): boolean {
  return (
    database.status === "ready" &&
    database.isReady &&
    Date.parse(database.statusSetAt) > Date.parse(database.createdAt)
  );
}
