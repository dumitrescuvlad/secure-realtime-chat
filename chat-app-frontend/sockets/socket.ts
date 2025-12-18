import { API_URL } from "@/constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io, Socket } from "socket.io-client";
import { refreshAccessToken } from "@/services/sessionService";

let socket: Socket | null = null;

export async function connectSocket(): Promise<Socket> {
  const token = await AsyncStorage.getItem("token");
  if (!token) {
    throw new Error("No token found for socket connection");
  }

  if (socket && socket.connected) {
    return socket;
  }

  if (socket && !socket.connected) {
    try {
      socket.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    socket = null;
  }

  const attemptConnect = async (accessToken: string): Promise<Socket> => {
    console.log("Socket: attempting connect to", API_URL);

    socket = io(API_URL, { auth: { token: accessToken } });

    await new Promise<void>((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket instance was not created"));
        return;
      }

      const onConnect = () => {
        console.log("Socket: connected");
        cleanup();
        resolve();
      };

      const onError = (err: any) => {
        console.log("Socket: connect_error", err?.message || err);
        cleanup();
        reject(err);
      };

      const timeout = setTimeout(() => {
        console.log("Socket: connection timeout");
        cleanup();
        reject(new Error("Socket connection timeout"));
      }, 10000);

      const cleanup = () => {
        if (!socket) return;
        socket.off("connect", onConnect);
        socket.off("connect_error", onError);
        clearTimeout(timeout);
      };

      socket.once("connect", onConnect);
      socket.once("connect_error", onError);
    });

    if (!socket) {
      throw new Error("Socket not available after connection");
    }

    return socket;
  };

  try {
    return await attemptConnect(token);
  } catch {
    // If socket auth fails, try refreshing access token once and reconnect
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      socket = null;
      throw new Error("Socket authentication failed");
    }

    try {
      return await attemptConnect(refreshed);
    } catch {
      socket = null;
      throw new Error("Socket authentication failed");
    }
  }
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (!socket) return;

  try {
    socket.disconnect();
  } catch {
    // Ignore disconnect errors
  }

  socket = null;
}
