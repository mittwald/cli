import { BaseCommand } from "../../../lib/basecommands/BaseCommand.js";
import { assertStatus } from "@mittwald/api-client-commons";
import open from "open";
import {
  mysqlArgs,
  withMySQLId,
} from "../../../lib/resources/database/mysql/flags.js";
import { getMysqlMainUser } from "../../../lib/resources/database/mysql/main_user.js";

export class PhpMyAdmin extends BaseCommand {
  static summary = "Open phpMyAdmin for a MySQL database.";

  static args = { ...mysqlArgs };

  public async run(): Promise<void> {
    const { flags, args } = await this.parse(PhpMyAdmin);
    const databaseId = await withMySQLId(this.apiClient, flags, args);
    const database = await this.apiClient.database.getMysqlDatabase({
      mysqlDatabaseId: databaseId,
    });

    assertStatus(database, 200);

    const mainUser = getMysqlMainUser(database.data);

    const pma = await this.apiClient.database.getMysqlUserPhpMyAdminUrl({
      mysqlUserId: mainUser.id,
    });

    assertStatus(pma, 200);

    await open(pma.data.url);
  }
}
