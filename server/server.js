require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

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


// Refuse to start without the config the app cannot work without.
// Without JWT_SECRET the server would run but every login would fail.
const checkEnv = () => {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter(
    (key) => !process.env[key]
  );

  if (missing.length > 0) {
    return `Missing required environment variable(s): ${missing.join(", ")}`;
  }

  if (process.env.JWT_SECRET.length < 32) {
    return "JWT_SECRET must be at least 32 characters long";
  }

  return null;
};

// Start server after database connection
const startServer = async () => {
  const envError = checkEnv();

  if (envError) {
    console.error("Server startup failed:", envError);
    // exitCode (not process.exit) lets the message flush before exiting
    process.exitCode = 1;
    return;
  }

  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
