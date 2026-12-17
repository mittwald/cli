import type { HeadlessHints } from "../../lib/headless/hints.js";
import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { assertStatus } from "@mittwald/api-client-commons";
import {
  messageFlags,
  retrieveMessage,
} from "../../lib/resources/conversation/message_input.js";
import {
  conversationArgs,
  withConversationId,
} from "../../lib/resources/conversation/flags.js";
import { ExtendedBaseCommand } from "../../lib/basecommands/ExtendedBaseCommand.js";
import { ux } from "@oclif/core";

export default class Reply extends ExtendedBaseCommand<typeof Reply> {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: true,
  };
  static description = "Reply to a conversation";
  static args = { ...conversationArgs };

  static flags = {
    ...BaseCommand.baseFlags,
    ...messageFlags,
  };

  public async headlessResult(): Promise<unknown> {
    const conversationId = await this.resolveConversationId();
    const messageContent = await retrieveMessage(this.flags, this.host);

    return this.sendMessage(conversationId, messageContent);
  }

  public async run(): Promise<void> {
    const conversationId = await this.resolveConversationId();

    const messageContent = await retrieveMessage(this.flags, this.host);

    ux.action.start(`replying to ${conversationId}`);

    await this.sendMessage(conversationId, messageContent);

    ux.action.stop();
  }

  private async resolveConversationId(): Promise<string> {
    return withConversationId(
      this.apiClient,
      Reply,
      this.flags,
      this.args,
      this.config,
    );
  }

  private async sendMessage(
    conversationId: string,
    messageContent: string | undefined,
  ): Promise<{ conversationId: string; messageId: string }> {
    const response = await this.apiClient.conversation.createMessage({
      conversationId,
      data: { messageContent },
    });

    assertStatus(response, 201);

    return response.data;
  }
}
