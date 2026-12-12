import { useEffect, useState } from "react";
import { Link } from "react-router-dom";    
import API from "../services/api";

function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "planning"
  });

  // Fetch all projects
  const fetchProjects = async () => {
    try {
      setLoading(true);
      const response = await API.get("/projects");
      setProjects(response.data.projects || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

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
      await fetchProjects();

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

  // Delete project
  const handleDelete = async (projectId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/projects/${projectId}`);
      setSuccess("Project deleted successfully!");
      await fetchProjects();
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
        <p>Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="empty-projects">
          <h2>No projects yet</h2>
          <p>Create your first project to get started.</p>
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
                onClick={() => handleDelete(project._id)}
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
