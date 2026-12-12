
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        // Fetch all projects belonging to the logged-in user
        const projectResponse = await API.get("/projects");
        const projectList = projectResponse.data.projects || [];

        setProjects(projectList);

        // Fetch tasks for each project
        const taskResponses = await Promise.all(
          projectList.map((project) =>
            API.get(`/tasks/${project._id}`)
          )
        );

        const allTasks = taskResponses.flatMap(
          (response) => response.data.tasks || []
        );

        setTasks(allTasks);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h2>DevDesk</h2>

        <button onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="dashboard-content">
        <h1>Welcome, {user?.name}!</h1>
        <p>Manage your projects and tasks in one place.</p>

        {loading ? (
          <p>Loading dashboard data...</p>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : (
          <>
            <div className="dashboard-cards">
              <div className="dashboard-card">
                <h3>My Projects</h3>
                <h2>{projects.length}</h2>
                <p>Total projects created</p>
              </div>

              <div className="dashboard-card">
                <h3>My Tasks</h3>
                <h2>{tasks.length}</h2>
                <p>Total tasks created</p>
              </div>

              <div className="dashboard-card">
                <h3>Completed Tasks</h3>
                <h2>{completedTasks}</h2>
                <p>Successfully completed</p>
              </div>
            </div>

            <section className="recent-projects">
              <h2>Recent Projects</h2>

              {projects.length === 0 ? (
                <p>No projects found. Create your first project!</p>
              ) : (
                projects.slice(0, 5).map((project) => (
                  <div className="project-item" key={project._id}>
                    <div>
                      <h3>{project.name}</h3>
                      <p>{project.description}</p>
                    </div>

                    <span className={`status ${project.status}`}>
                      {project.status}
                    </span>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
