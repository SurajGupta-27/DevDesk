const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getValidationMessage } = require("../utils/validationMessage");

// Longest valid email address (RFC 5321)
const MAX_EMAIL_LENGTH = 254;

// true only for a real string with non-whitespace content. Blocks
// objects like {"$ne": null}, numbers and arrays from reaching
// .trim(), bcrypt or MongoDB.
const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim() !== "";

// Register a new user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check required fields (must be non-empty strings, not objects/arrays)
    if (
      !isNonEmptyString(name) ||
      !isNonEmptyString(email) ||
      !isNonEmptyString(password)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password"
      });
    }

    // 2. Reject over-long emails before any regex or database work
    if (email.trim().length > MAX_EMAIL_LENGTH) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    // 3. Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    // 4. Check whether user already exists
    const existingUser = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email"
      });
    }

    // 5. Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 6. Create new user
    const user = await User.create({
      name,
      email,
      password: hashedPassword
    });

    // 7. Send success response
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    // Handle duplicate email race condition
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    // Schema rules (email format, name length...) are client errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: getValidationMessage(error)
      });
    }

    console.error("Registration Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// Login existing user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields (must be non-empty strings, not objects/arrays)
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password"
      });
    }

    // 2. Find user in MongoDB
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // 3. Compare entered password with hashed password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // 4. Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    // 5. Send successful response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error("Login Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

module.exports = {
  registerUser,
  loginUser
};