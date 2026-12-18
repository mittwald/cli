import { Flags } from "@oclif/core";
import { autoUpdateBackupRetention } from "./autoUpdates.js";

const backupRetentionDays = Math.round(
  autoUpdateBackupRetention.seconds / 86400,
);

/** Flags that control the activation of automatic updates. */
export const autoUpdateActivationFlags = {
  force: Flags.boolean({
    char: "f",
    summary: "do not ask for confirmation.",
    description:
      "When an update within the update range is pending, activating automatic updates installs it right away; this flag skips the confirmation for that.",
  }),
  "create-backup": Flags.boolean({
    summary: "create a project backup before installing a pending update.",
    description: `When an update within the update range is pending, activating automatic updates installs it right away and without the daily backup that precedes regular automatic updates. Unless this flag is negated, a project backup (kept for ${backupRetentionDays} days) is created and awaited before automatic updates are activated. If no update is pending, no backup is created.`,
    allowNo: true,
    default: true,
  }),
};
