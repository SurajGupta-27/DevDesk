
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";
import { useTimedMessage } from "../hooks/useTimedMessage";
import { isOverdue } from "../utils/taskStats";

function Tasks() {
  const { projectId } = useParams();

  const [tasks, setTasks] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(""); // the page failed to load
  const [error, setError] = useState(""); // a create/update/delete failed
  const [success, setSuccess] = useTimedMessage(); // clears itself after 3s
  const [reloadKey, setReloadKey] = useState(0);

  // Search, filters and sort (all done here in the browser)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    dueDate: ""
  });

  // Fetch the project and its tasks. Runs on first load, when the
  // projectId changes, and when reload() bumps reloadKey.
  useEffect(() => {
    let ignore = false; // skip late results if the page has moved on

    const load = async () => {
      try {
        const [projectResponse, taskResponse] = await Promise.all([
          API.get("/projects/" + projectId),
          API.get("/tasks/" + projectId)
        ]);

        if (ignore) return;

        setProject(projectResponse.data.project);
        setTasks(taskResponse.data.tasks || []);
        setLoadError("");
      } catch (err) {
        if (!ignore) {
          setLoadError(
            err.response?.data?.message || "Unable to load tasks."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();

    return () => {
      ignore = true;
    };
  }, [projectId, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  // Apply search + filters, then sort. Tasks without a due date go last.
  const searchText = search.trim().toLowerCase();

  const visibleTasks = tasks
    .filter((task) => task.title.toLowerCase().includes(searchText))
    .filter((task) => statusFilter === "all" || task.status === statusFilter)
    .filter(
      (task) => priorityFilter === "all" || task.priority === priorityFilter
    );

  if (sortOrder !== "newest") {
    visibleTasks.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      const difference = new Date(a.dueDate) - new Date(b.dueDate);
      return sortOrder === "due-asc" ? difference : -difference;
    });
  }

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setSortOrder("newest");
  };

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
      reload();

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

    setError("");

    try {
      await API.delete(`/tasks/${projectId}/${taskId}`);
      setSuccess("Task deleted successfully!");
      reload();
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
    return (
      <div className="tasks-page">
        <p className="loading-text">Loading tasks...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="tasks-page">
        <Link to="/projects" className="back-link">
          ← Back to Projects
        </Link>

        <div className="error-message load-error">
          <span>{loadError}</span>
          <button className="secondary-btn" onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    );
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

      {tasks.length > 0 && (
        <div className="task-filters">
          <input
            type="search"
            placeholder="Search tasks by title"
            aria-label="Search tasks by title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <select
            aria-label="Sort tasks"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="due-asc">Due date: soonest first</option>
            <option value="due-desc">Due date: latest first</option>
          </select>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="empty-projects">
          <h2>No tasks yet</h2>
          <p>Create your first task for this project.</p>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="empty-projects">
          <h2>No tasks match your filters</h2>
          <p>Try a different search, or clear the filters.</p>
          <button className="secondary-btn clear-filters-btn" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="tasks-grid">
          {visibleTasks.map((task) => (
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

                {isOverdue(task) && (
                  <span className="overdue-badge">Overdue</span>
                )}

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
