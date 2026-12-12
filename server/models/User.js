const mongoose = require("mongoose");
const userSchema = new mongoose.Schema(
  {
    // User's full name
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"]
    },

    // User's email address
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      // Each domain part excludes ".", so there is only one way to match
      // (the old pattern backtracked quadratically: a ReDoS risk).
      match: [
        /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/,
        "Please enter a valid email address"
      ]
    },

    // User's hashed password
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"]
    },

    // User's role in the application
    role: {
      type: String,
      enum: ["admin", "developer"],
      default: "developer"
    }
  },
  {
    timestamps: true
  }
);
// Create and export User model
const User = mongoose.model("User", userSchema);

module.exports = User;
