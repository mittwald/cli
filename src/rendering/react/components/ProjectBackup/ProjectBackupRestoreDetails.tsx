import React, { FC, ReactNode } from "react";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { Box, Text } from "ink";
import { SingleResultTable } from "../SingleResult.js";
import { Value } from "../Value.js";
import { BooleanValue } from "../BooleanValue.js";

type BackupProjectBackupRestore =
  MittwaldAPIV2.Components.Schemas.BackupProjectBackupRestore;

const ProjectBackupRestorePhase: FC<{
  phase: BackupProjectBackupRestore["phase"];
}> = ({ phase }) => {
  if (phase === "completed") {
    return <Text color="green">✅ completed</Text>;
  }

  return <Text color="yellow">{phase}</Text>;
};

export const ProjectBackupRestoreDetails: FC<{
  restore: BackupProjectBackupRestore;
}> = ({ restore }) => {
  const rows: Record<string, ReactNode> = {
    Phase: <ProjectBackupRestorePhase phase={restore.phase} />,
  };

  if (restore.pathRestore) {
    rows["Paths"] = (
      <Box flexDirection="column">
        {restore.pathRestore.sourcePaths.map((path) => (
          <Value key={path}>{path}</Value>
        ))}
      </Box>
    );
    rows["Target path"] = (
      <Value>{restore.pathRestore.determinedTargetPath}</Value>
    );
    rows["Clear target"] = (
      <BooleanValue value={restore.pathRestore.clearTargetPath} />
    );
  }

  if (restore.databaseRestores && restore.databaseRestores.length > 0) {
    rows["Databases"] = (
      <Box flexDirection="column">
        {restore.databaseRestores.map((r) => (
          <Text key={`${r.databaseBackupDump}=${r.targetDatabaseId}`}>
            <Value>{r.databaseBackupDump}</Value> into{" "}
            <Value>{r.targetDatabaseId}</Value>
          </Text>
        ))}
      </Box>
    );
  }

  return <SingleResultTable rows={rows} />;
};
