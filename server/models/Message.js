const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    room: String,
    content: String,
    name: String,
    timestamp: { type: Date, default: Date.now }, // Changed from createdAt to timestamp
    // Add index for better performance:
  },
  { timestamps: false }
); // Disable default timestamps since we're using our own

// Add index for faster queries
messageSchema.index({ room: 1, timestamp: 1 });

module.exports = mongoose.model("Message", messageSchema);
