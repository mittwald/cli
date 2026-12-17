import type { HeadlessHints } from "../../lib/headless/hints.js";
import { ux } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import {
  conversationArgs,
  withConversationId,
} from "../../lib/resources/conversation/flags.js";
import { ExtendedBaseCommand } from "../../lib/basecommands/ExtendedBaseCommand.js";

export default class Close extends ExtendedBaseCommand<typeof Close> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: true,
    idempotent: true,
    openWorld: false,
  };
  static description = "Close a conversation";
  static args = {
    ...conversationArgs,
  };

  public async headlessResult(): Promise<unknown> {
    return this.closeConversation(await this.resolveConversationId());
  }

  public async run(): Promise<void> {
    const conversationId = await this.resolveConversationId();

    ux.action.start(`closing conversation ${conversationId}`);

    await this.closeConversation(conversationId);

    ux.action.stop();
  }

  private async resolveConversationId(): Promise<string> {
    return withConversationId(
      this.apiClient,
      Close,
      this.flags,
      this.args,
      this.config,
    );
  }

  private async closeConversation(
    conversationId: string,
  ): Promise<{ conversationId: string }> {
    const response = await this.apiClient.conversation.setConversationStatus({
      conversationId,
      data: { status: "closed" },
    });

    assertStatus(response, 200);

    return response.data;
  }
}
