import { SilentProcessRenderer } from "./process_quiet.js";

export class HeadlessInteractionError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "HeadlessInteractionError";
  }
}

export class HeadlessProcessRenderer extends SilentProcessRenderer {
  public override error(err: unknown): Promise<void> {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error(String(err));
  }

  public override async addConfirmation(question?: string): Promise<boolean> {
    throw new HeadlessInteractionError(
      `Command needs confirmation: "${question}"; pass the matching flag (e.g. --force)`,
    );
  }

  public override async addInput(question?: string): Promise<string> {
    throw new HeadlessInteractionError(
      `Command needs input: "${question}"; pass the matching flag`,
    );
  }

  public override async addSelect<TVal>(question?: string): Promise<TVal> {
    throw new HeadlessInteractionError(
      `Command needs a selection: "${question}"; pass the matching flag`,
    );
  }
}
