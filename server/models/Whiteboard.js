const mongoose = require("mongoose");

const whiteboardSchema = new mongoose.Schema({
  room: String,
  data: String,
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Whiteboard", whiteboardSchema);
