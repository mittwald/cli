import { SilentProcessRenderer } from "./process_quiet.js";

export class HeadlessInteractionError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "HeadlessInteractionError";
  }
}

export class HeadlessConfirmationDeclinedError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "HeadlessConfirmationDeclinedError";
  }
}

export type HeadlessInteractionOptions = {
  replacedBy?: string;
  mask?: boolean;
};

export interface HeadlessInteraction {
  confirm(question: string, opts: HeadlessInteractionOptions): Promise<boolean>;
  input(question: string, opts: HeadlessInteractionOptions): Promise<string>;
  select<T>(
    question: string,
    options: { value: T; label: string }[],
    opts: HeadlessInteractionOptions,
  ): Promise<T>;
}

export class HeadlessProcessRenderer extends SilentProcessRenderer {
  private readonly interaction: HeadlessInteraction | undefined;

  public constructor(interaction?: HeadlessInteraction) {
    super();
    this.interaction = interaction;
  }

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
    if (this.interaction === undefined) {
      throw new HeadlessInteractionError(
        `Command needs confirmation: "${question}"; ${this.hint(replacedBy)}`,
      );
    }

    const text = question ?? "";
    const confirmed = await this.interaction.confirm(
      text,
      this.options(replacedBy),
    );
    if (!confirmed) {
      throw new HeadlessConfirmationDeclinedError(
        `Confirmation declined: ${text}`,
      );
    }
    return true;
  }

  public override async addInput(
    question?: string,
    mask?: boolean,
    replacedBy?: string,
  ): Promise<string> {
    if (this.interaction === undefined) {
      throw new HeadlessInteractionError(
        `Command needs input: "${question}"; ${this.hint(replacedBy)}`,
      );
    }

    return this.interaction.input(
      question ?? "",
      this.options(replacedBy, mask),
    );
  }

  public override async addSelect<TVal>(
    question?: string,
    options?: { value: TVal; label: string }[],
    replacedBy?: string,
  ): Promise<TVal> {
    if (this.interaction === undefined) {
      throw new HeadlessInteractionError(
        `Command needs a selection: "${question}"; ${this.hint(replacedBy)}`,
      );
    }

    return this.interaction.select<TVal>(
      question ?? "",
      options ?? [],
      this.options(replacedBy),
    );
  }

  private options(
    replacedBy?: string,
    mask?: boolean,
  ): HeadlessInteractionOptions {
    const options: HeadlessInteractionOptions = {};
    if (replacedBy !== undefined) {
      options.replacedBy = replacedBy;
    }
    if (mask !== undefined) {
      options.mask = mask;
    }
    return options;
  }

  private hint(replacedBy?: string): string {
    return replacedBy !== undefined
      ? `pass ${replacedBy}`
      : "no flag replaces this prompt";
  }
}
