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

  public override async addConfirmation(
    question?: string,
    replacedBy?: string,
  ): Promise<boolean> {
    throw new HeadlessInteractionError(
      `Command needs confirmation: "${question}"; ${this.hint(replacedBy)}`,
    );
  }

  public override async addInput(
    question?: string,
    _mask?: boolean,
    replacedBy?: string,
  ): Promise<string> {
    throw new HeadlessInteractionError(
      `Command needs input: "${question}"; ${this.hint(replacedBy)}`,
    );
  }

  public override async addSelect<TVal>(
    question?: string,
    _options?: { value: TVal; label: string }[],
    replacedBy?: string,
  ): Promise<TVal> {
    throw new HeadlessInteractionError(
      `Command needs a selection: "${question}"; ${this.hint(replacedBy)}`,
    );
  }

  private hint(replacedBy?: string): string {
    return replacedBy !== undefined
      ? `pass ${replacedBy}`
      : "no flag replaces this prompt";
  }
}
