
const express = require("express");

const router = express.Router();

// Authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Import task controller functions
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask
} = require("../controllers/taskController");

// All task routes require authentication
router.use(protect);

// Create a task inside a project
router.post("/:projectId", createTask);

// Get all tasks of a project
router.get("/:projectId", getTasks);

// Get a specific task
router.get("/:projectId/:taskId", getTaskById);

// Update a task
router.put("/:projectId/:taskId", updateTask);

// Delete a task
router.delete("/:projectId/:taskId", deleteTask);

module.exports = router;
