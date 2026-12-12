import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="auth-container">
      <div className="auth-card not-found">
        <h1>Page not found</h1>
        <p className="auth-subtitle">
          The page you are looking for doesn't exist.
        </p>
        <Link to="/dashboard" className="primary-btn">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
