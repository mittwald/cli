import { CoreBaseCommand } from "./CoreBaseCommand.js";

/**
 * Base command class for commands that do not require authentication. This
 * class extends CoreBaseCommand directly, bypassing the --token flag from
 * BaseCommand.
 */
export abstract class UnauthenticatedBaseCommand extends CoreBaseCommand {
  // No baseFlags defined - we don't want the --token flag for these commands
  protected authenticationRequired = false;
}
