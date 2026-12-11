function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{status}</span>;
}

export default StatusBadge;
