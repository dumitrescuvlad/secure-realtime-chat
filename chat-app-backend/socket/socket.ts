import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { Server as ServerIOServer, Socket } from "socket.io";
import { registerUserEvents } from "./userEvents";
import { registerChatEvents } from "./chatEvents";

dotenv.config();

type EventCounter = {
  count: number;
  lastReset: number;
};

const EVENT_LIMIT = 50; // Max events per window per socket per event name
const WINDOW_MS = 10 * 1000; // 10 seconds

const socketRateMap = new Map<string, EventCounter>();

function isRateLimited(socket: Socket, eventName: string): boolean {
  const key = `${socket.id}:${eventName}`;
  const now = Date.now();
  const entry = socketRateMap.get(key) || { count: 0, lastReset: now };

  if (now - entry.lastReset > WINDOW_MS) {
    entry.count = 0;
    entry.lastReset = now;
  }

  entry.count += 1;
  socketRateMap.set(key, entry);

  return entry.count > EVENT_LIMIT;
}

function emitRateLimit(socket: Socket, eventName: string) {
  socket.emit(eventName, {
    success: false,
    msg: "Too many requests, slow down",
  });
}

export function initializeSocket(server: any): ServerIOServer {
  const socketOriginsRaw =
    process.env.SOCKET_ORIGIN || process.env.CORS_ORIGIN || "";
  const socketOrigins = socketOriginsRaw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV === "production" && socketOrigins.length === 0) {
    throw new Error(
      "SOCKET_ORIGIN or CORS_ORIGIN must be set in production for Socket.IO"
    );
  }

  const io = new ServerIOServer(server, {
    cors: {
      origin: socketOrigins.length > 0 ? socketOrigins : undefined,
      credentials: true,
    },
  });

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token;

    // Defensive checks to avoid non-string tokens
    if (typeof token !== "string" || token.trim().length === 0) {
      return next(new Error("Authentication error"));
    }

    jwt.verify(
      token,
      process.env.JWT_SECRET as string,
      (err: any, decoded: any) => {
        if (err || !decoded?.user?.id) {
          return next(new Error("Authentication error"));
        }

        const userData = decoded.user;
        socket.data = userData;
        socket.data.userId = userData.id;
        next();
      }
    );
  });

  io.on("connection", async (socket: Socket) => {
    const userId = socket.data.userId as string | undefined;

    // Wrapping socket.on to enforce lightweight per-event rate limiting
    const originalOn = socket.on.bind(socket);
    socket.on = ((eventName: string, listener: any) => {
      return originalOn(eventName, async (...args: any[]) => {
        if (isRateLimited(socket, eventName)) {
          emitRateLimit(socket, eventName);
          return;
        }
        await listener(...args);
      });
    }) as any;

    registerChatEvents(io, socket);
    registerUserEvents(io, socket);

    // Join the user room to allow targeted emits by userId
    if (typeof userId === "string" && userId.length > 0) {
      socket.join(userId);
    }

    /**
     * Scalability note:
     * We intentionally do NOT join all conversation rooms on connect.
     * Message delivery uses per-user rooms (userId) with server-side fan-out.
     * If needed, you can implement joinConversation/leaveConversation events
     * for on-demand room joining when a user opens a chat.
     */

    socket.on("disconnect", () => {
      // Cleanup rate limit entries for this socket
      for (const key of socketRateMap.keys()) {
        if (key.startsWith(socket.id + ":")) {
          socketRateMap.delete(key);
        }
      }
    });
  });

  return io;
}
