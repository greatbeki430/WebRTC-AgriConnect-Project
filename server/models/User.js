// const mongoose = require("mongoose");

// const userSchema = new mongoose.Schema({
//   email: { type: String, required: true, unique: true },
//   password: { type: String, required: true },
//   role: { type: String, enum: ["farmer", "expert"], required: true },
//   name: String,
//   location: String,
//   crops: [String],
//   createdAt: { type: Date, default: Date.now },
// }, {timestamps:true});

// module.exports = mongoose.model("User", userSchema);

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ["farmer", "expert"] }, // Restrict to farmer or expert
  name: { type: String },
  fullName: { type: String },
  avatar: { type: String },
  location: { type: String },
  crops: { type: [String] },
});

module.exports = mongoose.model("User", userSchema);