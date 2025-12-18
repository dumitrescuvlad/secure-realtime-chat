import jwt from "jsonwebtoken";
import crypto from "crypto";
import { UserProps } from "../types";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined");
}

export const ACCESS_TOKEN_EXPIRES_IN = "15m";
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30gg

export const generateAccessToken = (user: UserProps) => {
  const rawId = user._id;
  if (!rawId) throw new Error("User ID missing");
  const id =
    typeof rawId?.toString === "function"
      ? rawId.toString()
      : String(rawId || "");

  const payload = {
    user: {
      id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
};

export const generateRefreshToken = (): string => {
  return crypto.randomBytes(64).toString("base64url");
};

export const hashRefreshToken = (token: string): string => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const getRefreshExpiryDate = (): Date => {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
};
