import { UnauthenticatedBaseCommand } from "../../lib/basecommands/UnauthenticatedBaseCommand.js";

const deprecationMessage =
  '"mw experimental deploy" has moved to the zerodeploy plugin. Install the plugin with "mw plugins install zerodeploy", and use "mw zerodeploy run" instead; it accepts the same flags.';

export class Deploy extends UnauthenticatedBaseCommand {
  static summary =
    'Deprecated: use "mw zerodeploy run" from the zerodeploy plugin instead.';
  static description = `\
This command has moved to the zerodeploy plugin and no longer deploys anything. To build the application in the current directory and deploy it as a container, install the plugin with "mw plugins install zerodeploy" and use "mw zerodeploy run" instead; it accepts the same flags.

The command exits with a non-zero exit code, so that scripts that still use it fail instead of silently skipping the deployment.`;

  static state = "deprecated";
  static deprecationOptions = {
    message: deprecationMessage,
  };

  // Accept (and ignore) the flags of the former command, so that the
  // deprecation message is shown instead of a flag parsing error.
  static strict = false;

  public async run(): Promise<void> {
    // oclif prints the deprecation message before running the command.
    this.exit(1);
  }
}
