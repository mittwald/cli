import type { HeadlessHints } from "../../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { Args } from "@oclif/core";
import { RenderBaseCommand } from "../../../lib/basecommands/RenderBaseCommand.js";
import { FC, ReactNode } from "react";
import { usePromise } from "@mittwald/react-use-promise";
import { assertStatus } from "@mittwald/api-client-commons";
import { RenderJson } from "../../../rendering/react/json/RenderJson.js";
import { useRenderContext } from "../../../rendering/react/context.js";
import { SingleResult } from "../../../rendering/react/components/SingleResult.js";
import { Value } from "../../../rendering/react/components/Value.js";
import { Box, Text } from "ink";
import { Header } from "../../../rendering/react/components/Header.js";
import { DnsValidationErrors } from "../../../rendering/react/components/Ingress/DnsValidationErrors.js";
import { OwnershipVerification } from "../../../rendering/react/components/Ingress/OwnershipVerification.js";
import { needsOwnershipVerification } from "../../../lib/resources/domain/virtualhost/ownership.js";
import { getVirtualHost } from "../../../lib/resources/domain/virtualhost/ingress.js";

type IngressIngress = MittwaldAPIV2.Components.Schemas.IngressIngress;
type IngressPath = MittwaldAPIV2.Components.Schemas.IngressPath;

export type PathParams =
  MittwaldAPIV2.Paths.V2IngressesIngressId.Get.Parameters.Path;

const IngressPathItem: FC<{ path: IngressPath }> = ({ path }) => {
  if ("useDefaultPage" in path.target) {
    return <Text>{"->"} Default page</Text>;
  }

  if ("url" in path.target) {
    return (
      <Text>
        {"->"} Redirect: <Value>{path.target.url}</Value>
      </Text>
    );
  }

  if ("installationId" in path.target) {
    const { apiClient } = useRenderContext();
    const installation = usePromise(
      (id) =>
        apiClient.app.getAppinstallation({
          appInstallationId: id,
        }),
      [path.target.installationId],
    );
    assertStatus(installation, 200);

    const app = usePromise(
      (id) => apiClient.app.getApp({ appId: id }),
      [installation.data.appId],
    );
    assertStatus(app, 200);

    return (
      <Text>
        {"->"} App: <Value>{app.data.name}</Value>, installed at{" "}
        <Value>{installation.data.installationPath}</Value>
      </Text>
    );
  }
};

const IngressPaths: FC<{ ingress: IngressIngress }> = ({ ingress }) => {
  const paths: Record<string, ReactNode> = {};

  for (const path of ingress.paths) {
    paths[path.path] = <IngressPathItem path={path} />;
  }

  return <SingleResult title="Paths" rows={paths} />;
};

const VirtualHostDetails: FC<{ ingress: IngressIngress }> = ({ ingress }) => {
  const rows = {
    "Virtual Host ID": <Value>{ingress.id}</Value>,
    Hostname: <Value>{ingress.hostname}</Value>,
    "IP addresses": <Value>{ingress.ips.v4.join("\n")}</Value>,
    ...(ingress.ownership.txtRecord
      ? {
          "Domain ownership": (
            <Value>
              {ingress.ownership.verified ? "verified" : "not verified"}
            </Value>
          ),
        }
      : {}),
  };
  const sections = [
    <SingleResult
      key="primary"
      title={
        <>
          VIRTUAL HOST DETAILS: <Value>{ingress.hostname}</Value>
        </>
      }
      rows={rows}
    />,
    <IngressPaths key="paths" ingress={ingress} />,
  ];

  if (needsOwnershipVerification(ingress)) {
    sections.push(
      <Box key="ownership" marginY={1}>
        <OwnershipVerification ingress={ingress} />
      </Box>,
    );
  }

  if (ingress.dnsValidationErrors.length > 0) {
    sections.push(
      <Box key="dns-validation-errors" flexDirection="column">
        <Box marginY={1}>
          <Header title="DNS validation errors" />
        </Box>
        <DnsValidationErrors ingress={ingress} />
      </Box>,
    );
  }

  return (
    <Box flexDirection="column" marginBottom={1}>
      {sections}
    </Box>
  );
};

export class Get extends RenderBaseCommand<typeof Get> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static description = "Get a virtual host.";

  static flags = { ...RenderBaseCommand.buildFlags() };
  static args = {
    "ingress-id": Args.string({
      summary: "The ID of the ingress to get.",
      required: true,
    }),
  };

  public async headlessResult(): Promise<IngressIngress> {
    return getVirtualHost(this.apiClient, this.args["ingress-id"]);
  }

  protected render(): ReactNode {
    const ingress = usePromise(
      () => getVirtualHost(this.apiClient, this.args["ingress-id"]),
      [],
    );

    if (this.flags.output === "json") {
      return <RenderJson name="ingress" data={ingress} />;
    }

    return <VirtualHostDetails ingress={ingress} />;
  }
}
