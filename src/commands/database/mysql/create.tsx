import { ExecRenderBaseCommand } from "../../../lib/basecommands/ExecRenderBaseCommand.js";
import { projectFlags } from "../../../lib/resources/project/flags.js";
import {
  makeProcessRenderer,
  processFlags,
} from "../../../rendering/process/process_flags.js";
import { ReactNode } from "react";
import { Flags } from "@oclif/core";
import { ProcessRenderer } from "../../../rendering/process/process.js";
import { assertStatus } from "@mittwald/api-client-commons";
import { Success } from "../../../rendering/react/components/Success.js";
import { Value } from "../../../rendering/react/components/Value.js";
import type { MittwaldAPIV2, MittwaldAPIV2Client } from "@mittwald/api-client";
import { isHeadlessConfig } from "../../../lib/headless/config.js";
import { HeadlessInteractionError } from "../../../rendering/process/process_headless.js";

type Database = MittwaldAPIV2.Components.Schemas.DatabaseMySqlDatabase;
type User = MittwaldAPIV2.Components.Schemas.DatabaseMySqlUser;

type CreateParam = Parameters<
  MittwaldAPIV2Client["database"]["createMysqlDatabase"]
>[0]["data"];

type Result = {
  databaseId: string;
  userId: string;
};

export class Create extends ExecRenderBaseCommand<typeof Create, Result> {
  static summary = "Create a new MySQL database";
  static flags = {
    ...projectFlags,
    ...processFlags,
    description: Flags.string({
      char: "d",
      summary: "a description for the database",
      required: true,
    }),
    version: Flags.string({
      summary: "the MySQL version to use",
      description:
        'Use the "database mysql versions" command to list available versions',
      required: true,
    }),
    collation: Flags.string({
      summary: "the collation to use",
      default: "utf8mb4_unicode_ci",
    }),
    "character-set": Flags.string({
      summary: "the character set to use",
      default: "utf8mb4",
    }),
    "user-password": Flags.string({
      summary: "the password to use for the default user",
      env: "MYSQL_PWD",
    }),
    "user-external": Flags.boolean({
      summary: "enable external access for default user",
      default: false,
    }),
    "user-access-level": Flags.custom<"full">({
      summary: "the access level preset for the default user",
      deprecated: true,
      options: ["full"],
      default: "full",
    })(),
  };

  protected async exec(): Promise<Result> {
    const p = makeProcessRenderer(
      this.flags,
      "Creating a new MySQL database",
      this.config,
    );
    this.assertHeadlessPasswordInput();
    const projectId = await this.withProjectId(Create);

    const {
      description,
      version,
      collation,
      "character-set": characterSet,
      "user-external": externalAccess,
      "user-access-level": accessLevel,
    } = this.flags;

    const password = await this.getPassword(p);

    const db = await this.createMySQLDatabase(
      p,
      projectId,
      {
        description,
        version,
        characterSettings: {
          collation,
          characterSet,
        },
      },
      {
        password,
        externalAccess,
        accessLevel,
      },
    );

    const database = await p.runStep("fetching database", async () => {
      const response = await this.apiClient.database.getMysqlDatabase({
        mysqlDatabaseId: db.id,
      });
      assertStatus(response, 200);
      return response.data;
    });

    const user = await p.runStep("fetching user", async () => {
      const response = await this.apiClient.database.getMysqlUser({
        mysqlUserId: db.userId,
      });
      assertStatus(response, 200);
      return response.data;
    });

    await p.complete(<DatabaseCreateSuccess database={database} user={user} />);

    return { databaseId: db.id, userId: db.userId };
  }

  private async createMySQLDatabase(
    p: ProcessRenderer,
    projectId: string,
    database: Omit<CreateParam["database"], "projectId">,
    user: CreateParam["user"],
  ) {
    return await p.runStep("creating MySQL database", async () => {
      const r = await this.apiClient.database.createMysqlDatabase({
        projectId,
        data: {
          database,
          user,
        },
      });

      assertStatus(r, 201);
      return r.data;
    });
  }

  private assertHeadlessPasswordInput(): void {
    if (!isHeadlessConfig(this.config) || !this.flags["user-password"]) {
      return;
    }

    const providedByFlag = this.argv.some(
      (arg) => arg === "--user-password" || arg.startsWith("--user-password="),
    );
    if (!providedByFlag) {
      throw new HeadlessInteractionError(
        "Flag --user-password does not read MYSQL_PWD when running headless; pass --user-password explicitly",
      );
    }
  }

  private async getPassword(p: ProcessRenderer): Promise<string> {
    if (this.flags["user-password"]) {
      return this.flags["user-password"];
    }

    return await p.addInput("enter password for default user", true);
  }

  protected render({ databaseId }: Result): ReactNode {
    if (this.flags.quiet) {
      return databaseId;
    }
  }
}

function DatabaseCreateSuccess({
  database,
  user,
}: {
  database: Database;
  user: User;
}) {
  return (
    <Success>
      The database <Value>{database.name}</Value> and the user{" "}
      <Value>{user.name}</Value> were successfully created.
    </Success>
  );
}
