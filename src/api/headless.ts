/**
 * Public API of the mittwald CLI for plugins: headless invocation of list and
 * get commands.
 */

export {
  invokeCommand,
  listHeadlessCommands,
  type HeadlessArg,
  type HeadlessCommand,
  type HeadlessFlag,
  type HeadlessInvokeOptions,
} from "../lib/headless/headless.js";
