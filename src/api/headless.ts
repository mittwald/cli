/** Public API of the mittwald CLI for plugins: headless invocation of commands. */

export {
  invokeCommand,
  listHeadlessCommands,
  type HeadlessArg,
  type HeadlessCommand,
  type HeadlessFlag,
  type HeadlessHints,
  type HeadlessInvokeOptions,
  type HeadlessOperation,
} from "../lib/headless/headless.js";
export { HeadlessApiError } from "../lib/headless/errors.js";
export {
  HeadlessConfirmationDeclinedError,
  HeadlessInteractionError,
  type HeadlessInteraction,
  type HeadlessInteractionOptions,
} from "../rendering/process/process_headless.js";
