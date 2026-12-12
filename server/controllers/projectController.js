const Project = require("../models/Project");
const Task = require("../models/Task");
const { getValidationMessage } = require("../utils/validationMessage");

// 1. CREATE PROJECT

const createProject = async (req, res) => {
  try {
    const { name, description, status } = req.body;

    // 1. Check required fields
    if (
      typeof name !== "string" ||
      typeof description !== "string" ||
      !name.trim() ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Project name and description are required"
      });
    }

    // 2. Validate project status
    const allowedStatuses = [
      "planning",
      "active",
      "completed",
      "on-hold"
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status"
      });
    }

    // 3. Create project
    const project = await Project.create({
      name: name.trim(),
      description: description.trim(),
      status: status || "planning",
      owner: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project
    });

  } catch (error) {
    console.error("Create Project Error:", error.message);

    // 4. Handle database validation errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: getValidationMessage(error)
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create project"
    });
  }
};



// 2. GET ALL USER PROJECTS
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      owner: req.user.id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects
    });

  } catch (error) {
    console.error("Get Projects Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch projects"
    });
  }
};


// 3. GET SINGLE PROJECT
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    return res.status(200).json({
      success: true,
      project
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch project"
    });
  }
};


// 4. UPDATE PROJECT
const updateProject = async (req, res) => {
  try {
    const { name, description, status } = req.body;

    if (
      name === undefined &&
      description === undefined &&
      status === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update"
      });
    }

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (status !== undefined) updates.status = status;

    const project = await Project.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user.id
      },
      { $set: updates },
      {
        returnDocument: "after", // send back the updated project
        runValidators: true
      }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project
    });

  } catch (error) {
    // A bad :id in the URL is a CastError on _id
    if (error.name === "CastError" && error.path === "_id") {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    // Bad field values (wrong type, too short, invalid status...)
    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        success: false,
        message: getValidationMessage(error)
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update project"
    });
  }
};


// 5. DELETE PROJECT
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Remove the project's tasks too, so none are left orphaned
    await Task.deleteMany({ project: project._id });

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete project"
    });
  }
};


module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
};
