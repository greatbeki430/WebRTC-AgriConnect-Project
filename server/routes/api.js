const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Message = require("../models/Message");
const PrivateMessage = require("../models/PrivateMessage");
const Whiteboard = require("../models/Whiteboard");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/auth/register", async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Validate and default role
    const validRoles = ["farmer", "expert"];
    if (!role || !validRoles.includes(role)) {
      return res
        .status(400)
        .json({ message: "Role must be 'farmer' or 'expert'" });
    }
    user = new User({
      email,
      password: await bcrypt.hash(password, 10),
      name,
      role,
    });
    await user.save();
    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );
    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );
    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        fullName: user.fullName,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/auth/refresh", async (req, res) => {
  try {
    const { token } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Invalid token" });
    }
    const newToken = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );
    res.json({ token: newToken });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(401).json({ message: "Invalid or expired token" });
  }
});

router.get("/auth/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ user });
  } catch (error) {
    console.error("Auth me error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.get("/users/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      "name fullName avatar role"
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.get("/users/experts", auth, async (req, res) => {
  try {
    const experts = await User.find({ role: "expert" }).select(
      "name specialization"
    );
    res.json(experts);
  } catch (error) {
    res.status(500).json({ message: "Error fetching experts", error });
  }
});

router.get("/users/active", auth, async (req, res) => {
  try {
    const activeUsers = await User.find({ isOnline: true }).select(
      "name role avatar"
    );
    res.json(activeUsers);
  } catch (error) {
    res.status(500).json({ message: "Error fetching active users", error });
  }
});

router.get("/messages", auth, async (req, res) => {
  try {
    const { room } = req.query;
    if (!room) return res.status(400).json({ message: "Room is required" });
    const messages = await Message.find({ room }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/messages", auth, async (req, res) => {
  try {
    const { userId, room, content, name } = req.body;
    if (!userId || !room || !content || !name) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    const message = new Message({ userId, room, content, name });
    await message.save();
    res.status(201).json(message);
  } catch (error) {
    console.error("Error saving message:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.get("/private-messages/:userId", auth, async (req, res) => {
  try {
    const messages = await PrivateMessage.find({
      $or: [
        { sender: req.user.id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user.id },
      ],
    }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    console.error("Error fetching private messages:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/private-messages", auth, async (req, res) => {
  try {
    const { sender, receiver, content, name, avatar, role, status } = req.body;
    if (!sender || !receiver || !content || !name || !role) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (sender !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    const message = new PrivateMessage({
      sender,
      receiver,
      content,
      name,
      avatar,
      role,
      status: status || "sent",
      timestamp: new Date(),
    });
    await message.save();
    res.status(201).json(message);
  } catch (error) {
    console.error("Error saving private message:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/video-call/room", auth, async (req, res) => {
  console.log("Video call room route hit:", req.body);
  try {
    const { userId, room } = req.body;
    if (!userId || !room) {
      return res.status(400).json({ message: "User ID and room are required" });
    }
    res.json({ message: "Joined room", room });
  } catch (error) {
    console.error("Video call error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
router.get("/rooms/:room/users", auth, async (req, res) => {
  try {
    const { room } = req.params;
    const userIds = Array.from(roomUsers[room] || []);
    const users = await User.find({ _id: { $in: userIds } })
      .select("name fullName avatar role")
      .lean();
    res.json(
      users.map(u => ({
        _id: u._id.toString(),
        name: u.name || "Unknown User",
        fullName: u.fullName || u.name || "Unknown User",
        avatar: u.avatar,
        role: u.role || "user",
      }))
    );
  } catch (error) {
    console.error("Error fetching room users:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.post("/whiteboard/save", auth, async (req, res) => {
  try {
    const { room, data } = req.body;
    const whiteboard = await Whiteboard.findOneAndUpdate(
      { room },
      { data, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ message: "Whiteboard saved", data: whiteboard });
  } catch (error) {
    res.status(500).json({ message: "Error saving whiteboard", error });
  }
});

router.get("/whiteboard/:room", auth, async (req, res) => {
  try {
    const { room } = req.params;
    const whiteboard = await Whiteboard.findOne({ room });
    res.json(whiteboard || { room, data: "" });
  } catch (error) {
    res.status(500).json({ message: "Error fetching whiteboard", error });
  }
});

router.get("/weather-market", auth, async (req, res) => {
  console.log("Weather market route hit");
  try {
    const axios = require("axios");
    const apiKey = process.env.OPENWEATHERMAP_API_KEY;
    if (!apiKey) {
      console.error("OPENWEATHERMAP_API_KEY is not defined");
      return res
        .status(500)
        .json({ message: "Server configuration error: API key missing" });
    }

    const city = req.query.city || "Addis Ababa";
    const country = "ET";
    const weatherResponse = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        city
      )},${country}&units=metric&appid=${apiKey}`
    );

    const data = {
      weather: {
        location: weatherResponse.data.name,
        temperature: `${weatherResponse.data.main.temp}°C`,
        condition: weatherResponse.data.weather[0].main,
      },
      market: { crop: "Teff", price: "5000 ETB/quintal" },
    };
    res.json(data);
  } catch (error) {
    console.error("Weather market error:", error.message);
    if (error.response && error.response.status === 404) {
      res.status(404).json({ message: "City not found" });
    } else {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
});

module.exports = router;