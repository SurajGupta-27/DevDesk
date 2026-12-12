
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useProjectsAndTasks } from "../hooks/useProjectsAndTasks";
import { getProjectProgress, isOverdue } from "../utils/taskStats";
import ProjectProgress from "../components/ProjectProgress";

function Dashboard() {
  const { user } = useAuth();

  // 2 requests in total: all projects + all tasks (GET /api/tasks)
  const { projects, tasks, loading, error, reload } = useProjectsAndTasks();

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "in-progress"
  ).length;

  const overdueTasks = tasks.filter(isOverdue).length;

  return (
    <div className="dashboard-container">
      <div className="dashboard-content">
        <h1>Welcome, {user?.name}!</h1>
        <p>Manage your projects and tasks in one place.</p>

        {loading ? (
          <p>Loading dashboard data...</p>
        ) : error ? (
          <div className="error-message load-error">
            <span>{error}</span>
            <button className="secondary-btn" onClick={reload}>
              Try again
            </button>
          </div>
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

              <div className="dashboard-card">
                <h3>In Progress</h3>
                <h2>{inProgressTasks}</h2>
                <p>Being worked on</p>
              </div>

              <div className={`dashboard-card ${overdueTasks > 0 ? "overdue" : ""}`}>
                <h3>Overdue</h3>
                <h2>{overdueTasks}</h2>
                <p>Past due, not completed</p>
              </div>
            </div>

            <section className="recent-projects">
              <h2>Recent Projects</h2>

              {projects.length === 0 ? (
                <p>
                  No projects yet. <Link to="/projects">Create your first one</Link>.
                </p>
              ) : (
                projects.slice(0, 5).map((project) => (
                  <div className="project-item" key={project._id}>
                    <div className="project-item-info">
                      <h3>{project.name}</h3>
                      <p>{project.description}</p>
                      <ProjectProgress {...getProjectProgress(tasks, project._id)} />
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
      </div>
    </div>
  );
}

export default Dashboard;
