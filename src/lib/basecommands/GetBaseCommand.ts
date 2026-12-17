import { Command, Interfaces } from "@oclif/core";
import { BaseCommand } from "./BaseCommand.js";
import { assertStatus, Response } from "@mittwald/api-client-commons";
import { ExtendedBaseCommand } from "./ExtendedBaseCommand.js";
import { GetFormatter } from "../../rendering/formatter/GetFormatter.js";
import { SuccessfulResponse } from "../apiutil/SuccessfulResponse.js";
import type { HeadlessHints } from "../headless/hints.js";

export type Flags<T extends typeof Command> = Interfaces.InferredFlags<
  (typeof GetBaseCommand)["baseFlags"] & T["flags"]
>;
export type Args<T extends typeof Command> = Interfaces.InferredArgs<T["args"]>;

export abstract class GetBaseCommand<
  T extends typeof BaseCommand,
  TAPIResponse extends Response,
> extends ExtendedBaseCommand<T> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static baseFlags = {
    ...ExtendedBaseCommand.baseFlags,
    ...GetFormatter.flags,
  };

  protected formatter: GetFormatter = new GetFormatter();

  public async init(): Promise<void> {
    await super.init();

    const { args, flags } = await this.parse({
      flags: this.ctor.flags,
      baseFlags: (super.ctor as typeof GetBaseCommand).baseFlags,
      args: this.ctor.args,
      strict: this.ctor.strict,
    });
    this.args = args as Args<T>;
    this.flags = flags as Flags<T>;
  }

  public async exec(): Promise<SuccessfulResponse<TAPIResponse, 200>["data"]> {
    const response = await this.getData();

    assertStatus(response, 200);

    return response.data;
  }

  public async headlessResult(): Promise<unknown> {
    return this.exec();
  }

  public async run(): Promise<void> {
    const data = await this.exec();

    this.formatter.log(data, { outputFormat: this.flags.output });
  }

  protected abstract getData(): Promise<TAPIResponse>;
}
