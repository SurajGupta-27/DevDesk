const express = require("express");
const { rateLimit } = require("express-rate-limit");
const router = express.Router();

// Brute-force protection: max 10 requests per IP per 15 minutes.
const createAuthLimiter = (options = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8", // send the RateLimit header
    legacyHeaders: false, // no old X-RateLimit-* headers
    message: {
      success: false,
      message: "Too many attempts. Please try again in 15 minutes."
    },
    ...options
  });

// Login only counts failed attempts, so normal logins are never blocked.
const loginLimiter = createAuthLimiter({ skipSuccessfulRequests: true });
const registerLimiter = createAuthLimiter();

const {
  registerUser,
  loginUser
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Registration
router.post("/register", registerLimiter, registerUser);
// Login
router.post("/login", loginLimiter, loginUser);

// Protected test endpoint
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You are authenticated!",
    user: req.user
  });
});

module.exports = router;