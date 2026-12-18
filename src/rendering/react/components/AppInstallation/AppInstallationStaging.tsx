import { FC } from "react";
import { Text } from "ink";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import {
  useAppInstallation,
  useStagingForInstallation,
} from "../../../../lib/resources/app/hooks.js";
import { Value } from "../Value.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

const InstallationReference: FC<{
  installation: Pick<AppAppInstallation, "shortId" | "description">;
}> = ({ installation }) => (
  <Text>
    <Value>{installation.shortId}</Value> ({installation.description})
  </Text>
);

/** Shows the source installation of a staging installation. */
export const AppInstallationStagingSource: FC<{
  sourceAppInstallationId: string;
}> = ({ sourceAppInstallationId }) => {
  const source = useAppInstallation(sourceAppInstallationId);
  return <InstallationReference installation={source} />;
};

/** Shows the staging installation of an app installation, if it has one. */
export const AppInstallationStaging: FC<{
  appInstallation: Pick<AppAppInstallation, "id" | "projectId">;
}> = ({ appInstallation }) => {
  const staging = useStagingForInstallation(appInstallation);
  if (!staging) {
    return <Value notSet />;
  }
  return <InstallationReference installation={staging} />;
};
