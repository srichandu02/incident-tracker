import { useParams } from 'react-router-dom';

function IncidentDetail() {
  const { id } = useParams();

  return (
    <section>
      <h1>Incident Details</h1>
      <p className="muted">
        Details, status changes and the timeline for incident <code>{id}</code> will appear here.
      </p>
    </section>
  );
}

export default IncidentDetail;
