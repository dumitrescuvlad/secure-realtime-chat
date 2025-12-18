import { Server, Socket } from "socket.io";
import mongoose from "mongoose";
import Conversation from "../modals/Conversation";
import Message from "../modals/Message";
import { getMessagesPage } from "../services/messagePagination.service";

interface NewConversationPayload {
  type: "direct" | "group";
  participants: string[];
  name?: string;
  avatar?: string | null;
}

interface NewMessageSender {
  id: string;
  name: string;
  avatar?: string | null;
}

interface NewMessagePayload {
  conversationId: string;
  sender: NewMessageSender;
  content?: string;
  attachment?: string | null;
  type?: "text" | "image" | "file" | "audio";
  audioUrl?: string | null;
  audioDuration?: number | null;
  clientMessageId?: string;
}

interface DeleteMessagePayload {
  messageId: string;
  conversationId: string;
  mode: "me" | "everyone";
}

interface EditMessagePayload {
  messageId: string;
  conversationId: string;
  content: string;
}

function isValidObjectId(value: string): boolean {
  return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

async function ensureConversationMember(
  conversationId: string,
  userId: string
): Promise<boolean> {
  if (!isValidObjectId(conversationId) || !isValidObjectId(userId))
    return false;

  const exists = await Conversation.exists({
    _id: conversationId,
    participants: userId,
  });

  return !!exists;
}

async function getConversationParticipantIds(
  conversationId: string
): Promise<string[]> {
  if (!isValidObjectId(conversationId)) return [];

  const conv = await Conversation.findById(conversationId)
    .select("participants")
    .lean();

  if (!conv || !Array.isArray((conv as any).participants)) return [];

  return (conv as any).participants.map((p: any) => p.toString());
}

async function emitToConversationParticipants(
  io: Server,
  conversationId: string,
  eventName: string,
  payload: any
) {
  const participantIds = await getConversationParticipantIds(conversationId);
  if (participantIds.length === 0) return;

  participantIds.forEach((uid) => {
    io.to(uid).emit(eventName, payload);
  });
}

function mapConversation(conv: any) {
  let lastMessage = conv.lastMessage;

  if (lastMessage) {
    const isDeletedForEveryone = !!lastMessage.isDeletedForEveryone;

    lastMessage = {
      _id: lastMessage._id.toString(),
      content: isDeletedForEveryone
        ? "This message was deleted"
        : lastMessage.content || "",
      senderId: lastMessage.senderId?.toString(),
      type: lastMessage.type || "text",
      attachment: isDeletedForEveryone ? null : lastMessage.attachment || null,
      audioUrl: isDeletedForEveryone ? null : lastMessage.audioUrl || null,
      audioDuration: isDeletedForEveryone
        ? null
        : lastMessage.audioDuration || null,
      createdAt: lastMessage.createdAt,
      isEdited: !!lastMessage.isEdited,
      isDeletedForEveryone,
    };
  }

  return {
    _id: conv._id.toString(),
    type: conv.type,
    name: conv.name,
    avatar: conv.avatar,
    participants: conv.participants.map((p: any) => ({
      _id: p._id.toString(),
      name: p.name,
      avatar: p.avatar,
      email: p.email,
    })),
    lastMessage,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
  };
}

export function registerChatEvents(io: Server, socket: Socket) {
  /////// NEW CONVERSATION

  socket.on("newConversations", async (data: NewConversationPayload) => {
    const userId = socket.data.userId as string | undefined;
    if (!userId) {
      socket.emit("newConversations", { success: false, msg: "Unauthorized" });
      return;
    }

    try {
      const participants = Array.isArray(data?.participants)
        ? data.participants
        : [];

      // Enforce that the creator is included
      if (!participants.includes(userId)) {
        socket.emit("newConversations", {
          success: false,
          msg: "Invalid participants",
        });
        return;
      }

      // Validate participant ids (unique + valid ObjectId)
      const uniqueParticipants = Array.from(new Set(participants)).filter(
        isValidObjectId
      );

      if (uniqueParticipants.length < 2) {
        socket.emit("newConversations", {
          success: false,
          msg: "Invalid participants",
        });
        return;
      }

      if (data.type === "direct") {
        if (uniqueParticipants.length !== 2) {
          socket.emit("newConversations", {
            success: false,
            msg: "Invalid participants",
          });
          return;
        }

        const existingConversation = await Conversation.findOne({
          type: "direct",
          participants: { $all: uniqueParticipants, $size: 2 },
        })
          .populate({ path: "participants", select: "name avatar email" })
          .populate({ path: "lastMessage" })
          .lean();

        if (existingConversation) {
          socket.emit("newConversations", {
            success: true,
            data: { ...mapConversation(existingConversation), isNew: false },
          });
          return;
        }
      }

      const safeName = typeof data.name === "string" ? data.name.trim() : "";
      const safeAvatar =
        typeof data.avatar === "string" ? data.avatar.trim() : "";

      const newConversation = new Conversation({
        type: data.type,
        participants: uniqueParticipants,
        name: safeName,
        avatar: safeAvatar,
        createdBy: userId,
      });

      await newConversation.save();

      const populatedConversation = await Conversation.findById(
        newConversation._id
      )
        .populate({ path: "participants", select: "name avatar email" })
        .populate({ path: "lastMessage" })
        .lean();

      if (!populatedConversation) {
        socket.emit("newConversations", {
          success: false,
          msg: "Could not create conversation",
        });
        return;
      }

      const mapped = mapConversation(populatedConversation);

      socket.emit("newConversations", {
        success: true,
        data: { ...mapped, isNew: true },
      });

      // Notify all participants (by userId room)
      mapped.participants.forEach((participant: any) => {
        const participantId = participant._id.toString();
        io.to(participantId).emit("newConversations", {
          success: true,
          data: { ...mapped, isNew: true },
        });
      });
    } catch (_error) {
      console.error("newConversations failed");
      socket.emit("newConversations", {
        success: false,
        msg: "Error creating conversation",
      });
    }
  });

  /////// GET CONVERSATIONS

  socket.on("getConversations", async () => {
    try {
      const userId = socket.data.userId as string | undefined;
      if (!userId) {
        socket.emit("getConversations", {
          success: false,
          msg: "Unauthorized",
        });
        return;
      }

      const conversations = await Conversation.find({ participants: userId })
        .populate({ path: "participants", select: "name avatar email" })
        .populate({ path: "lastMessage" })
        .sort({ updatedAt: -1 })
        .lean();

      const mapped = conversations.map(mapConversation);

      socket.emit("getConversations", { success: true, data: mapped });
    } catch (_error) {
      console.error("getConversations failed");
      socket.emit("getConversations", {
        success: false,
        msg: "Error getting conversations",
      });
    }
  });

  /////// NEW MESSAGE

  socket.on("newMessage", async (data: NewMessagePayload) => {
    try {
      const userId = socket.data.userId as string | undefined;
      if (!userId) {
        socket.emit("newMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      if (!data?.conversationId || !isValidObjectId(data.conversationId)) {
        socket.emit("newMessage", {
          success: false,
          msg: "Invalid conversationId",
        });
        return;
      }

      const isMember = await ensureConversationMember(
        data.conversationId,
        userId
      );
      if (!isMember) {
        socket.emit("newMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      const messageType: "text" | "image" | "file" | "audio" =
        data.type || (data.attachment ? "image" : "text");

      const content = typeof data.content === "string" ? data.content : "";
      const attachment =
        typeof data.attachment === "string" ? data.attachment : null;

      const audioUrl = typeof data.audioUrl === "string" ? data.audioUrl : null;
      const audioDuration =
        typeof data.audioDuration === "number" &&
        Number.isFinite(data.audioDuration)
          ? data.audioDuration
          : null;

      const messageDoc = new Message({
        conversationId: data.conversationId,
        senderId: userId,
        content,
        attachment,
        type: messageType,
        audioUrl: messageType === "audio" ? audioUrl : null,
        audioDuration: messageType === "audio" ? audioDuration : null,
      });

      await messageDoc.save();

      await Conversation.findByIdAndUpdate(data.conversationId, {
        lastMessage: messageDoc._id,
        updatedAt: new Date(),
      });

      const message = await Message.findById(messageDoc._id).lean();
      if (!message) {
        socket.emit("newMessage", {
          success: false,
          msg: "Error retrieving saved message",
        });
        return;
      }

      const responseData = {
        id: (message as any)._id.toString(),
        conversationId: (message as any).conversationId.toString(),
        sender: {
          id: userId,
          name: socket.data.name || "",
          avatar: socket.data.avatar || null,
        },
        content: (message as any).content || "",
        attachment: (message as any).attachment || null,
        type: (message as any).type || "text",
        audioUrl: (message as any).audioUrl || null,
        audioDuration: (message as any).audioDuration || null,
        isEdited: !!(message as any).isEdited,
        isDeletedForEveryone: !!(message as any).isDeletedForEveryone,
        createdAt: (message as any).createdAt,
        clientMessageId:
          typeof data.clientMessageId === "string"
            ? data.clientMessageId
            : null,
      };

      // Fan-out to each participant user room (scalable: no mass join on connect)
      await emitToConversationParticipants(
        io,
        data.conversationId,
        "newMessage",
        {
          success: true,
          data: responseData,
        }
      );
    } catch (_error) {
      console.error("newMessage failed");
      socket.emit("newMessage", {
        success: false,
        msg: "Error sending message",
      });
    }
  });

  /////// GET MESSAGES (PAGINATED)

  socket.on(
    "getMessages",
    async (payload: {
      conversationId: string;
      limit?: number;
      before?: string;
      cursor?: { beforeCreatedAt: string; beforeId: string };
    }) => {
      try {
        const userId = socket.data.userId as string | undefined;
        if (!userId) {
          socket.emit("getMessages", { success: false, msg: "Unauthorized" });
          return;
        }

        const conversationId = payload?.conversationId;
        if (!conversationId || !isValidObjectId(conversationId)) {
          socket.emit("getMessages", {
            success: false,
            msg: "Invalid conversationId",
          });
          return;
        }

        const isMember = await ensureConversationMember(conversationId, userId);
        if (!isMember) {
          socket.emit("getMessages", { success: false, msg: "Unauthorized" });
          return;
        }

        const limitRaw = payload?.limit;
        const limit =
          typeof limitRaw === "number" && Number.isFinite(limitRaw)
            ? Math.max(1, Math.min(100, limitRaw))
            : 50;

        let resolvedCursor: {
          beforeCreatedAt: string;
          beforeId: string;
        } | null = null;

        if (payload?.cursor?.beforeCreatedAt && payload?.cursor?.beforeId) {
          resolvedCursor = payload.cursor;
        } else if (payload?.before) {
          const beforeCreatedAt = new Date(payload.before);
          if (!Number.isNaN(beforeCreatedAt.getTime())) {
            resolvedCursor = {
              beforeCreatedAt: beforeCreatedAt.toISOString(),
              beforeId: new mongoose.Types.ObjectId(
                "ffffffffffffffffffffffff"
              ).toString(),
            };
          }
        }

        const msgs = await getMessagesPage({
          conversationId,
          userId,
          limit,
          cursor: resolvedCursor,
        });

        const mapped = (msgs || []).map((m: any) => {
          const isDeletedForEveryone = !!m.isDeletedForEveryone;

          return {
            id: m._id.toString(),
            conversationId: m.conversationId.toString(),
            sender: {
              id: m.senderId.toString(),
              name: "",
              avatar: null,
            },
            content: isDeletedForEveryone
              ? "This message was deleted"
              : m.content || "",
            attachment: isDeletedForEveryone ? null : m.attachment || null,
            type: m.type || "text",
            audioUrl: isDeletedForEveryone ? null : m.audioUrl || null,
            audioDuration: isDeletedForEveryone
              ? null
              : m.audioDuration || null,
            isEdited: !!m.isEdited,
            isDeletedForEveryone,
            createdAt: m.createdAt,
          };
        });

        socket.emit("getMessages", { success: true, data: mapped });
      } catch (_error) {
        console.error("getMessages failed");
        socket.emit("getMessages", {
          success: false,
          msg: "Error getting messages",
        });
      }
    }
  );

  /////// DELETE MESSAGE

  socket.on("deleteMessage", async (payload: DeleteMessagePayload) => {
    try {
      const userId = socket.data.userId as string | undefined;
      if (!userId) {
        socket.emit("deleteMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      const { messageId, conversationId, mode } = payload || ({} as any);

      if (!isValidObjectId(conversationId) || !isValidObjectId(messageId)) {
        socket.emit("deleteMessage", {
          success: false,
          msg: "Invalid request",
        });
        return;
      }

      const isMember = await ensureConversationMember(conversationId, userId);
      if (!isMember) {
        socket.emit("deleteMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      const message = await Message.findById(messageId);
      if (!message) {
        socket.emit("deleteMessage", {
          success: false,
          msg: "Message not found",
        });
        return;
      }

      if (message.conversationId.toString() !== conversationId) {
        socket.emit("deleteMessage", {
          success: false,
          msg: "Conversation mismatch",
        });
        return;
      }

      if (mode === "me") {
        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { deletedForUsers: userId },
        });

        socket.emit("deleteMessage", {
          success: true,
          data: { id: messageId, conversationId, mode },
        });
        return;
      }

      if (mode !== "everyone") {
        socket.emit("deleteMessage", {
          success: false,
          msg: "Invalid request",
        });
        return;
      }

      if (message.senderId.toString() !== userId) {
        socket.emit("deleteMessage", {
          success: false,
          msg: "You can delete for everyone only your own messages",
        });
        return;
      }

      const createdAt = message.createdAt
        ? new Date(message.createdAt).getTime()
        : 0;
      const diffMinutes = (Date.now() - createdAt) / (1000 * 60);

      if (diffMinutes > 60) {
        socket.emit("deleteMessage", {
          success: false,
          msg: "Delete for everyone is no longer available for this message",
        });
        return;
      }

      message.isDeletedForEveryone = true;
      message.content = "";
      message.attachment = null;
      message.audioUrl = null;
      message.audioDuration = null;
      await message.save();

      await emitToConversationParticipants(
        io,
        conversationId,
        "deleteMessage",
        {
          success: true,
          data: {
            id: messageId,
            conversationId,
            mode: "everyone",
            isDeletedForEveryone: true,
          },
        }
      );
    } catch (_error) {
      console.error("deleteMessage failed");
      socket.emit("deleteMessage", {
        success: false,
        msg: "Error deleting message",
      });
    }
  });

  /////// EDIT MESSAGE

  socket.on("editMessage", async (payload: EditMessagePayload) => {
    try {
      const userId = socket.data.userId as string | undefined;
      if (!userId) {
        socket.emit("editMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      const { messageId, conversationId, content } = payload || ({} as any);

      if (!isValidObjectId(conversationId) || !isValidObjectId(messageId)) {
        socket.emit("editMessage", { success: false, msg: "Invalid request" });
        return;
      }

      const isMember = await ensureConversationMember(conversationId, userId);
      if (!isMember) {
        socket.emit("editMessage", { success: false, msg: "Unauthorized" });
        return;
      }

      const trimmed = typeof content === "string" ? content.trim() : "";
      if (!trimmed) {
        socket.emit("editMessage", {
          success: false,
          msg: "Content cannot be empty",
        });
        return;
      }

      const message = await Message.findById(messageId);
      if (!message) {
        socket.emit("editMessage", {
          success: false,
          msg: "Message not found",
        });
        return;
      }

      if (message.conversationId.toString() !== conversationId) {
        socket.emit("editMessage", {
          success: false,
          msg: "Conversation mismatch",
        });
        return;
      }

      if (message.senderId.toString() !== userId) {
        socket.emit("editMessage", {
          success: false,
          msg: "You can edit only your own messages",
        });
        return;
      }

      if (message.isDeletedForEveryone) {
        socket.emit("editMessage", {
          success: false,
          msg: "Cannot edit a deleted message",
        });
        return;
      }

      const createdAt = message.createdAt
        ? new Date(message.createdAt).getTime()
        : 0;
      const diffMinutes = (Date.now() - createdAt) / (1000 * 60);

      if (diffMinutes > 15) {
        socket.emit("editMessage", {
          success: false,
          msg: "Edit window expired for this message",
        });
        return;
      }

      message.content = trimmed;
      message.isEdited = true;
      await message.save();

      await emitToConversationParticipants(io, conversationId, "editMessage", {
        success: true,
        data: {
          id: messageId,
          conversationId,
          content: trimmed,
          isEdited: true,
        },
      });
    } catch (_error) {
      console.error("editMessage failed");
      socket.emit("editMessage", {
        success: false,
        msg: "Error editing message",
      });
    }
  });
}
