import { Schema, model, Model, HydratedDocument } from "mongoose";
import { UserProps } from "../types";
import {
  generateRefreshToken,
  getRefreshExpiryDate,
  hashRefreshToken,
} from "../utils/token";

export type UserDoc = HydratedDocument<UserProps> & {
  createRefreshSession: () => string;
  revokeRefreshSession: () => void;
  isRefreshSessionExpired: () => boolean;
};

export type UserModel = Model<UserProps, {}, UserDoc> & {
  findByRefreshToken: (refreshToken: string) => Promise<UserDoc | null>;
};

const UserSchema = new Schema<UserProps, UserModel, UserDoc>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  password: { type: String, required: true },
  name: { type: String, required: true, maxlength: 50, trim: true },
  avatar: { type: String, default: "", maxlength: 500 },
  created: { type: Date, default: Date.now },

  refreshTokenHash: { type: String, default: null },
  refreshTokenExpiresAt: { type: Date, default: null },
});

UserSchema.methods.createRefreshSession = function (): string {
  const refreshToken = generateRefreshToken();
  this.refreshTokenHash = hashRefreshToken(refreshToken);
  this.refreshTokenExpiresAt = getRefreshExpiryDate();
  return refreshToken;
};

UserSchema.methods.revokeRefreshSession = function (): void {
  this.refreshTokenHash = null;
  this.refreshTokenExpiresAt = null;
};

UserSchema.methods.isRefreshSessionExpired = function (): boolean {
  if (!this.refreshTokenExpiresAt) return true;
  return this.refreshTokenExpiresAt.getTime() < Date.now();
};

UserSchema.statics.findByRefreshToken = function (refreshToken: string) {
  const refreshTokenHash = hashRefreshToken(refreshToken);
  return this.findOne({ refreshTokenHash });
};

export default model<UserProps, UserModel>("User", UserSchema);
