import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import {
  mysqlArgs,
  mysqlDefaultUserFlags,
  withMySQLId,
} from "../../../lib/resources/database/mysql/flags.js";
import {
  getMySQLDatabase,
  getMySQLUser,
} from "../../../lib/resources/database/mysql/database.js";
import { isCopyComplete } from "../../../lib/resources/database/mysql/copy.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { Success } from "../../../rendering/react/components/Success.js";
import { Value } from "../../../rendering/react/components/Value.js";
import { waitFlags, waitUntil } from "../../../lib/wait.js";
import { Flags } from "@oclif/core";
import { ReactNode } from "react";
import { MittwaldAPIV2 } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";

type Database = MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;
type User = MittwaldAPIV2.Components.Schemas.DatabaseMySqlUser;

type Result = {
  databaseId: string;
  userId: string;
};

export class Copy extends ExecRenderBaseCommand<typeof Copy, Result> {
  static summary = "Copy a MySQL database into a new database";
  static description = `\
The copy is created in the same project as the source database, with a new default user of its own. The data is copied asynchronously; use the --wait flag to wait until the copy has finished.

When the --quiet flag is set, the command prints the ID of the new database.`;

  static args = { ...mysqlArgs };
  static flags = {
    ...processFlags,
    ...waitFlags,
    description: Flags.string({
      char: "d",
      summary: "a description for the new database",
      required: true,
    }),
    ...mysqlDefaultUserFlags,
  };

  static examples = [
    {
      description:
        "Copy a database, and wait for the copy to finish (the password of the new default user is read from the MYSQL_PWD environment variable)",
      command:
        '<%= config.bin %> database mysql copy <database-id> --description "WordPress staging" --wait',
    },
    {
      description:
        "Copy a database, and print only the ID of the new database (for example, to use it in a script)",
      command:
        '<%= config.bin %> database mysql copy <database-id> --description "WordPress staging" --wait --quiet',
    },
  ];

  protected async exec(): Promise<Result> {
    const p = makeProcessRenderer(this.flags, "Copying a MySQL database");
    const mysqlDatabaseId = await withMySQLId(
      this.apiClient,
      this.flags,
      this.args,
    );

    const { description, "user-external": externalAccess } = this.flags;

    const source = await p.runStep("fetching source database", () =>
      getMySQLDatabase(this.apiClient, mysqlDatabaseId),
    );

    const password = await this.getPassword(p);

    const copy = await p.runStep("starting database copy", async () => {
      const response = await this.apiClient.database.copyMysqlDatabase({
        mysqlDatabaseId,
        data: {
          description,
          user: {
            password,
            externalAccess,
            accessLevel: "full",
          },
        },
      });
      assertStatus(response, 201);
      return response.data;
    });

    if (this.flags.wait) {
      await this.waitUntilCopied(p, copy.id);
    }

    const database = await p.runStep("fetching new database", () =>
      getMySQLDatabase(this.apiClient, copy.id),
    );

    const user = await p.runStep("fetching new user", () =>
      getMySQLUser(this.apiClient, copy.userId),
    );

    await p.complete(
      <CopiedDatabase
        source={source}
        database={database}
        user={user}
        finished={this.flags.wait}
      />,
    );

    return { databaseId: copy.id, userId: copy.userId };
  }

  private async getPassword(p: ProcessRenderer): Promise<string> {
    if (this.flags["user-password"]) {
      return this.flags["user-password"];
    }

    return await p.addInput("enter password for default user", true);
  }

  private async waitUntilCopied(
    p: ProcessRenderer,
    mysqlDatabaseId: string,
  ): Promise<void> {
    const step = p.addStep("waiting for the copy to finish");

    await waitUntil<Database>(async () => {
      const response = await this.apiClient.database.getMysqlDatabase({
        mysqlDatabaseId,
      });

      if (response.status === 200 && isCopyComplete(response.data)) {
        return response.data;
      }

      return null;
    }, this.flags["wait-timeout"]);

    step.complete();
  }

  protected render({ databaseId }: Result): ReactNode {
    if (this.flags.quiet) {
      return databaseId;
    }
  }
}

function CopiedDatabase({
  source,
  database,
  user,
  finished,
}: {
  source: Database;
  database: Database;
  user: User;
  finished: boolean;
}) {
  if (finished) {
    return (
      <Success>
        The database <Value>{source.name}</Value> was copied to{" "}
        <Value>{database.name}</Value>, with the user <Value>{user.name}</Value>
        .
      </Success>
    );
  }

  return (
    <Success>
      The database <Value>{source.name}</Value> is being copied to{" "}
      <Value>{database.name}</Value>, with the user <Value>{user.name}</Value>.
    </Success>
  );
}
