import { Link } from 'react-router-dom';
import SeverityBadge from './SeverityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatDateTime } from '../utils/format.js';

function IncidentCard({ incident }) {
  const { _id, title, service, reportedBy, createdAt, severity, status } = incident;

  return (
    <Link to={`/incidents/${_id}`} className="card incident-card">
      <div className="incident-card-header">
        <h3 className="incident-card-title">{title}</h3>
        <div className="incident-card-badges">
          <SeverityBadge severity={severity} />
          <StatusBadge status={status} />
        </div>
      </div>
      <div className="incident-card-meta">
        <span className="incident-service">{service}</span>
        <span>Reported by {reportedBy}</span>
        {createdAt && <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
      </div>
    </Link>
  );
}

export default IncidentCard;
