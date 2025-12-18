import { useEffect } from "react";
import { InfiniteData, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/authContext";
import {
  deleteMessage,
  editMessage,
  newConversation,
  newMessage,
} from "@/sockets/socketEvents";
import { ConversationProps, MessageProps, ResponseProps } from "@/types";
import { queryKeys } from "@/lib/reactQuery/queryKeys";

const isInfiniteMessages = (
  data: unknown
): data is InfiniteData<MessageProps[]> => {
  return (
    typeof data === "object" &&
    data !== null &&
    "pages" in data &&
    Array.isArray(data.pages)
  );
};

const getMessageId = (m: any): string | undefined => {
  if (!m) return undefined;
  return (
    (typeof m.id === "string" && m.id) ||
    (typeof m._id === "string" && m._id) ||
    undefined
  );
};

const hasMessageIdInInfinite = (
  oldData: InfiniteData<MessageProps[]>,
  messageId: string
): boolean => {
  const pages = oldData.pages ?? [];
  for (const page of pages) {
    if (!Array.isArray(page)) continue;
    if (page.some((m) => getMessageId(m) === messageId)) return true;
  }
  return false;
};

const prependMessageToMessagesCache = (
  oldData: MessageProps[] | InfiniteData<MessageProps[]> | undefined,
  incomingRaw: MessageProps
) => {
  const incomingId = getMessageId(incomingRaw);
  const incoming: MessageProps =
    incomingId && incomingRaw.id !== incomingId
      ? ({ ...incomingRaw, id: incomingId } as MessageProps)
      : incomingRaw;

  if (!oldData) {
    // When there is no cache yet, start the list with the incoming message.
    return [incoming];
  }

  if (isInfiniteMessages(oldData)) {
    // For infinite queries, de-dupe across all pages to avoid duplicate keys.
    if (incomingId && hasMessageIdInInfinite(oldData, incomingId)) {
      return oldData;
    }

    const pages = oldData.pages ?? [];
    const firstPage = Array.isArray(pages[0]) ? pages[0] : [];
    const nextFirstPage = [incoming, ...firstPage];

    return {
      ...oldData,
      pages: [nextFirstPage, ...pages.slice(1)],
    };
  }

  const prev = Array.isArray(oldData) ? oldData : [];
  if (incomingId && prev.some((m) => getMessageId(m) === incomingId))
    return prev;

  return [incoming, ...prev];
};

const patchMessageInMessagesCache = (
  oldData: MessageProps[] | InfiniteData<MessageProps[]> | undefined,
  messageId: string,
  patch: Partial<MessageProps>
) => {
  if (!oldData) return oldData;

  if (isInfiniteMessages(oldData)) {
    return {
      ...oldData,
      pages: oldData.pages.map((page) =>
        page.map((m) =>
          getMessageId(m) === messageId ? { ...m, ...patch } : m
        )
      ),
    };
  }

  return oldData.map((m) =>
    getMessageId(m) === messageId ? { ...m, ...patch } : m
  );
};

const getClientMessageId = (m: any): string => {
  return typeof m?.clientMessageId === "string" ? m.clientMessageId : "";
};

const replacePendingByClientMessageId = (
  oldData: MessageProps[] | InfiniteData<MessageProps[]> | undefined,
  clientMessageId: string,
  incoming: MessageProps
) => {
  if (!oldData || !clientMessageId) return oldData;

  const shouldReplace = (m: any) =>
    getClientMessageId(m) === clientMessageId ||
    (typeof m?.id === "string" && m.id === `temp-${clientMessageId}`);

  if (isInfiniteMessages(oldData)) {
    let replaced = false;

    const nextPages = oldData.pages.map((page) =>
      page.map((m) => {
        if (shouldReplace(m)) {
          replaced = true;
          return incoming;
        }
        return m;
      })
    );

    return replaced ? { ...oldData, pages: nextPages } : oldData;
  }

  let replaced = false;
  const next = oldData.map((m) => {
    if (shouldReplace(m)) {
      replaced = true;
      return incoming;
    }
    return m;
  });

  return replaced ? next : oldData;
};

const removeMessageFromMessagesCache = (
  oldData: MessageProps[] | InfiniteData<MessageProps[]> | undefined,
  messageId: string
) => {
  if (!oldData) return oldData;

  if (isInfiniteMessages(oldData)) {
    return {
      ...oldData,
      pages: oldData.pages.map((page) =>
        page.filter((m) => getMessageId(m) !== messageId)
      ),
    };
  }

  return oldData.filter((m) => getMessageId(m) !== messageId);
};

const upsertConversationPreview = (
  list: ConversationProps[],
  conversationId: string,
  lastMessage: any
) => {
  const idx = list.findIndex((c) => c._id === conversationId);
  if (idx === -1) return list;

  const updated = {
    ...list[idx],
    lastMessage,
    updatedAt: lastMessage?.createdAt ?? list[idx].updatedAt,
  };
  return [updated, ...list.slice(0, idx), ...list.slice(idx + 1)];
};

const SocketQuerySync = () => {
  const queryClient = useQueryClient();
  const { user, token } = useAuth();

  useEffect(() => {
    // Only sync when authenticated to avoid listeners running on auth screens.
    if (!user || !token) return;

    const userId = user.id as string;

    const onNewMessage = (res: ResponseProps) => {
      if (!res?.success || !res?.data) return;

      const msg = res.data;
      const conversationId = msg?.conversationId as string | undefined;
      if (!conversationId) return;

      const incoming = msg as MessageProps;
      const clientMessageId =
        typeof msg?.clientMessageId === "string" ? msg.clientMessageId : "";

      queryClient.setQueryData(
        queryKeys.messages(conversationId),
        (old: MessageProps[] | InfiniteData<MessageProps[]> | undefined) => {
          // try to replace pending message by clientMessageId
          const replaced = replacePendingByClientMessageId(
            old,
            clientMessageId,
            incoming
          );
          if (replaced !== old) return replaced;

          //  If there was no pending message, fallback: prepend + dedupe by id
          return prependMessageToMessagesCache(old, incoming);
        }
      );

      // Conversations preview update
      queryClient.setQueryData(
        queryKeys.conversations(userId),
        (old: ConversationProps[] | undefined) => {
          const prev = Array.isArray(old) ? old : [];
          return upsertConversationPreview(prev, conversationId, incoming);
        }
      );
    };

    const onEditMessage = (res: ResponseProps) => {
      if (!res?.success || !res?.data) return;

      const { id, conversationId, content, isEdited } = res.data;
      if (!id || !conversationId) return;

      queryClient.setQueryData(
        queryKeys.messages(conversationId),
        (old: MessageProps[] | InfiniteData<MessageProps[]> | undefined) =>
          patchMessageInMessagesCache(old, id, {
            content,
            isEdited: !!isEdited,
          })
      );

      queryClient.setQueryData(
        queryKeys.conversations(userId),
        (old: ConversationProps[] | undefined) => {
          const prev = Array.isArray(old) ? old : [];
          const idx = prev.findIndex((c) => c._id === conversationId);
          if (idx === -1) return prev;

          const current = prev[idx];
          const last = current.lastMessage as any;
          if (!last) return prev;

          const lastId =
            (typeof last._id === "string" && last._id) ||
            (typeof last.id === "string" && last.id) ||
            "";
          if (lastId !== id) return prev;

          const patchedLast = { ...last, content, isEdited: !!isEdited };
          const updated = { ...current, lastMessage: patchedLast };
          return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
        }
      );
    };

    const onDeleteMessage = (res: ResponseProps) => {
      if (!res?.success || !res?.data) return;

      const { id, conversationId, mode, isDeletedForEveryone } = res.data;
      if (!id || !conversationId) return;

      if (mode === "me") {
        queryClient.setQueryData(
          queryKeys.messages(conversationId),
          (old: MessageProps[] | InfiniteData<MessageProps[]> | undefined) =>
            removeMessageFromMessagesCache(old, id)
        );
      } else if (isDeletedForEveryone) {
        queryClient.setQueryData(
          queryKeys.messages(conversationId),
          (old: MessageProps[] | InfiniteData<MessageProps[]> | undefined) =>
            patchMessageInMessagesCache(old, id, {
              content: "This message was deleted",
              attachment: null,
              audioUrl: null,
              audioDuration: null,
              isDeletedForEveryone: true,
            })
        );
      }

      // Conversations preview might need refresh if lastMessage was deleted.
      queryClient.invalidateQueries({
        queryKey: queryKeys.conversations(userId),
      });
    };

    newMessage(onNewMessage);
    newConversation(newConversation);
    editMessage(onEditMessage);
    deleteMessage(onDeleteMessage);

    return () => {
      newMessage(onNewMessage, true);
      newConversation(newConversation, true);
      editMessage(onEditMessage, true);
      deleteMessage(onDeleteMessage, true);
    };
  }, [queryClient, user, token]);

  return null;
};

export default SocketQuerySync;
