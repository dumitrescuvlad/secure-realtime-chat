export const queryKeys = {
  conversations: (userId: string) => ["conversations", userId] as const,

  messages: (conversationId: string) => ["messages", conversationId] as const,
};
