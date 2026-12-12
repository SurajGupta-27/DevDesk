const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
} = require("../controllers/projectController");

// All project routes require authentication
router.use(protect);

// Create project
router.post("/", createProject);

// Get all projects
router.get("/", getProjects);

// Get single project
router.get("/:id", getProjectById);

// Update project
router.put("/:id", updateProject);

// Delete project
router.delete("/:id", deleteProject);

module.exports = router;
