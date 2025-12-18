import { Document, Types } from "mongoose";

export interface UserProps {
  _id?: any;
  email: string;
  password: string;
  name: string;
  avatar?: string;
  created?: Date;

  // Refresh token support
  refreshTokenHash: string | null;
  refreshTokenExpiresAt: Date | null;
}

export interface ConversationProps extends Document {
  _id: Types.ObjectId;
  type: "direct" | "group";
  name?: string;
  participants: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  createdBy?: Types.ObjectId;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}
