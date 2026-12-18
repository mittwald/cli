import { FC, ReactNode } from "react";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { Text } from "ink";
import { usePendingAutoUpdate } from "../../../../lib/resources/app/hooks.js";
import { SingleResult } from "../SingleResult.js";
import { Value } from "../Value.js";
import { BooleanValue } from "../BooleanValue.js";
import { FormattedDate } from "../FormattedDate.js";

type AppAppInstallation = MittwaldAPIV2.Components.Schemas.AppAppInstallation;

const title = "Automatic updates";

export const AppAutoUpdateDetails: FC<{
  appInstallation: AppAppInstallation;
}> = ({ appInstallation }) => {
  const { updateConstraint, target } = usePendingAutoUpdate(appInstallation);

  if (updateConstraint === undefined) {
    return (
      <SingleResult
        title={title}
        rows={{
          Supported: (
            <Text color="gray">not supported by the installed app version</Text>
          ),
        }}
      />
    );
  }

  const rows: Record<string, ReactNode> = {
    Activated: <BooleanValue value={!!appInstallation.autoUpdatesActivated} />,
    "Update range": <Value>{updateConstraint}</Value>,
    "Pending update": target ? (
      <Text>
        <Value>{target.externalVersion}</Value>
        {appInstallation.autoUpdatesActivated ? null : (
          <Text color="gray">
            {" "}
            (installed right away when automatic updates are activated)
          </Text>
        )}
      </Text>
    ) : (
      <Text color="gray">none</Text>
    ),
  };

  if (appInstallation.autoUpdatesStoppedAfterFailure) {
    rows["Stopped after failure"] = (
      <Text>
        {appInstallation.lastAutoUpdateFailedAt ? (
          <FormattedDate
            date={appInstallation.lastAutoUpdateFailedAt}
            absolute
            relative
          />
        ) : (
          <Text>yes</Text>
        )}
      </Text>
    );
    rows["Last error"] = <Value>{appInstallation.lastError}</Value>;
    rows["Hint"] = (
      <Text color="gray">
        check the app installation, then run "mw app auto-update enable" to
        activate automatic updates again
      </Text>
    );
  }

  return <SingleResult title={title} rows={rows} />;
};
