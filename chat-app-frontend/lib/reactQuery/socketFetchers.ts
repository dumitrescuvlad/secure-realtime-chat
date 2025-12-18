import { getConversations, getMessages } from "@/sockets/socketEvents";
import { ConversationProps, MessageProps, ResponseProps } from "@/types";

const DEFAULT_TIMEOUT_MS = 12000;

type FetchMessagesPageArgs = {
  conversationId: string;
  limit: number;
  before?: string | null;
};

// This fetcher converts the socket event-based API to a Promise-based API,which is required by TanStack Query's queryFn

export const fetchConversations = async (): Promise<ConversationProps[]> => {
  return new Promise((resolve, reject) => {
    let finished = false;

    const handler = (res: ResponseProps) => {
      if (finished) return;
      finished = true;
      cleanup();

      if (!res?.success) {
        reject(new Error(res?.msg || "Failed to fetch conversations"));
        return;
      }

      resolve((res.data || []) as ConversationProps[]);
    };

    const cleanup = () => {
      clearTimeout(timeout);
      getConversations(handler, true);
    };

    const timeout = setTimeout(() => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error("Conversations request timed out"));
    }, DEFAULT_TIMEOUT_MS);

    // Register first to avoid missing fast responses
    getConversations(handler);
    // Trigger request
    getConversations(null);
  });
};

// This fetcher returns one "page" of messages
// The "before" cursor enables cursor-based pagination without backend changes
export const fetchMessagesPage = async (
  args: FetchMessagesPageArgs
): Promise<MessageProps[]> => {
  return new Promise((resolve, reject) => {
    let finished = false;

    const handler = (res: ResponseProps) => {
      if (finished) return;
      finished = true;
      cleanup();

      if (!res?.success) {
        reject(new Error(res?.msg || "Failed to fetch messages"));
        return;
      }

      resolve((res.data || []) as MessageProps[]);
    };

    const cleanup = () => {
      clearTimeout(timeout);
      getMessages(handler, true);
    };

    const timeout = setTimeout(() => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error("Messages request timed out"));
    }, DEFAULT_TIMEOUT_MS);

    // Register first to avoid missing fast responses
    getMessages(handler);

    // Trigger request
    getMessages({
      conversationId: args.conversationId,
      limit: args.limit,
      before: args.before || undefined,
    });
  });
};
