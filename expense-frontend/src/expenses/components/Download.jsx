export function Download({
  id = "downloadReportBtn",
  className = "btn btn-success btn-sm reports-download-btn",
  title = "Download expenses & income report",
  label = "Download",
  hidden = false,
  onClick,
}) {
  if (hidden) return null;

  return (
    <button
      type="button"
      id={id}
      className={className}
      title={title}
      onClick={onClick}
    >
      <i className="bi bi-download" />
      <span>{label}</span>
    </button>
  );
}
