import { Schema, model } from "mongoose";
import { ConversationProps } from "../types";

const ConversationSchema = new Schema<ConversationProps>({
  type: {
    type: String,
    enum: ["direct", "group"],
    required: true,
  },
  name: {
    type: String,
    maxlength: 100,
    trim: true,
  },
  participants: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  ],
  lastMessage: {
    type: Schema.Types.ObjectId,
    ref: "Message",
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  avatar: { type: String, default: "", maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ConversationSchema.pre("save", function () {
  this.updatedAt = new Date();
});

export default model<ConversationProps>("Conversation", ConversationSchema);
