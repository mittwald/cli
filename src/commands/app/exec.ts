import { spawnSync } from "child_process";
import { Args, Flags } from "@oclif/core";
import { ExtendedBaseCommand } from "../../lib/basecommands/ExtendedBaseCommand.js";
import { sshConnectionFlags } from "../../lib/resources/ssh/flags.js";
import { sshUsageDocumentation } from "../../lib/resources/ssh/doc.js";
import { buildSSHClientFlags } from "../../lib/resources/ssh/connection.js";
import { appInstallationFlags } from "../../lib/resources/app/flags.js";
import { getSSHConnectionForAppInstallation } from "../../lib/resources/ssh/appinstall.js";
import shellEscape from "shell-escape";
import { prepareEnvironmentVariables } from "../../lib/resources/ssh/environment.js";

export default class Exec extends ExtendedBaseCommand<typeof Exec> {
  static headless = false;
  static summary =
    "Execute a command in an app installation via SSH non-interactively.";
  static description = sshUsageDocumentation;

  static args = {
    command: Args.string({
      description: "Command to execute in the app installation",
      required: true,
    }),
  };

  static flags = {
    ...sshConnectionFlags,
    ...appInstallationFlags,
    workdir: Flags.string({
      char: "w",
      summary: "working directory where the command will be executed",
      default: undefined,
    }),
    env: Flags.string({
      char: "e",
      summary:
        "environment variables to set for the command (format: KEY=VALUE)",
      multiple: true,
      multipleNonGreedy: true,
    }),
    quiet: Flags.boolean({
      char: "q",
      summary: "disable informational output, only show command results",
      default: false,
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Exec);
    const appInstallationId = await this.withAppInstallationId(Exec);

    const { host, user, directory } = await getSSHConnectionForAppInstallation(
      this.apiClient,
      appInstallationId,
      flags["ssh-user"],
    );

    if (!flags.quiet) {
      this.log("executing command on %s as %s", host, user);
    }

    const command = args.command;
    const workdir = flags.workdir ?? directory;

    // Build the command to execute
    let execCommand = "";

    // Add environment variables if provided
    if (flags.env && flags.env.length > 0) {
      execCommand += prepareEnvironmentVariables(flags.env);
    }

    // Change to working directory if specified, otherwise use app directory
    execCommand += `cd ${shellEscape([workdir])} && `;

    // Add the actual command
    execCommand += command;

    const sshArgs = buildSSHClientFlags(user, host, flags, {
      interactive: false,
      configDir: this.config.configDir,
    });

    const wrappedExecCommand = shellEscape(["/bin/bash", "-c", execCommand]);

    this.debug("running ssh %o, with command %o", sshArgs, wrappedExecCommand);

    const result = spawnSync("/usr/bin/ssh", [...sshArgs, wrappedExecCommand], {
      stdio: "inherit",
    });

    if (result.status !== 0) {
      this.error(`Command failed with exit code ${result.status}`);
    }
  }
}
