const Task = require("../models/Task");
const Project = require("../models/Project");
const mongoose = require("mongoose");
const { getValidationMessage } = require("../utils/validationMessage");




const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;
    const { projectId } = req.params;

    // 1. Validate project ID
    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    // 2. Validate task title
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required"
      });
    }

    // 3. Validate description (optional; may be empty, must be a string)
    if (description !== undefined && typeof description !== "string") {
      return res.status(400).json({
        success: false,
        message: "Description must be a string"
      });
    }

    // 4. Validate status
    const allowedStatuses = ["todo", "in-progress", "completed"];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status"
      });
    }

    // 5. Validate priority
    const allowedPriorities = ["low", "medium", "high"];

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority"
      });
    }

    // 6. Validate due date
    if (dueDate !== undefined && dueDate !== null) {
      const parsedDate = new Date(dueDate);

      if (
        typeof dueDate !== "string" ||
        !dueDate.trim() ||
        Number.isNaN(parsedDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date"
        });
      }
    }

    // 7. Check project ownership
    const project = await Project.findOne({
      _id: projectId,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // 8. Create task
    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || "",
      status: status || "todo",
      priority: priority || "medium",
      dueDate: dueDate || null,
      project: project._id,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      task
    });

  } catch (error) {
    console.error("Create Task Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: getValidationMessage(error)
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create task"
    });
  }
};



const getTasks = async (req, res) => {
  try {
    const { projectId } = req.params;

    // 1. Validate project ID
    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    // 2. Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // 3. Fetch tasks belonging to this project
    const tasks = await Task.find({
      project: project._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get Tasks Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks"
    });
  }
};


// Get every task from every project the logged-in user owns.
// Used by Dashboard and Projects for counts and progress, so they
// need 1 request instead of 1 per project.
const getAllTasks = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user.id }).select("_id");

    const tasks = await Task.find({
      project: { $in: projects.map((project) => project._id) }
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get All Tasks Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks"
    });
  }
};


const getTaskById = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or task ID"
      });
    }

    // Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Find task inside this project
    const task = await Task.findOne({
      _id: taskId,
      project: project._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    return res.status(200).json({
      success: true,
      task
    });

  } catch (error) {
    console.error("Get Task Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch task"
    });
  }
};


const updateTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or task ID"
      });
    }

    // Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Only allow these fields to be updated
    const allowedFields = [
      "title",
      "description",
      "status",
      "priority",
      "dueDate"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update"
      });
    }

    // Update only a task belonging to this project
    const task = await Task.findOneAndUpdate(
      {
        _id: taskId,
        project: project._id
      },
      { $set: updates },
      {
        returnDocument: "after", // send back the updated task
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task
    });

  } catch (error) {
    console.error("Update Task Error:", error.message);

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
      message: "Failed to update task"
    });
  }
};


const deleteTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or task ID"
      });
    }

    // Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Delete task only from this project
    const task = await Task.findOneAndDelete({
      _id: taskId,
      project: project._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully"
    });

  } catch (error) {
    console.error("Delete Task Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete task"
    });
  }
};

module.exports = {
  createTask,
  getTasks,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask
};