/** Public API of the mittwald CLI for plugins: headless invocation of commands. */

export {
  invokeCommand,
  listHeadlessCommands,
  type HeadlessArg,
  type HeadlessCommand,
  type HeadlessFlag,
  type HeadlessInvokeOptions,
  type HeadlessOperation,
} from "../lib/headless/headless.js";
export { HeadlessInteractionError } from "../rendering/process/process_headless.js";
