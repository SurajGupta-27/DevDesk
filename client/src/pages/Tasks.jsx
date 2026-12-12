
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";

function Tasks() {
  const { projectId } = useParams();

  const [tasks, setTasks] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    dueDate: ""
  });

  // Fetch project and its tasks
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const [projectResponse, taskResponse] = await Promise.all([
        API.get("/projects/" + projectId),
        API.get("/tasks/" + projectId)
      ]);

      setProject(projectResponse.data.project);
      setTasks(taskResponse.data.tasks || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [projectId]);

  // Handle form inputs
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Create or update task
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...formData,
        dueDate: formData.dueDate || null
      };

      if (editingId) {
        await API.put(
          `/tasks/${projectId}/${editingId}`,
          payload
        );
        setSuccess("Task updated successfully!");
      } else {
        await API.post(`/tasks/${projectId}`, payload);
        setSuccess("Task created successfully!");
      }

      setFormData({
        title: "",
        description: "",
        status: "todo",
        priority: "medium",
        dueDate: ""
      });

      setEditingId(null);
      setShowForm(false);
      await fetchTasks();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save task."
      );
    }
  };

  // Edit task
  const handleEdit = (task) => {
    setFormData({
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : ""
    });

    setEditingId(task._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Delete task
  const handleDelete = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/tasks/${projectId}/${taskId}`);
      setSuccess("Task deleted successfully!");
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete task."
      );
    }
  };

  // Reset form
  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: ""
    });
    setError("");
  };

  if (loading) {
    return <div className="tasks-page">Loading tasks...</div>;
  }

  return (
    <div className="tasks-page">
      <div className="tasks-heading">
        <div>
          <Link to="/projects" className="back-link">
            ← Back to Projects
          </Link>

          <h1>{project?.name || "Project Tasks"}</h1>
          <p>Manage and track your project tasks.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setFormData({
              title: "",
              description: "",
              status: "todo",
              priority: "medium",
              dueDate: ""
            });
            setError("");
            setSuccess("");
          }}
        >
          + New Task
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {showForm && (
        <div className="task-form-card">
          <h2>{editingId ? "Edit Task" : "Create New Task"}</h2>

          <form onSubmit={handleSubmit}>
            <label>Task Title</label>
            <input
              type="text"
              name="title"
              placeholder="Enter task title"
              value={formData.title}
              onChange={handleChange}
              minLength={3}
              maxLength={100}
              required
            />

            <label>Description</label>
            <textarea
              name="description"
              placeholder="Describe the task"
              value={formData.description}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
            />

            <label>Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            <label>Priority</label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            <label>Due Date</label>
            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
            />

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                {editingId ? "Update Task" : "Create Task"}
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

      {tasks.length === 0 ? (
        <div className="empty-projects">
          <h2>No tasks yet</h2>
          <p>Create your first task for this project.</p>
        </div>
      ) : (
        <div className="tasks-grid">
          {tasks.map((task) => (
            <div className="task-card" key={task._id}>
              <div className="task-card-top">
                <h3>{task.title}</h3>
                <span className={`priority ${task.priority}`}>
                  {task.priority}
                </span>
              </div>

              <p>{task.description || "No description provided."}</p>

              <div className="task-details">
                <span className={`task-status ${task.status}`}>
                  {task.status}
                </span>

                <span>
                  Due:{" "}
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : "Not set"}
                </span>
              </div>

              <div className="task-actions">
                <button
                  className="edit-btn"
                  onClick={() => handleEdit(task)}
                >
                  Edit
                </button>

                <button
                  className="delete-btn"
                  onClick={() => handleDelete(task._id)}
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

export default Tasks;
