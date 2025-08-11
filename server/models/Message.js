const mongoose = require("mongoose");
const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    room: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    name: String,
    avatar: String, // Add avatar field to match your socket implementation
    role: String, // Add role field
    status: {
      // Add message status
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Add text index for content search
messageSchema.index({ content: "text" });

// Add population virtual for sender details
messageSchema.virtual("senderDetails", {
  ref: "User",
  localField: "sender",
  foreignField: "_id",
  justOne: true,
  options: { select: "name avatar role" },
});

// Create and export the model
const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
