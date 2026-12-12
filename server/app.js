// The Express app: middleware, routes and error handling.
// It does NOT load .env, connect to MongoDB or listen on a port —
// server.js does that. Tests import this file directly, so they never
// see the real .env or touch the real database.
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Don't advertise the framework in an X-Powered-By header
app.disable("x-powered-by");

// Middleware
// Only the DevDesk frontend may call this API from a browser
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

// Basic security headers (set by hand instead of adding helmet)
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff", // don't guess content types
    "X-Frame-Options": "DENY", // can't be embedded in an iframe
    "Referrer-Policy": "no-referrer" // don't leak URLs to other sites
  });
  next();
});

app.use(express.json());

// Express 5 leaves req.body undefined when no JSON body was sent;
// default it to {} so controllers can safely destructure it.
app.use((req, res, next) => {
  req.body = req.body ?? {};
  next();
});

// Authentication Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);


// Test route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to DevDesk API"
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
