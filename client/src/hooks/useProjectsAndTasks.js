import { useCallback, useEffect, useState } from "react";
import API from "../services/api";

// Loads the user's projects and all their tasks in 2 requests.
// Used by Dashboard and Projects. Call reload() after a change.
export function useProjectsAndTasks() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // If the page unmounts (or reloads again) before the requests
    // finish, ignore their late results instead of setting old state.
    let ignore = false;

    const load = async () => {
      try {
        const [projectResponse, taskResponse] = await Promise.all([
          API.get("/projects"),
          API.get("/tasks")
        ]);

        if (ignore) return;

        setProjects(projectResponse.data.projects || []);
        setTasks(taskResponse.data.tasks || []);
        setError("");
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to load your projects. Please try again."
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
  }, [reloadKey]);

  // Changing reloadKey re-runs the effect above.
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { projects, tasks, loading, error, reload };
}
