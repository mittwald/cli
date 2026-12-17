import { RenderBaseCommand } from "../../lib/basecommands/RenderBaseCommand.js";
import { ReactNode } from "react";
import { contextDescription } from "../../lib/context/description.js";
import Context from "../../lib/context/Context.js";
import { ContextOverview } from "../../rendering/react/components/Context/ContextOverview.js";

export class Get extends RenderBaseCommand<typeof Get> {
  static headless = false;
  static summary = "Print an overview of currently set context parameters";
  static description = contextDescription;
  static flags = { ...RenderBaseCommand.buildFlags() };

  protected render(): ReactNode {
    const ctx = new Context(this.apiClient, this.config);
    return <ContextOverview ctx={ctx} />;
  }
}
