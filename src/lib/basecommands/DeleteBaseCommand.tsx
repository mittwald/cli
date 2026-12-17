import { Flags, ux } from "@oclif/core";
import { BaseCommand } from "./BaseCommand.js";
import { ExecRenderBaseCommand } from "./ExecRenderBaseCommand.js";
import { processFlags } from "../../rendering/process/process_flags.js";
import { Success } from "../../rendering/react/components/Success.js";
import type { HeadlessHints } from "../headless/hints.js";
import React from "react";

export abstract class DeleteBaseCommand<
  T extends typeof BaseCommand,
> extends ExecRenderBaseCommand<T, void> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: true,
    idempotent: true,
    openWorld: false,
  };
  static resourceName = "object";
  static baseFlags = {
    ...ExecRenderBaseCommand.baseFlags,
    ...processFlags,
    force: Flags.boolean({
      char: "f",
      description: "do not ask for confirmation",
    }),
  };

  protected async exec(): Promise<void> {
    const resourceName = (this.ctor as typeof DeleteBaseCommand).resourceName;
    const process = this.makeProcessRenderer(`Deleting ${resourceName}`);

    if (!this.flags.force) {
      const confirmed = await process.addConfirmation(
        `confirm deletion of ${resourceName}`,
        "--force",
      );
      if (!confirmed) {
        process.addInfo(`deletion of ${resourceName} was cancelled`);
        process.complete(<></>);

        ux.exit(1);
        return;
      }
    }

    const deletingStep = process.addStep(`deleting ${resourceName}`);

    try {
      await this.deleteResource();

      deletingStep.complete();
      process.complete(
        <Success>
          The {resourceName} was successfully deleted. How sad. 🥺
        </Success>,
      );
    } catch (err) {
      deletingStep.error(err);
      await process.error(err);
      ux.exit(1);
    }
  }

  protected render() {
    return null;
  }

  protected abstract deleteResource(): Promise<void>;
}
