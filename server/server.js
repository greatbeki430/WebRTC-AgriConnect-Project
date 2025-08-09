// const express = require("express");
// const mongoose = require("mongoose");
// const cors = require("cors");
// const dotenv = require("dotenv");
// const http = require("http");
// const { Server } = require("socket.io");
// const jwt = require("jsonwebtoken");
// const apiRoutes = require("./routes/api");
// // Add this at the top with other requires
// const PrivateMessage = require("./models/PrivateMessage");

// dotenv.config();

// const app = express();
// const server = http.createServer(app);
// const io = new Server(server, {
//   cors: {
//     origin: "http://localhost:3001",
//     methods: ["GET", "POST", "PUT", "DELETE"],
//     credentials: true,
//   },
// });

// // Track connected users
// const connectedUsers = new Map();

// // Track active users in rooms
// const roomUsers = {};
// const User = require("./models/User");
// const Message = require("./models/Message");

// app.use(cors());
// app.use(express.json());
// app.use("/api", apiRoutes);

// mongoose
//   .connect(process.env.MONGO_URI, {
//     useNewUrlParser: true,
//     useUnifiedTopology: true,
//   })
//   .then(() => console.log("MongoDB connected"))
//   .catch(err => console.error("MongoDB connection error:", err));

// io.use((socket, next) => {
//   const token = socket.handshake.auth.token;
//   if (!token) return next(new Error("Authentication error: No token provided"));
//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     // socket.user = decoded;
//     socket.user = {
//       ...decoded,
//       _id: decoded.id, // Ensure consistent _id field
//       role: decoded.role, // Make sure role is included
//     };

//     next();
//   } catch (error) {
//     next(new Error("Authentication error: Invalid token"));
//   }
// });

// io.on("connection", socket => {
//   console.log("A user connected:", socket.id, socket.user?.name);
//   console.log("User connected:", socket.user._id);
//   connectedUsers.set(socket.user._id, socket);

//  socket.on("join-room", async ({ room, userId }) => {
//    try {
//      if (!room || typeof room !== "string" || room.trim() === "") {
//        throw new Error("Invalid room name");
//      }

//      const alreadyInRoom = socket.rooms.has(room);

//      const rooms = Array.from(socket.rooms).filter(
//        r => r !== socket.id && r !== room
//      );
//      rooms.forEach(r => {
//        socket.leave(r);
//        if (roomUsers[r]) {
//          roomUsers[r].delete(userId);
//          if (roomUsers[r].size === 0) delete roomUsers[r];
//        }
//      });

//      if (!alreadyInRoom) {
//        socket.join(room);
//        if (!roomUsers[room]) roomUsers[room] = new Set();
//        roomUsers[room].add(userId);

//        const user = await User.findById(userId).select(
//          "name fullName avatar role"
//        ); // Add role
//        if (!user) throw new Error("User not found");

//        if (!alreadyInRoom) {
//          socket.to(room).emit("user-joined", {
//            _id: userId,
//            name: user.name,
//            fullName: user.fullName || user.name,
//            avatar: user.avatar,
//            role: user.role, // Include role
//          });
//        }
//      }

//      const userIds = Array.from(roomUsers[room] || []);
//      const users = await User.find({ _id: { $in: userIds } })
//        .select("name fullName avatar role") // Add role
//        .lean();

//      socket.emit("room-users", {
//        room,
//        users: users.map(u => ({
//          _id: u._id,
//          name: u.name,
//          fullName: u.fullName || u.name,
//          avatar: u.avatar,
//          role: u.role, // Include role
//        })),
//        isInitialJoin: !alreadyInRoom,
//      });

//      if (!alreadyInRoom) {
//        const messages = await Message.find({ room }).sort("timestamp");
//        socket.emit("initial-messages", messages);
//      }
//    } catch (error) {
//      console.error("Error joining room:", error);
//      socket.emit("room-error", { room, message: error.message, userId });
//    }
//  });

//  socket.on("leave-room", async ({ room, userId }) => {
//    if (roomUsers[room]) {
//      roomUsers[room].delete(userId);
//      if (roomUsers[room].size === 0) {
//        delete roomUsers[room];
//      }
//    }

//    const user = await User.findById(userId).select("name fullName role"); // Add role
//    if (user) {
//      socket.to(room).emit("user-left", {
//        userId,
//        name: user.name,
//        fullName: user.fullName || user.name,
//        role: user.role, // Include role
//      });
//    }

//    const updatedUserIds = Array.from(roomUsers[room] || []);
//    const updatedUsers = await User.find({ _id: { $in: updatedUserIds } })
//      .select("name fullName avatar role") // Add role
//      .lean();

//    io.to(room).emit("room-users", {
//      room,
//      users: updatedUsers.map(u => ({
//        _id: u._id,
//        name: u.name,
//        fullName: u.fullName || u.name,
//        avatar: u.avatar,
//        role: u.role, // Include role
//      })),
//    });
//  });

//   socket.on("message", async msg => {
//     try {
//       // Get complete user data
//       const user = await User.findById(msg.userId).select(
//         "name fullName avatar"
//       );
//       if (!user) throw new Error("User not found");

//       const messageWithTimestamp = {
//         ...msg,
//         name: user.name,
//         fullName: user.fullName || user.name,
//         avatar: user.avatar,
//         timestamp: new Date().toISOString(),
//       };

//       // Broadcast to room
//       io.to(msg.room).emit("message", messageWithTimestamp);

//       // Save to database
//       const dbMessage = new Message({
//         userId: msg.userId,
//         room: msg.room,
//         content: msg.content,
//         name: user.name,
//         fullName: user.fullName || user.name,
//         avatar: user.avatar,
//         timestamp: new Date(messageWithTimestamp.timestamp),
//       });
//       await dbMessage.save();
//     } catch (error) {
//       console.error("Error handling message:", error);
//     }
//   });

//   socket.on("typing", async ({ room, userId }) => {
//     try {
//       const user = await User.findById(userId).select("name");
//       if (user) {
//         socket.to(room).emit("typing", {
//           userId,
//           name: user.name,
//         });
//         console.log(`User ${user.name} is typing in room ${room}`);
//       }
//     } catch (error) {
//       console.error("Error handling typing event:", error);
//     }
//   });

//   socket.on("stop-typing", ({ room, userId }) => {
//     socket.to(room).emit("stop-typing", userId);
//     console.log(`User ${userId} stopped typing in room ${room}`);
//   });

//   socket.on("draw", ({ room, x0, y0, x1, y1 }) => {
//     socket.to(room).emit("draw", { x0, y0, x1, y1 });
//     console.log(`Draw event sent to room ${room}`);
//   });

//   socket.on("offer", ({ room, offer }) => {
//     socket.to(room).emit("offer", { room, offer });
//     console.log(`Offer sent to room ${room}`);
//   });

//   socket.on("answer", ({ room, answer }) => {
//     socket.to(room).emit("answer", { room, answer });
//     console.log(`Answer sent to room ${room}`);
//   });

//   socket.on("ice-candidate", ({ room, candidate }) => {
//     socket.to(room).emit("ice-candidate", { room, candidate });
//     console.log(`ICE candidate sent to room ${room}`);
//   });

//   socket.on("disconnect", async () => {
//     try {
//       const userId = socket.user?._id;
//       if (userId) {
//         const user = await User.findById(userId).select("name fullName");

//         Object.keys(roomUsers).forEach(room => {
//           if (roomUsers[room].has(userId)) {
//             roomUsers[room].delete(userId);
//             if (user) {
//               socket.to(room).emit("user-left", {
//                 userId,
//                 name: user.name,
//                 fullName: user.fullName || user.name,
//               });
//             }

//             if (roomUsers[room].size === 0) {
//               delete roomUsers[room];
//             }
//           }
//         });
//       }
//       console.log("User disconnected:", socket.id, socket.user?.name);
//     } catch (error) {
//       console.error("Disconnection error:", error);
//     }
//   });

//   socket.on("error", error => {
//     console.error("Socket error:", error);
//   });

//   // Private messaging
//   socket.on("private-message", async msg => {
//     try {
//       // Validate participants
//       const sender = await User.findById(msg.senderId);
//       const receiver = await User.findById(msg.receiverId);

//       if (!sender || !receiver) {
//         throw new Error("Invalid sender or receiver");
//       }
//       // Save to database
//       const dbMessage = new PrivateMessage({
//         sender: msg.senderId,
//         receiver: msg.receiverId,
//         content: msg.content,
//         timestamp: new Date(msg.timestamp),
//       });
//       await dbMessage.save();

//       // Send to recipient if online
//       if (connectedUsers.has(msg.receiverId)) {
//         connectedUsers.get(msg.receiverId).emit("private-message", {
//           ...msg,
//           isOwn: false,
//         });
//       }
//     } catch (error) {
//       console.error("Error saving private message:", error);
//       console.error("Private message error:", error);
//       socket.emit("private-message-error", error.message);
//     }
//   });

//   // Handle disconnection
//   socket.on("disconnect", () => {
//     console.log("User disconnected:", socket.user._id);
//     connectedUsers.delete(socket.user._id);
//   });
// });

// const PORT = process.env.PORT || 5001;
// server.listen(PORT, () => console.log(`Server running on port ${PORT}`));


const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("./models/User");
const PrivateMessage = require("./models/PrivateMessage");
require("dotenv").config();


const app = express();
const server = require("http").createServer(app);

// app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3001" }));
// With this:
app.use(cors({
  origin: "http://localhost:3001",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  })
  .then(() => console.log("MongoDB connected successfully"))
  .catch(err => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

// Add health check here
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

const connectedUsers = new Map();
const roomUsers = {};
const connectionCounts = new Map();
const MAX_CONNECTIONS = 5;
const CONNECTION_WINDOW = 60000;

// const io = new Server(server, {
//   cors: {
//     origin: process.env.CLIENT_URL || "http://localhost:3001",
//     methods: ["GET", "POST"],
//   },
//   pingTimeout: 60000,
//   pingInterval: 25000,
// });
// With this:

app.use("/api", require("./routes/api"));

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3001",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

io.use((socket, next) => {
  const { token, clientId } = socket.handshake.auth;
  const clientIp = socket.handshake.address;
  if (!token) {
    console.warn(
      `Connection rejected: No token provided for socket ${socket.id}, client ${clientId}, IP ${clientIp}`
    );
    return next(new Error("Authentication error: No token provided"));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) {
      console.warn(
        `Connection rejected: Invalid token payload for socket ${socket.id}, client ${clientId}, IP ${clientIp}`
      );
      return next(new Error("Authentication error: Invalid token payload"));
    }
    if (decoded.id === "6895f1de67e45580ac293a22") {
      const now = Date.now();
      if (!connectionCounts.has(decoded.id)) {
        connectionCounts.set(decoded.id, []);
      }
      const connections = connectionCounts
        .get(decoded.id)
        .filter(t => now - t < CONNECTION_WINDOW);
      connections.push(now);
      connectionCounts.set(decoded.id, connections);
      if (connections.length > MAX_CONNECTIONS) {
        console.warn(
          `Blocking excessive connections for user ${decoded.id}, socket ${socket.id}, client ${clientId}, IP ${clientIp}`
        );
        return next(new Error("Too many connections"));
      }
    }
    socket.user = decoded;
    console.log(
      `User connected: ${decoded.id} on socket ${socket.id}, client ${clientId}, IP ${clientIp}`
    );
    next();
  } catch (error) {
    console.warn(
      `Connection rejected: Invalid token for socket ${socket.id}, client ${clientId}, IP ${clientIp} - ${error.message}`
    );
    return next(new Error("Authentication error: Invalid token"));
  }
});

io.on("connection", socket => {
  connectedUsers.set(socket.user.id, socket);

  // Update your join-room handler
  socket.on("join-room", async ({ room, userId }) => {
    try {
      if (!room || typeof room !== "string" || room.trim() === "") {
        throw new Error("Invalid room name");
      }
      if (userId !== socket.user.id) {
        throw new Error("Unauthorized user ID");
      }

      // Leave any previous rooms
      const previousRooms = Array.from(socket.rooms).filter(
        r => r !== socket.id
      );
      previousRooms.forEach(r => {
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
      const userIds = Array.from(roomUsers[room]);
      const users = await User.find({ _id: { $in: userIds } })
        .select("name fullName avatar role")
        .lean();

      // Emit updated user list to all in room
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

      // Send initial messages
      const messages = await Message.find({ room })
        .sort({ timestamp: 1 })
        .lean();
      socket.emit("initial-messages", messages);
    } catch (error) {
      console.error("Error joining room:", error);
      socket.emit("room-error", {
        room,
        message: error.message,
        userId,
      });
    }
  });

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

  socket.on("private-message", async msg => {
    if (msg.sender !== socket.user.id) return;
    try {
      const sender = await User.findById(msg.sender).select(
        "name fullName avatar role"
      );
      const receiver = await User.findById(msg.receiver);
      if (!sender || !receiver) {
        throw new Error("Invalid sender or receiver");
      }
      const dbMessage = new PrivateMessage({
        sender: msg.sender,
        receiver: msg.receiver,
        content: msg.content,
        name: msg.name,
        avatar: msg.avatar,
        role: msg.role,
        status: msg.status || "sent",
        timestamp: new Date(msg.timestamp),
      });
      await dbMessage.save();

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
      connectedUsers.get(msg.sender)?.emit("private-message", {
        ...msg,
        isOwn: true,
        _id: dbMessage._id,
      });
    } catch (error) {
      console.error("Error handling private message:", error);
      socket.emit("private-message-error", { message: error.message });
    }
  });

  socket.on("message", msg => {
    if (msg.senderId !== socket.user.id) return;
    io.to("global").emit("message", msg);
  });

  socket.on("draw", ({ room, x0, y0, x1, y1 }) => {
    socket.to(room).emit("draw", { x0, y0, x1, y1 });
    console.log(`Draw event sent to room ${room}`);
  });

  socket.on("offer", ({ room, offer }) => {
    socket.to(room).emit("offer", { room, offer });
    console.log(`Offer sent to room ${room}`);
  });

  socket.on("answer", ({ room, answer }) => {
    socket.to(room).emit("answer", { room, answer });
    console.log(`Answer sent to room ${room}`);
  });

  socket.on("ice-candidate", ({ room, candidate }) => {
    socket.to(room).emit("ice-candidate", { room, candidate });
    console.log(`ICE candidate sent to room ${room}`);
  });

  socket.on("disconnect", () => {
    console.log(
      `User disconnected: ${socket.user.id} on socket ${socket.id}, client ${socket.handshake.auth.clientId}`
    );
    connectedUsers.delete(socket.user.id);
    Object.keys(roomUsers).forEach(room => {
      roomUsers[room].delete(socket.user.id);
      if (roomUsers[room].size === 0) delete roomUsers[room];
    });
    connectionCounts.delete(socket.user.id);
  });
});

// Add error handler as the LAST middleware
app.use((err, req, res, next) => {
  console.error('\x1b[31m', err.stack); // Red color for errors
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

server.listen(process.env.PORT || 5001, () => {
  console.log(`Server running on port ${process.env.PORT || 5001}`);
});