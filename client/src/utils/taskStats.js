// Today's date as "YYYY-MM-DD" in the user's own timezone.
const todayString = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// A task is overdue when its due date is before today and it isn't
// completed. A task due today is not overdue yet.
// dueDate comes from the API as "2026-12-20T00:00:00.000Z"; its first
// 10 characters are the day the user picked, so we compare those.
export const isOverdue = (task) =>
  Boolean(task.dueDate) &&
  task.status !== "completed" &&
  task.dueDate.slice(0, 10) < todayString();

// How many of a project's tasks are completed, out of how many.
export const getProjectProgress = (tasks, projectId) => {
  const projectTasks = tasks.filter((task) => task.project === projectId);

  return {
    done: projectTasks.filter((task) => task.status === "completed").length,
    total: projectTasks.length
  };
};
