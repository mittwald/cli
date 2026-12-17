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

export const pythonInstaller = new AppInstaller(
  "be57d166-dae9-4480-bae2-da3f3c6f0a2e",
  "custom python site",
  ["site-title", "entrypoint", "set"] as const,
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
  ] as const,
);
