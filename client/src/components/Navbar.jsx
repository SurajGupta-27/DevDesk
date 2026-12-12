import { NavLink, useNavigate } from "react-router-dom";
import { FolderKanban, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // NavLink passes { isActive } so we can highlight the current page.
  // "/projects" also stays active on /projects/:projectId/tasks.
  const linkClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  return (
    <header className="navbar">
      <NavLink to="/dashboard" className="navbar-brand">
        DevDesk
      </NavLink>

      <nav className="navbar-links">
        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>

        <NavLink to="/projects" className={linkClass}>
          <FolderKanban size={18} />
          Projects
        </NavLink>
      </nav>

      <div className="navbar-user">
        <span className="navbar-username" title={user?.name}>
          <UserRound size={18} />
          <span className="navbar-username-text">{user?.name}</span>
        </span>

        <button
          className="logout-btn"
          onClick={handleLogout}
          aria-label="Logout"
        >
          <LogOut size={18} />
          <span className="logout-text">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Navbar;
