import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";

type DatabaseMySqlDatabase =
  MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;
type DatabaseMySqlUser = MittwaldAPIV2.Components.Schemas.DatabaseMySqlUser;

export async function getMySQLDatabase(
  apiClient: MittwaldAPIV2Client,
  mysqlDatabaseId: string,
): Promise<DatabaseMySqlDatabase> {
  const response = await apiClient.database.getMysqlDatabase({
    mysqlDatabaseId,
  });
  assertStatus(response, 200);
  return response.data;
}

export async function getMySQLUser(
  apiClient: MittwaldAPIV2Client,
  mysqlUserId: string,
): Promise<DatabaseMySqlUser> {
  const response = await apiClient.database.getMysqlUser({ mysqlUserId });
  assertStatus(response, 200);
  return response.data;
}
