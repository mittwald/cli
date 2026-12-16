import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { assertStatus } from "@mittwald/api-client-commons";
import { usePromise } from "@mittwald/react-use-promise";
import { projectArgs } from "../../../lib/resources/project/flags.js";
import { RenderBaseCommand } from "../../../lib/basecommands/RenderBaseCommand.js";
import { ReactNode } from "react";
import { SingleResult } from "../../../rendering/react/components/SingleResult.js";
import { Box, Text } from "ink";
import { Value } from "../../../rendering/react/components/Value.js";
import { Flags } from "@oclif/core";
import { Note, noteColor } from "../../../rendering/react/components/Note.js";
import { ListItem } from "../../../rendering/react/components/ListItem.js";
import ByteQuantity from "../../../lib/units/ByteQuantity.js";
import maybe from "../../../lib/util/maybe.js";
import { getProjectDiskUsage } from "../../../lib/resources/project/diskUsage.js";

export type PathParams =
  MittwaldAPIV2.Paths.V2ProjectsProjectIdFilesystemDiskUsage.Get.Parameters.Path;

type ProjectProject = MittwaldAPIV2.Components.Schemas.ProjectProject;
type ProjectFilesystemUsagesDisk =
  MittwaldAPIV2.Components.Schemas.ProjectFilesystemUsagesDisk;

export class Usage extends RenderBaseCommand<typeof Usage> {
  static description = "Get a project directory filesystem usage.";

  static flags = {
    ...RenderBaseCommand.buildFlags(),
    human: Flags.boolean({
      description: "Display human readable sizes.",
    }),
  };
  static args = { ...projectArgs };

  public async headlessResult(): Promise<ProjectFilesystemUsagesDisk> {
    const project = await this.loadProject();
    return this.loadDiskUsage(project);
  }

  protected render(): ReactNode {
    const project = usePromise(() => this.loadProject(), []);
    const projectDiskUsage = usePromise(
      (p: ProjectProject) => this.loadDiskUsage(p),
      [project],
    );

    const planLimitStr = project.spec?.storage ?? undefined;
    const planLimit = planLimitStr
      ? ByteQuantity.fromString(planLimitStr)
      : undefined;

    const formatSize = this.flags.human
      ? (bytes: ByteQuantity) => <Value>{bytes.format()}</Value>
      : (bytes: ByteQuantity) => <Value>{bytes.bytes}</Value>;
    const formatMaybe = (bytes: ByteQuantity | undefined) => (
      <Text>{bytes ? formatSize(bytes) : <Value notSet />}</Text>
    );
    const usageRelative =
      planLimit && projectDiskUsage.usedBytes
        ? projectDiskUsage.usedBytes / planLimit.bytes
        : undefined;

    const UsageRelative = () => {
      if (!usageRelative) {
        return undefined;
      }

      return (
        <Text>
          {" "}
          {"("}relative: <Value>{Math.round(usageRelative * 100)}%</Value>)
        </Text>
      );
    };

    const maybeQuantity = maybe(ByteQuantity.fromBytes);

    const total = maybeQuantity(projectDiskUsage.totalBytes);
    const used = maybeQuantity(projectDiskUsage.usedBytes);

    return (
      <Box flexDirection="column">
        <SingleResult
          title={
            <Text>
              PROJECT FILESYSTEM USAGE: <Value>{project.description}</Value>
            </Text>
          }
          rows={{
            "Provisioned storage": formatMaybe(planLimit),
            "Hard limit": formatMaybe(total),
            Usage: (
              <Text>
                {formatMaybe(used)}
                <UsageRelative />
              </Text>
            ),
          }}
        />
        <Note marginY={1} raw={true}>
          <Text color={noteColor}>
            When inspecting the filesystem usage, please note the following:
          </Text>
          <Box marginTop={1} flexDirection="column">
            <ListItem>
              <Text color={noteColor}>
                The usage is not updated in real-time. It may take a up to an
                hour for the usage to be updated.
              </Text>
            </ListItem>
            <ListItem>
              <Text color={noteColor}>
                The "hard limit" is the size of the project's storage volume. It
                may be slightly lower than the provisioned storage due to
                filesystem overhead.
              </Text>
            </ListItem>
          </Box>
        </Note>
      </Box>
    );
  }

  private async loadProject(): Promise<ProjectProject> {
    const projectId = await this.withProjectId(Usage);
    const response = await this.apiClient.project.getProject({ projectId });
    assertStatus(response, 200);
    return response.data;
  }

  private async loadDiskUsage(
    project: ProjectProject,
  ): Promise<ProjectFilesystemUsagesDisk> {
    return getProjectDiskUsage(this.apiClient, project);
  }
}
