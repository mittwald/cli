import { Flags } from "@oclif/core";

export const deprecatedDatabasePurposeFlag = Flags.string({
  summary: "the purpose the database serves for the app installation.",
  description:
    "This flag has no effect. The purpose is determined by the platform: databases that are created together with an app are 'primary', databases that are linked afterwards are 'custom'.",
  options: ["primary", "cache", "custom"],
  required: false,
  deprecated: {
    message:
      'The "--purpose" flag of "app database link" has no effect, since the purpose of a database is determined by the platform.',
  },
});

export const databasePurposeSelectorFlag = Flags.string({
  summary: "the purpose of the linked database to act on.",
  description:
    "Selects which linked database to act on by its purpose ('primary', 'cache' or 'custom'). Only needed when the app installation has more than one linked database.",
  options: ["primary", "cache", "custom"],
  required: false,
});

export const adminUserIdFlag = Flags.string({
  summary: "the ID of the database user to link as the administrative user.",
  description:
    "The ID of the database user that should be used as the administrative ('admin') user for the linked database.",
  required: true,
});
