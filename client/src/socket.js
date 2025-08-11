import { io } from "socket.io-client";

let socket = null;

export const getSocket = (token, query = {}) => {
  // Validate token
  if (!token || typeof token !== "string") {
    console.error("Invalid or missing token");
    throw new Error("Authentication error: Token is required");
  }

  // Validate query parameters
  if (query.room && typeof query.room !== "string") {
    console.warn("Invalid room in query:", query.room);
    delete query.room; // Remove invalid room
  }
  if (query.userId && typeof query.userId !== "string") {
    console.warn("Invalid userId in query:", query.userId);
    delete query.userId; // Remove invalid userId
  }

  // Disconnect existing socket if token has changed
  if (socket && socket.auth?.token !== token) {
    console.log("Token changed, disconnecting existing socket");
    socket.disconnect();
    socket = null;
  }

  if (!socket || !socket.connected) {
    socket = io(process.env.REACT_APP_API_URL, {
      auth: { token },
      query,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on("connect", () => {
      console.log("Socket initialized:", socket.id);
      // Emit custom event to notify components of successful connection
      socket.emit("connection-status", {
        status: "connected",
        socketId: socket.id,
      });
    });

    socket.on("connect_error", err => {
      console.error("Socket connection error:", err.message);
      // Emit custom event to notify components of connection failure
      socket.emit("connection-status", {
        status: "error",
        message: err.message,
      });
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected");
      socket.emit("connection-status", { status: "disconnected" });
    });
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log("Socket disconnected and reset");
  }
};
// socket.js - Add these new exports
export const requestPrivateChatButton = roomId => {
  if (!socket) throw new Error("Socket not initialized");
  return new Promise((resolve, reject) => {
    socket.emit("request-private-chat-button", { roomId }, response => {
      if (response.error) {
        reject(new Error(response.error));
      } else {
        resolve(response);
      }
    });
  });
};

export const listenForPrivateChatButtons = (callback) => {
  if (!socket) throw new Error("Socket not initialized");
  socket.on('update-private-chat-buttons', callback);
  return () => socket.off('update-private-chat-buttons', callback);
};

export const stopListeningForPrivateChatButtons = () => {
  if (socket) socket.off('update-private-chat-buttons');
};
