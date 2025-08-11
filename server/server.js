const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("./models/User");
const PrivateMessage = require("./models/PrivateMessage");
const Message = require("./models/Message");
require("dotenv").config();

// Constants and Configuration
const MAX_CONNECTIONS = 5;
const CONNECTION_WINDOW = 60000; // 1 minute
const MESSAGE_RATE_LIMIT = 10; // Max messages per minute
const MESSAGE_RATE_WINDOW = 60000; // 1 minute

console.log(
  "Message model registered?",
  mongoose.models.Message ? "Yes" : "No"
);

// Utility Functions
const validateMessage = msg => {
  if (
    !msg.content ||
    typeof msg.content !== "string" ||
    msg.content.trim() === ""
  ) {
    throw new Error("Message content is required");
  }
  if (!msg.room || typeof msg.room !== "string") {
    throw new Error("Room is required");
  }
};

const socketErrorHandler = (socket, error, context = "") => {
  console.error(`Socket Error [${socket.id}] ${context}:`, error);
  socket.emit("error", {
    message: error.message || "An error occurred",
    code: error.code || "INTERNAL_ERROR",
  });
};

// Initialize Express and Socket.io
const app = express();
const server = require("http").createServer(app);

// Middleware
app.use(
  cors({
    origin: "http://localhost:3001",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database Connection
mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  })
  .then(() => console.log("MongoDB connected successfully"))
  .catch(err => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

// Index Management
const ensureIndexes = async () => {
  try {
    if (mongoose.models.Message) {
      await mongoose.model("Message").init();
      console.log("Message indexes verified");
    } else {
      console.error("Message model not registered!");
    }
  } catch (err) {
    console.error("Error ensuring indexes:", err);
  }
};

mongoose.connection.on("connected", ensureIndexes);

// Routes
app.use("/api", require("./routes/api"));

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Socket.io Setup
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3001",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
  // pingTimeout: 60000,
  // pingInterval: 25000,
  pingTimeout: 30000, // Increased from 60000
  pingInterval: 5000, // Reduced from 25000
  connectionStateRecovery: {
    maxDisconnectionDuration: 120000, // 2 minutes
    skipMiddlewares: true,
  },
});

// State Management
const connectedUsers = new Map();
const roomUsers = {};
const connectionCounts = new Map();
const messageCounts = new Map();
const userCache = {};

// Socket.io Middleware
io.use((socket, next) => {
  const { token, clientId } = socket.handshake.auth;
  const clientIp = socket.handshake.address;

  if (!token) {
    console.warn(`Connection rejected: No token for socket ${socket.id}`);
    return next(new Error("Authentication error: No token provided"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) {
      console.warn(`Invalid token payload for socket ${socket.id}`);
      return next(new Error("Authentication error: Invalid token payload"));
    }

    // Connection rate limiting for specific users
    if (decoded.id === "6895f1de67e45580ac293a22") {
      const now = Date.now();
      const connections = (connectionCounts.get(decoded.id) || []).filter(
        t => now - t < CONNECTION_WINDOW
      );

      if (connections.length >= MAX_CONNECTIONS) {
        console.warn(`Blocking excessive connections for user ${decoded.id}`);
        return next(new Error("Too many connections"));
      }
      connectionCounts.set(decoded.id, [...connections, now]);
    }

    socket.user = decoded;
    console.log(`User connected: ${decoded.id} on socket ${socket.id}`);
    next();
  } catch (error) {
    console.warn(`Invalid token for socket ${socket.id}: ${error.message}`);
    return next(new Error("Authentication error: Invalid token"));
  }
});

// Socket.io Event Handlers
io.on("connection", socket => {
  // Initialize user state
  connectedUsers.set(socket.user.id, socket);
  messageCounts.set(socket.user.id, []);

  // Room Management
  socket.on("join-room", async ({ room, userId }) => {
    try {
      if (!roomUsers[room]) {
        roomUsers[room] = new Set();
      }
      if (!room || typeof room !== "string" || room.trim() === "") {
        throw new Error("Invalid room name");
      }
      if (userId !== socket.user?.id) {
        throw new Error("Unauthorized user ID");
      }

      // Leave previous rooms
      Array.from(socket.rooms)
        .filter(r => r !== socket.id)
        .forEach(r => {
          socket.leave(r);
          if (roomUsers[r]) {
            roomUsers[r].delete(userId);
            if (roomUsers[r].size === 0) delete roomUsers[r];
          }
        });

      // Join new room
      socket.join(room);
      if (!roomUsers[room]) roomUsers[room] = new Set();
      roomUsers[room].add(userId);

      // Get user data
      const user = await User.findById(userId)
        .select("name fullName avatar role")
        .lean();
      if (!user) throw new Error("User not found");

      // Get all users in room
      const users = await User.find({
        _id: { $in: Array.from(roomUsers[room]) },
      })
        .select("name fullName avatar role")
        .lean();

      // Emit updated user list
      io.to(room).emit("room-users", {
        room,
        users: users.map(u => ({
          _id: u._id.toString(),
          name: u.name || "Unknown User",
          fullName: u.fullName || u.name || "Unknown User",
          avatar: u.avatar || null,
          role: u.role || "user",
        })),
      });

      // Add this after joining the room
      io.to(room).emit("user-presence", {
        userId: socket.user.id,
        isOnline: true,
        userData: {
          _id: socket.user.id,
          name: user.name,
          role: user.role,
        },
      });

      // Send initial messages
      const messages = await Message.find({ room })
        .sort({ timestamp: 1 })
        .populate("senderDetails")
        .lean();
      socket.emit("initial-messages", messages);
    } catch (error) {
      socketErrorHandler(socket, error, "join-room");
    }
  });

  // Add this handler AFTER the join-room handler but BEFORE other handlers
  socket.on("request-private-chat-button", ({ roomId }) => {
    try {
      if (!roomId || typeof roomId !== "string") {
        throw new Error("Invalid room ID");
      }

      // Verify user is actually in the room
      if (!roomUsers[roomId] || !roomUsers[roomId].has(socket.user.id)) {
        throw new Error("User not in specified room");
      }

      const roomMembers = Array.from(roomUsers[roomId] || []);

      // Get additional user data for online status
      const usersWithStatus = roomMembers.map(userId => ({
        userId,
        showButton: userId !== socket.user.id,
        isOnline: connectedUsers.has(userId),
      }));

      socket.emit("update-private-chat-buttons", { users: usersWithStatus });
    } catch (error) {
      console.error("Error handling private chat button request:", error);
      socket.emit("private-chat-button-error", { message: error.message });
    }
  });

  // Message Handling
  socket.on("message", async msg => {
    try {
      // Validate and rate limit
      validateMessage(msg);
      if (msg.sender !== socket.user.id) {
        throw new Error("Unauthorized message sender");
      }

      // Rate limiting
      const now = Date.now();
      const userMessages = messageCounts.get(socket.user.id) || [];
      const recentMessages = userMessages.filter(
        t => now - t < MESSAGE_RATE_WINDOW
      );

      if (recentMessages.length >= MESSAGE_RATE_LIMIT) {
        throw new Error("Message rate limit exceeded");
      }
      messageCounts.set(socket.user.id, [...recentMessages, now]);

      // Get user data (with caching)
      if (!userCache[socket.user.id]) {
        userCache[socket.user.id] = await User.findById(socket.user.id)
          .select("name avatar role")
          .lean();
      }
      const user = userCache[socket.user.id];

      // Create and save message
      const newMessage = new Message({
        sender: socket.user.id,
        room: msg.room,
        content: msg.content.trim().substring(0, 1000), // Sanitize
        name: user.name,
        avatar: user.avatar,
        role: user.role,
        status: "sent",
      });

      await newMessage.save();

      // Broadcast message
      io.to(msg.room).emit("message", {
        ...newMessage.toObject(),
        isOwn: false,
        timestamp: new Date(),
      });
    } catch (error) {
      socketErrorHandler(socket, error, "message");
    }
  });

  // Private Messaging
  socket.on("private-message", async msg => {
      console.log("Received private message:", msg);
    try {
      if (msg.sender !== socket.user.id) return;
      if (!msg.receiver || !msg.sender || !msg.content) {
        console.error("Invalid message format:", msg);
        return socket.emit("private-message-error", {
          message: "Invalid message format",
        });
      }

      // Deliver to receiver if online
      if (connectedUsers.has(msg.receiver)) {
        const receiverSocket = connectedUsers.get(msg.receiver);
        receiverSocket.emit("private-message", {
          ...msg.toObject(), // Make sure to convert Mongoose doc to plain object
          isOwn: false,
          status: "delivered",
          senderName: user.name, // Include sender details
          sender: user._id,
          timestamp: new Date(),
        });
        console.log(`Private message emitted to ${msg.receiver}`); // Debug log
      } else {
        console.log(`Receiver ${msg.receiver} is offline`); // Debug log
      }

      const [sender, receiver] = await Promise.all([
        User.findById(msg.sender).select("name fullName avatar role"),
        User.findById(msg.receiver),
      ]);

      if (!sender || !receiver) {
        throw new Error("Invalid sender or receiver");
      }

      const dbMessage = new PrivateMessage({
        sender: msg.sender,
        receiver: msg.receiver,
        content: msg.content,
        name: sender.name,
        avatar: sender.avatar,
        role: sender.role,
        status: "sent",
        timestamp: new Date(),
      });

      await dbMessage.save();

      // Deliver to receiver if online
      if (connectedUsers.has(msg.receiver)) {
        connectedUsers.get(msg.receiver).emit("private-message", {
          ...msg,
          isOwn: false,
          status: "delivered",
        });
        await PrivateMessage.updateOne(
          { _id: dbMessage._id },
          { status: "delivered" }
        );
      }

      // Confirm to sender
      socket.emit("private-message", {
        ...msg,
        isOwn: true,
        _id: dbMessage._id,
      });
    } catch (error) {
      socketErrorHandler(socket, error, "private-message");
    }


  });

  // Real-time Interactions
  socket.on("typing", ({ userId, receiver }) => {
    if (userId !== socket.user.id) return;
    if (connectedUsers.has(receiver)) {
      connectedUsers.get(receiver).emit("typing", { userId });
    }
  });

  socket.on("stop-typing", ({ userId, receiver }) => {
    if (userId !== socket.user.id) return;
    if (connectedUsers.has(receiver)) {
      connectedUsers.get(receiver).emit("stop-typing", { userId });
    }
  });

  // WebRTC Signaling
  socket.on("offer", ({ room, offer }) => {
    socket.to(room).emit("offer", { room, offer });
  });

  socket.on("answer", ({ room, answer }) => {
    socket.to(room).emit("answer", { room, answer });
  });

  socket.on("ice-candidate", ({ room, candidate }) => {
    socket.to(room).emit("ice-candidate", { room, candidate });
  });
  socket.on("request-online-users", () => {
    socket.emit("online-users", Array.from(connectedUsers.keys()));
  });
  
  io.emit("online-users", Array.from(connectedUsers.keys()));

  // Cleanup on Disconnect
  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.user.id} on socket ${socket.id}`);

    // Clean up state
    connectedUsers.delete(socket.user.id);
    messageCounts.delete(socket.user.id);
    delete userCache[socket.user.id];

    // Clean up room references
    Object.keys(roomUsers).forEach(room => {
      roomUsers[room].delete(socket.user.id);
      if (roomUsers[room].size === 0) delete roomUsers[room];
    });
  });

  socket.on("private-chat-request", (data, callback) => {
    try {
      // Validate sender matches the authenticated socket user
      if (data.sender !== socket.user.id) {
        throw new Error("Unauthorized: sender ID mismatch");
      }

      const isReceiverOnline = connectedUsers.has(data.receiverId);

      // Notify receiver if online
      if (isReceiverOnline) {
        const receiverSocket = connectedUsers.get(data.receiverId);
        receiverSocket.emit("private-chat-request", {
          ...data,
          isRequest: true,
        });
      }

      callback({
        success: true,
        isOnline: isReceiverOnline,
        message: isReceiverOnline ? "Request delivered" : "Receiver offline",
      });
    } catch (error) {
      callback({ error: true, message: error.message });
    }
  });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("\x1b[31m", err.stack);
  res.status(500).json({
    error: "Internal Server Error",
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Start Server
server.listen(process.env.PORT || 5001, () => {
  console.log(`Server running on port ${process.env.PORT || 5001}`);
});
