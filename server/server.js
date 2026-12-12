require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Middleware
app.use(cors());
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

app.get("/api/test-error", (req, res, next) => {
  const error = new Error("Testing centralized error handler");
  error.statusCode = 500;
  next(error);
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
