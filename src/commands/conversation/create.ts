import type { HeadlessHints } from "../../lib/headless/hints.js";
import { BaseCommand } from "../../lib/basecommands/BaseCommand.js";
import { Flags, ux } from "@oclif/core";
import { assertStatus } from "@mittwald/api-client-commons";
import {
  messageFlags,
  retrieveMessage,
} from "../../lib/resources/conversation/message_input.js";

export default class Create extends BaseCommand {
  static headlessHints: HeadlessHints = {
    readOnly: false,
    destructive: false,
    idempotent: false,
    openWorld: true,
  };
  static description = "Create a new conversation";

  static flags = {
    ...BaseCommand.baseFlags,
    ...messageFlags,
    title: Flags.string({
      description: "Title of the conversation",
      required: true,
    }),
    category: Flags.string({
      description:
        "Category of the conversation; use the 'conversation categories' command to list available categories",
      default: "general",
    }),
  };

  private async getCategoryId(name: string): Promise<string> {
    const categoryResponse = await this.apiClient.conversation.listCategories();
    assertStatus(categoryResponse, 200);

    const category = categoryResponse.data.find((c) => c.name === name);
    if (!category) {
      throw new Error(`category ${name} not found`);
    }

    return category.categoryId;
  }

  private async createConversation({
    title,
    categoryId,
  }: {
    title: string;
    categoryId: string;
  }): Promise<string> {
    const conversationResponse =
      await this.apiClient.conversation.createConversation({
        data: {
          title,
          categoryId,
        },
      });

    assertStatus(conversationResponse, 201);

    return conversationResponse.data.conversationId;
  }

  private async saveMessage(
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

  public async headlessResult(): Promise<unknown> {
    const { flags } = await this.parse(Create);

    const messageContent = await retrieveMessage(flags, this.host);
    const categoryId = await this.getCategoryId(flags.category);
    const conversationId = await this.createConversation({
      title: flags.title,
      categoryId,
    });

    return this.saveMessage(conversationId, messageContent);
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Create);

    const messageContent = await retrieveMessage(flags, this.host);
    const categoryId = await this.getCategoryId(flags.category);

    ux.action.start("creating conversation");

    const conversationId = await this.createConversation({
      title: flags.title,
      categoryId,
    });

    ux.action.stop();

    ux.action.start(`saving message for ${conversationId}`);

    await this.saveMessage(conversationId, messageContent);

    ux.action.stop();
  }
}
