import React, { FC, PropsWithChildren } from "react";
import maybe from "../../../../lib/util/maybe.js";
import { useVirtualHostsForAppInstallation } from "../../../../lib/resources/domain/virtualhost/hooks.js";
import { Header } from "../Header.js";
import { MittwaldAPIV2 } from "@mittwald/api-client";
import { Box, Text } from "ink";
import buildAppURLsFromIngressList from "../../../../lib/resources/app/buildAppURLsFromIngressList.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

const AppVirtualHostBox: FC<PropsWithChildren> = ({ children }) => {
  return (
    <Box flexDirection="column">
      <Box marginY={1}>
        <Header title="Linked virtual hosts" />
      </Box>
      {children}
    </Box>
  );
};

/**
 * Component to display the virtual hosts linked to an app installation. The
 * ingress list is filtered by the installation ID on the API side; the paths of
 * each virtual host are still matched locally, because a virtual host may route
 * only some of its paths to the installation.
 *
 * @class
 * @param appInstallation
 */
export const AppVirtualHosts: FC<{
  appInstallation: AppAppInstallation;
}> = ({ appInstallation }) => {
  const virtualHosts = maybe(useVirtualHostsForAppInstallation)(
    appInstallation.id,
  );

  if (!virtualHosts || virtualHosts.length === 0) {
    return (
      <AppVirtualHostBox>
        <Text>No virtual hosts are linked to this app installation</Text>
      </AppVirtualHostBox>
    );
  }

  const matchingURLs = buildAppURLsFromIngressList(
    virtualHosts,
    appInstallation.id,
  );

  return (
    <AppVirtualHostBox>
      {matchingURLs.map((url, idx) => (
        <Text key={idx}>{url}</Text>
      ))}
    </AppVirtualHostBox>
  );
};
