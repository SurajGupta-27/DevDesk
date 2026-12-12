// "X of Y tasks done" with a progress bar.
function ProjectProgress({ done, total }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="progress">
      <div className="progress-label">
        <span>
          {done} of {total} tasks done
        </span>
        <span>{percent}%</span>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default ProjectProgress;
