const mongoose = require("mongoose");
const projectSchema = new mongoose.Schema(
  {
    // Project name
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      minlength: [3, "Project name must be at least 3 characters"],
      maxlength: [100, "Project name cannot exceed 100 characters"]
    },

    // Project description
    description: {
      type: String,
      required: [true, "Project description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"]
    },

    // Project status
    status: {
      type: String,
      enum: ["planning", "active", "completed", "on-hold"],
      default: "planning"
    },

    // User who created the project
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;
