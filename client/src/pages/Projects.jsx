import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { useProjectsAndTasks } from "../hooks/useProjectsAndTasks";
import { useTimedMessage } from "../hooks/useTimedMessage";
import { getProjectProgress } from "../utils/taskStats";
import ProjectProgress from "../components/ProjectProgress";

function Projects() {
  // Projects + all tasks (for progress bars). loadError = the page failed to load.
  const {
    projects,
    tasks,
    loading,
    error: loadError,
    reload
  } = useProjectsAndTasks();

  // error = a create/update/delete failed; success clears itself after 3s
  const [error, setError] = useState("");
  const [success, setSuccess] = useTimedMessage();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "planning"
  });

  // Handle form inputs
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Create or update project
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        await API.put(`/projects/${editingId}`, formData);
        setSuccess("Project updated successfully!");
      } else {
        await API.post("/projects", formData);
        setSuccess("Project created successfully!");
      }

      setFormData({
        name: "",
        description: "",
        status: "planning"
      });

      setEditingId(null);
      setShowForm(false);
      reload();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save project."
      );
    }
  };

  // Edit project
  const handleEdit = (project) => {
    setFormData({
      name: project.name,
      description: project.description,
      status: project.status
    });

    setEditingId(project._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Delete project (the server also deletes its tasks)
  const handleDelete = async (project) => {
    const { total } = getProjectProgress(tasks, project._id);

    const confirmed = window.confirm(
      total > 0
        ? `Delete "${project.name}"? Its ${total} task(s) will be deleted too.`
        : `Delete "${project.name}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await API.delete(`/projects/${project._id}`);
      setSuccess("Project deleted successfully!");
      reload();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete project."
      );
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      name: "",
      description: "",
      status: "planning"
    });
    setError("");
  };

  return (
    <div className="projects-page">
      <div className="projects-heading">
        <div>
          <h1>My Projects</h1>
          <p>Create and manage your development projects.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setFormData({
              name: "",
              description: "",
              status: "planning"
            });
            setError("");
            setSuccess("");
          }}
        >
          + New Project
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {showForm && (
        <div className="project-form-card">
          <h2>{editingId ? "Edit Project" : "Create New Project"}</h2>

          <form onSubmit={handleSubmit}>
            <label>Project Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter project name"
              value={formData.name}
              onChange={handleChange}
              minLength={3}
              maxLength={100}
              required
            />

            <label>Description</label>
            <textarea
              name="description"
              placeholder="Describe your project"
              value={formData.description}
              onChange={handleChange}
              maxLength={1000}
              required
              rows={4}
            />

            <label>Project Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
            >
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="on-hold">On Hold</option>
            </select>

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                {editingId ? "Update Project" : "Create Project"}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p className="loading-text">Loading projects...</p>
      ) : loadError ? (
        <div className="error-message load-error">
          <span>{loadError}</span>
          <button className="secondary-btn" onClick={reload}>
            Try again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-projects">
          <h2>No projects yet</h2>
          <p>Create your first one with the "+ New Project" button.</p>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div className="project-card" key={project._id}>
              <div className="project-card-top">
                <h3>{project.name}</h3>
                <span className={`status ${project.status}`}>
                  {project.status}
                </span>
              </div>

              <p>{project.description}</p>

              <ProjectProgress {...getProjectProgress(tasks, project._id)} />

            <div className="project-actions">
            <Link
                to={`/projects/${project._id}/tasks`}
                className="view-tasks-btn"
            >
                View Tasks
            </Link>

            <button
                className="edit-btn"
                onClick={() => handleEdit(project)}
            >
                Edit
            </button>

            <button
                className="delete-btn"
                onClick={() => handleDelete(project)}
            >
                Delete
            </button>
            </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Projects;
