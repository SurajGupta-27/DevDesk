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


// Start server after database connection
const startServer = async () => {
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
