import { getSocket } from "./socket";

type SocketCallback = (data: any) => void;

// testSocket

export function testSocket(cb: SocketCallback, off?: boolean): void;
export function testSocket(payload: any, off?: boolean): void;
export function testSocket(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("testSocket", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("testSocket", payload);
  } else {
    socket.emit("testSocket", payload);
  }
}

// updateProfile

export function updateProfile(cb: SocketCallback, off?: boolean): void;
export function updateProfile(payload: any, off?: boolean): void;
export function updateProfile(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("updateProfile", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("updateProfile", payload);
  } else {
    socket.emit("updateProfile", payload);
  }
}

// getContacts

export function getContacts(cb: SocketCallback, off?: boolean): void;
export function getContacts(payload: any, off?: boolean): void;
export function getContacts(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("getContacts", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("getContacts", payload);
  } else {
    socket.emit("getContacts", payload);
  }
}

// newConversation

export function newConversation(cb: SocketCallback, off?: boolean): void;
export function newConversation(payload: any, off?: boolean): void;
export function newConversation(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("newConversations", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("newConversations", payload);
  } else {
    socket.emit("newConversations", payload);
  }
}

// getConversations

export function getConversations(cb: SocketCallback, off?: boolean): void;
export function getConversations(payload: any, off?: boolean): void;
export function getConversations(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("getConversations", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("getConversations", payload);
  } else {
    socket.emit("getConversations", payload);
  }
}

// newMessage

export function newMessage(cb: SocketCallback, off?: boolean): void;
export function newMessage(payload: any, off?: boolean): void;
export function newMessage(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("newMessage", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("newMessage", payload);
  } else {
    socket.emit("newMessage", payload);
  }
}

// getMessages (paginated)

export function getMessages(cb: SocketCallback, off?: boolean): void;
export function getMessages(
  payload: { conversationId: string; limit?: number; before?: string },
  off?: boolean
): void;
export function getMessages(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("getMessages", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("getMessages", payload);
  } else {
    socket.emit("getMessages", payload);
  }
}

// Delete message

export function deleteMessage(cb: SocketCallback, off?: boolean): void;
export function deleteMessage(payload: any, off?: boolean): void;
export function deleteMessage(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("deleteMessage", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("deleteMessage", payload);
  } else {
    socket.emit("deleteMessage", payload);
  }
}

// Edit Message

export function editMessage(cb: SocketCallback, off?: boolean): void;
export function editMessage(payload: any, off?: boolean): void;
export function editMessage(payload: any, off: boolean = false): void {
  const socket = getSocket();
  if (!socket) {
    console.log("No socket connection");
    return;
  }

  if (off) {
    if (typeof payload === "function") {
      socket.off("editMessage", payload);
    }
    return;
  }

  if (typeof payload === "function") {
    socket.on("editMessage", payload);
  } else {
    socket.emit("editMessage", payload);
  }
}
