import { Flags } from "@oclif/core";
import { type HostAccess } from "../../host/host.js";
import { withHeadless } from "../../headless/flags.js";

export const messageFlags = {
  message: withHeadless(
    Flags.string({
      description:
        "The body of the message to send; if neither this nor --message-from is given, an editor will be opened to enter the message.",
      exclusive: ["message-from"],
    }),
    { mode: "required", description: "The body of the message to send." },
  ),
  "message-from": withHeadless(
    Flags.string({
      description:
        "A file from which to read the message to send; may be '-' to read from stdin. If neither this nor --message is given, an editor will be opened to enter the message.",
      exclusive: ["message"],
    }),
    "reject",
  ),
  editor: withHeadless(
    Flags.string({
      description:
        "The editor to use when opening the message for editing; will respect your EDITOR environment variable, and fall back on 'vim' if that is not set.",
      default: process.env.EDITOR || "vim",
    }),
    "ignore",
  ),
};

export async function retrieveMessage(
  flags: {
    message?: string;
    "message-from"?: string;
    editor: string;
  },
  host: HostAccess,
): Promise<string | undefined> {
  if (flags.message) {
    return flags.message;
  }

  if (flags["message-from"]) {
    return flags["message-from"] === "-"
      ? host.readStdin("--message")
      : host.readFile(flags["message-from"], "--message");
  }

  return host.openEditor(flags.editor, "--message");
}
