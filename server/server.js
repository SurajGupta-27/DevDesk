require("dotenv").config();

const connectDB = require("./config/db");
const app = require("./app");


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
