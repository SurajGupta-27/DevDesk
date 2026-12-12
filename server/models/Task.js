const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    // Task title
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: 3,
      maxlength: 100
    },

    // Task description
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    // Task status
    status: {
      type: String,
      enum: ["todo", "in-progress", "completed"],
      default: "todo"
    },

    // Task priority
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },

    // Related project
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true
    },

    // User who created the task
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Optional task deadline
    dueDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
