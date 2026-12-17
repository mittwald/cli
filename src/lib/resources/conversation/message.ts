import { assertStatus, MittwaldAPIV2Client } from "@mittwald/api-client";

export async function createConversationMessage(
  apiClient: MittwaldAPIV2Client,
  conversationId: string,
  messageContent: string | undefined,
): Promise<{ conversationId: string; messageId: string }> {
  const response = await apiClient.conversation.createMessage({
    conversationId,
    data: { messageContent },
  });

  assertStatus(response, 201);

  return response.data;
}
