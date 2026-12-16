import { ExecRenderBaseCommand } from "../../lib/basecommands/ExecRenderBaseCommand.js";
import { Flags } from "@oclif/core";
import {
  makeProcessRenderer,
  processFlags,
} from "../../rendering/process/process_flags.js";
import { ReactNode } from "react";
import { ProcessRenderer } from "../../rendering/process/process.js";
import crypto from "crypto";
import { Value } from "../../rendering/react/components/Value.js";
import {
  assertStatus,
  AxiosRequestConfig,
  AxiosResponseHeaders,
  RawAxiosResponseHeaders,
} from "@mittwald/api-client-commons";
import { waitUntil } from "../../lib/wait.js";
import axios from "axios";
import * as fs from "fs";
import {
  verifyFileChecksum,
  writeStreamToFile,
} from "../../lib/resources/backup/download.js";
import { Success } from "../../rendering/react/components/Success.js";
import ByteQuantity, {
  ByteQuantityFormattingOptions,
} from "../../lib/units/ByteQuantity.js";
import Duration from "../../lib/units/Duration.js";
import { backupArgs, withBackupId } from "../../lib/resources/backup/flags.js";

type Result = { outputFilename: string };

export class Download extends ExecRenderBaseCommand<typeof Download, Result> {
  static headless = false;
  static description = "Download a backup to your local disk";
  static args = { ...backupArgs };
  static flags = {
    ...processFlags,
    output: Flags.string({
      description:
        "the file to write the backup to; if omitted, the filename will be determined by the server.",
    }),
    format: Flags.custom<"tar" | "zip">({
      description: "the file format to download the backup in.",
      options: ["tar", "zip"],
      default: "tar",
    })(),
    password: Flags.string({
      summary: "the password to encrypt the backup with.",
      description: `\
        CAUTION #1: this is not stored anywhere.
        CAUTION #2: it is dangerous to use this option, as the password might be stored in your shell history.`,
      exclusive: ["generate-password", "prompt-password"],
    }),
    "generate-password": Flags.boolean({
      summary: "generate a random password to encrypt the backup with.",
      description: "CAUTION: this is not stored anywhere.",
      exclusive: ["password", "prompt-password"],
    }),
    "prompt-password": Flags.boolean({
      summary: "prompt for a password to encrypt the backup with.",
      description: "CAUTION: this is not stored anywhere.",
      exclusive: ["password", "generate-password"],
    }),
    resume: Flags.boolean({
      summary: "resume a previously interrupted download.",
      dependsOn: ["output"],
    }),
  };
  static aliases = ["project:backup:download"];
  static deprecateAliases = true;

  protected async getPassword(p: ProcessRenderer): Promise<string | undefined> {
    if (this.flags.password) {
      return this.flags.password;
    }

    if (this.flags["generate-password"]) {
      const password = await p.runStep("generating password", async () => {
        return crypto.randomBytes(32).toString("ascii").substring(0, 32);
      });
      p.addInfo(`generated password: ${password}`);
      return password;
    }

    if (this.flags["prompt-password"]) {
      return await p.addInput("enter backup password", true);
    }

    return undefined;
  }

  protected async exec(): Promise<Result> {
    const p = makeProcessRenderer(
      this.flags,
      "Downloading backup",
      this.config,
    );
    const projectBackupId = await withBackupId(
      this.apiClient,
      Download,
      this.flags,
      this.args,
      this.config,
    );
    const { format } = this.flags;
    const password = await this.getPassword(p);

    const backup = await p.runStep("fetching backup", async () => {
      const r = await this.apiClient.backup.getProjectBackup({
        projectBackupId,
      });
      assertStatus(r, 200);
      return r.data;
    });

    if (backup.export && backup.export.phase !== "Expired") {
      p.addInfo("backup download is already prepared");
    } else {
      await p.runStep("preparing backup download", async () => {
        const r = await this.apiClient.backup.createProjectBackupExport({
          projectBackupId,
          data: {
            format,
            password,
          },
        });

        assertStatus(r, 204);
      });
    }

    const backupExport = await p.runStep(
      "waiting for backup download to be ready",
      () => {
        return waitUntil(async () => {
          const r = await this.apiClient.backup.getProjectBackup({
            projectBackupId,
          });
          assertStatus(r, 200);

          if (r.data.export?.phase === "Completed") {
            return r.data.export;
          }

          return null;
        }, Duration.fromString("1h"));
      },
    );

    if (!backupExport.downloadURL) {
      throw new Error("backup download is not ready");
    }

    const reqConfig: AxiosRequestConfig = { responseType: "stream" };
    if (
      this.flags.resume &&
      this.flags.output &&
      fs.existsSync(this.flags.output)
    ) {
      const stat = fs.statSync(this.flags.output);
      const range = `bytes=${stat.size}-`;

      reqConfig.headers = { Range: range };

      p.addInfo(`resuming download starting at ${stat.size} bytes`);
    }

    const downloadStep = p.addStep("downloading backup");
    const resp = await axios(backupExport.downloadURL, reqConfig);
    const contentLength = this.getContentLength(resp.headers["content-length"]);
    const size = ByteQuantity.fromBytes(
      Number.isFinite(contentLength) ? contentLength : 0,
    );
    let downloaded = ByteQuantity.fromBytes(0);

    const outputFilename = this.getFilename(resp.headers);

    const byteFormattingOpts: ByteQuantityFormattingOptions = {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    };

    resp.data.on("data", (chunk: { length: number }) => {
      downloaded = downloaded.add(ByteQuantity.fromBytes(chunk.length));
      downloadStep.progress(
        downloaded.format(byteFormattingOpts) +
          " of " +
          size.format(byteFormattingOpts),
      );
    });

    try {
      await writeStreamToFile(resp.data, outputFilename, this.flags.resume);
      downloadStep.complete();
    } catch (err) {
      downloadStep.error(err);
      throw err;
    }

    const expectedChecksum = backupExport.sha256Checksum;
    if (expectedChecksum) {
      await p.runStep("verifying checksum", () =>
        verifyFileChecksum(outputFilename, expectedChecksum),
      );
    } else {
      p.addInfo(
        "Warning: the API provided no checksum for this backup; the downloaded file could not be verified",
      );
    }

    p.complete(
      <Success>
        The backup was successfully downloaded to{" "}
        <Value>{outputFilename}</Value>
      </Success>,
    );

    return { outputFilename };
  }

  protected getContentLength(contentLengthHeader: unknown): number {
    if (typeof contentLengthHeader === "string") {
      return parseInt(contentLengthHeader, 10);
    }

    if (Array.isArray(contentLengthHeader)) {
      return parseInt(contentLengthHeader[0] || "0", 10);
    }

    if (typeof contentLengthHeader === "number") {
      return contentLengthHeader;
    }

    return 0;
  }

  protected getFilename(
    headers: RawAxiosResponseHeaders | AxiosResponseHeaders,
  ): string {
    if (this.flags.output) {
      return this.flags.output;
    }

    const disposition = headers["content-disposition"];
    if (disposition) {
      const match = disposition.match(/filename=("?)(.*)\1/);
      if (match) {
        return match[2];
      }
    }

    if (this.flags.format === "tar") {
      return "backup.tar.gz";
    }
    return "backup.zip";
  }

  protected render(executionResult: Result): ReactNode {
    if (this.flags.quiet) {
      return executionResult.outputFilename;
    }
    return undefined;
  }
}
