import type { HeadlessHints } from "../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { projectArgs } from "../../lib/resources/project/flags.js";
import { FC, ReactNode } from "react";
import {
  SingleResult,
  SingleResultTable,
} from "../../rendering/react/components/SingleResult.js";
import { Box, Text } from "ink";
import { Value } from "../../rendering/react/components/Value.js";
import { IDAndShortID } from "../../rendering/react/components/IDAndShortID.js";
import { CreatedAt } from "../../rendering/react/components/CreatedAt.js";
import { useRenderContext } from "../../rendering/react/context.js";
import { usePromise } from "@mittwald/react-use-promise";
import { ComponentPrinter } from "../../rendering/react/ComponentPrinter.js";
import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { assertStatus, isAxiosError } from "@mittwald/api-client-commons";
import { RenderJson } from "../../rendering/react/json/RenderJson.js";
import Link from "ink-link";
import { ProjectStatus } from "../../rendering/react/components/Project/ProjectStatus.js";
import ByteQuantity from "../../lib/units/ByteQuantity.js";
import { GetFormatter } from "../../rendering/formatter/GetFormatter.js";
import { useProjectDiskUsage } from "../../lib/resources/project/hooks.js";
import { getProject } from "../../lib/resources/project/get.js";

type ProjectHardwareSpec = MittwaldAPIV2.Components.Schemas.ProjectHardwareSpec;
type ProjectVisitorSpec = MittwaldAPIV2.Components.Schemas.ProjectVisitorSpec;
type ProjectProject = MittwaldAPIV2.Components.Schemas.ProjectProject;
type CustomerCustomer = MittwaldAPIV2.Components.Schemas.CustomerCustomer;

const ProjectSpecs: FC<{
  project: ProjectProject;
  spec: ProjectHardwareSpec | ProjectVisitorSpec;
}> = ({ project, spec }) => {
  if ("cpu" in spec) {
    const usage = useProjectDiskUsage(project);

    const used = usage.usedBytes ? (
      <Text>
        {" "}
        (<Value>{ByteQuantity.fromBytes(usage.usedBytes).format()}</Value> used)
      </Text>
    ) : undefined;

    return (
      <SingleResult
        title="Compute resources"
        rows={{
          CPUs: <Value>{spec.cpu}</Value>,
          Memory: <Value>{(spec as any).memory}</Value>, // eslint-disable-line
          Storage: (
            <Text>
              <Value>{spec.storage}</Value>
              {used}
            </Text>
          ),
        }}
      />
    );
  }
};

const ProjectCustomer: FC<{ customer: CustomerCustomer }> = ({ customer }) => {
  return (
    <SingleResultTable
      rows={{
        ID: <Value>{customer.customerId}</Value>,
        Customernumber: <Value>{customer.customerNumber}</Value>,
        Name: <Value>{customer.name}</Value>,
      }}
    />
  );
};

const GetProject: FC<{ response: ProjectProject }> = ({ response }) => {
  const { apiClient } = useRenderContext();
  const customer = usePromise(
    async (id) => {
      try {
        return await apiClient.customer.getCustomer({ customerId: id });
      } catch (e) {
        // The user might have access to the project, but not to the customer
        // it belongs to. The API client is configured to throw on non-2xx
        // responses (see api_retry.ts), so a 403 rejects here rather than
        // returning a response. Swallow the permission error and fall back to
        // displaying just the customer ID (see #1955).
        if (isAxiosError(e) && e.response?.status === 403) {
          return null;
        }
        throw e;
      }
    },
    [response.customerId],
  );

  const vhosts = usePromise(
    (id) =>
      apiClient.domain.ingressListIngresses({
        queryParameters: { projectId: id },
      }),
    [response.id],
  );

  assertStatus(vhosts, 200);

  const host = vhosts.data.find((h) => h.isDefault)?.hostname;
  const url = host ? `https://${host}` : undefined;
  const rows = {
    "Project ID": <IDAndShortID object={response} />,
    "Created At": <CreatedAt object={response} />,
    Status: <ProjectStatus project={response} />,
    // Indicate missing access when the user can see the project but not the
    // customer it belongs to (see the loader above and #1955).
    Customer:
      customer && customer.status === 200 ? (
        <ProjectCustomer customer={customer.data} />
      ) : (
        <Text color="gray">no access</Text>
      ),
  };

  const sections = [
    <SingleResult
      key="primary"
      title={
        <>
          PROJECT DETAILS: <Value>{response.description}</Value>
        </>
      }
      rows={rows}
    />,
    <SingleResult
      key="access"
      title="Access"
      rows={{
        "HTTP(S)":
          host && url ? (
            <Link url={url}>
              <Value>{host}</Value>
            </Link>
          ) : (
            <Value notSet />
          ),
        "SSH/SFTP": (
          <Text>
            <Value>
              ssh.{response.clusterID}.{response.clusterDomain}
            </Value>{" "}
            <Text color="gray">
              (Use the "project ssh" command to connect directly using the CLI)
            </Text>
          </Text>
        ),
      }}
    />,
  ];

  if (response.spec) {
    sections.push(
      <ProjectSpecs key="specs" project={response} spec={response.spec} />,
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
  static description = "Get details of a project";

  static flags = { ...RenderBaseCommand.buildFlags() };
  static args = { ...projectArgs };

  protected formatter: GetFormatter = new GetFormatter<ProjectProject>(
    new ComponentPrinter((r) => <GetProject response={r} />),
  );

  public async headlessResult(): Promise<ProjectProject> {
    return this.loadProject();
  }

  protected render(): ReactNode {
    const project = usePromise(() => this.loadProject(), []);

    if (this.flags.output === "json") {
      return <RenderJson name="project" data={project} />;
    }

    return <GetProject response={project} />;
  }

  private async loadProject(): Promise<ProjectProject> {
    const projectId = await this.withProjectId(Get);
    return getProject(this.apiClient, projectId);
  }
}
