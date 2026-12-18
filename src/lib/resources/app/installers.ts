import { AppInstaller } from "./Installer.js";

export const nodeInstaller = new AppInstaller(
  "3e7f920b-a711-4d2f-9871-661e1b41a2f0",
  "custom Node.js",
  ["site-title", "entrypoint", "set"] as const,
);

nodeInstaller.mutateFlags = (flags) => {
  (flags["entrypoint"].default as unknown) = "yarn start";
};

export const phpInstaller = new AppInstaller(
  "34220303-cb87-4592-8a95-2eb20a97b2ac",
  "custom PHP",
  ["document-root", "site-title", "set"] as const,
);

export const phpWorkerInstaller = new AppInstaller(
  "fcac178a-e606-4460-a5fd-b3ad0ae7a3cc",
  "PHP worker",
  ["entrypoint", "site-title", "set"] as const,
);

export const pythonInstaller = new AppInstaller(
  "be57d166-dae9-4480-bae2-da3f3c6f0a2e",
  "custom python site",
  ["site-title", "entrypoint", "set"] as const,
);

export const staticInstaller = new AppInstaller(
  "d20baefd-81d2-42aa-bfba-9a3220ae839b",
  "custom static site",
  ["document-root", "site-title"] as const,
);

export const contaoInstaller = new AppInstaller(
  "4916ce3e-cba4-4d2e-9798-a8764aa14cf3",
  "Contao",
  [
    "version",
    "host",
    "admin-firstname",
    "admin-user",
    "admin-email",
    "admin-pass",
    "admin-firstname",
    "admin-lastname",
    "site-title",
    "auto-updates",
  ] as const,
);

export const joomlaInstaller = new AppInstaller(
  "8d404bff-6d75-4833-9eed-1b83b0552585",
  "Joomla!",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "admin-firstname",
    "admin-lastname",
    "site-title",
    "auto-updates",
  ] as const,
);

export const matomoInstaller = new AppInstaller(
  "91fa05e7-34f7-42e8-a8d3-a9c42abd5f8c",
  "Matomo",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "site-title",
    "auto-updates",
  ] as const,
);

export const nextcloudInstaller = new AppInstaller(
  "0b97d59f-ee13-4f18-a1f6-53e1beaf2e70",
  "Nextcloud",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "site-title",
    "auto-updates",
  ] as const,
);

export const shopware5Installer = new AppInstaller(
  "a23acf9c-9298-4082-9e7d-25356f9976dc",
  "Shopware 5",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "admin-firstname",
    "admin-lastname",
    "site-title",
    "shop-email",
    "shop-lang",
    "shop-currency",
    "auto-updates",
  ] as const,
);

export const shopware6Installer = new AppInstaller(
  "12d54d05-7e55-4cf3-90c4-093516e0eaf8",
  "Shopware 6",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "admin-firstname",
    "admin-lastname",
    "site-title",
    "shop-email",
    "shop-lang",
    "shop-currency",
    "auto-updates",
  ] as const,
);

export const typo3Installer = new AppInstaller(
  "352971cc-b96a-4a26-8651-b08d7c8a7357",
  "TYPO3",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "site-title",
    "install-mode",
    "auto-updates",
  ] as const,
);

export const wordpressInstaller = new AppInstaller(
  "da3aa3ae-4b6b-4398-a4a8-ee8def827876",
  "WordPress",
  [
    "version",
    "host",
    "admin-user",
    "admin-email",
    "admin-pass",
    "site-title",
    "auto-updates",
  ] as const,
);
