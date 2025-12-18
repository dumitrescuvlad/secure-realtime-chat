import mongoose from "mongoose";
import Conversation from "../modals/Conversation";
import Message from "../modals/Message";

export type MessagesCursor = {
  beforeCreatedAt: string;
  beforeId: string;
};

export type GetMessagesPageArgs = {
  conversationId: string;
  userId: string;
  limit: number;
  cursor?: MessagesCursor | null;
};

const MAX_LIMIT = 100;

const clampLimit = (limit: number) => {
  if (!Number.isFinite(limit)) return 50;
  const n = Math.floor(limit);
  if (n <= 0) return 50;
  return Math.min(n, MAX_LIMIT);
};

const ensureObjectId = (value: string) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new Error("Invalid ObjectId");
  }
  return new mongoose.Types.ObjectId(value);
};

export const getMessagesPage = async (args: GetMessagesPageArgs) => {
  const conversationObjectId = ensureObjectId(args.conversationId);
  const userObjectId = ensureObjectId(args.userId);

  const limit = clampLimit(args.limit);

  const conversation = await Conversation.findById(conversationObjectId).select(
    "_id participants"
  );

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  const isParticipant = (conversation.participants || []).some(
    (p: any) => String(p) === String(userObjectId)
  );

  if (!isParticipant) {
    throw new Error("Unauthorized");
  }

  const baseQuery: any = {
    conversationId: conversationObjectId,
    // Respect "deleted for me" visibility
    deletedForUsers: { $ne: userObjectId },
  };

  if (args.cursor?.beforeCreatedAt && args.cursor?.beforeId) {
    const beforeCreatedAt = new Date(args.cursor.beforeCreatedAt);
    const beforeId = ensureObjectId(args.cursor.beforeId);

    baseQuery.$or = [
      { createdAt: { $lt: beforeCreatedAt } },
      { createdAt: beforeCreatedAt, _id: { $lt: beforeId } },
    ];
  }

  const messages = await Message.find(baseQuery)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  return messages;
};
