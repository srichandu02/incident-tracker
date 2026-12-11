import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addUpdate,
  changeStatus,
  deleteIncident,
  getIncident,
  updateIncident,
} from '../api/incidentApi.js';
import EditIncidentForm from '../components/EditIncidentForm.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusActions from '../components/StatusActions.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Timeline from '../components/Timeline.jsx';
import { isNotFoundError, timeToResolveMs } from '../utils/incident.js';
import { formatDateTime, formatDuration } from '../utils/format.js';

function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ status: 'loading', incident: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false); // any change in progress
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let current = true; // ignore responses for a previous id
    setState({ status: 'loading', incident: null, error: null });
    setEditing(false);
    setActionError('');

    getIncident(id)
      .then((incident) => {
        if (current) setState({ status: 'success', incident, error: null });
      })
      .catch((error) => {
        if (current) setState({ status: 'error', incident: null, error });
      });

    return () => {
      current = false;
    };
  }, [id, reloadKey]);

  // Runs one change at a time and replaces the incident with the server's
  // response. Errors are re-thrown so the form that started it can show them.
  const runAction = async (request) => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await request();
      setState((prev) => ({ ...prev, incident: updated }));
      return updated;
    } finally {
      setBusy(false);
    }
  };

  const handleChangeStatus = (payload) => runAction(() => changeStatus(id, payload));

  const handleSaveEdit = async (changes) => {
    await runAction(() => updateIncident(id, changes));
    setEditing(false);
  };

  const handleAddUpdate = (message) => runAction(() => addUpdate(id, message));

  const handleDelete = async () => {
    const { title } = state.incident;
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    setBusy(true);
    setActionError('');
    try {
      await deleteIncident(id);
      navigate('/', { replace: true });
    } catch (err) {
      setActionError(err.message);
      setBusy(false);
    }
  };

  if (state.status === 'loading') {
    return <p className="state-message muted">Loading incident…</p>;
  }

  if (state.status === 'error') {
    if (isNotFoundError(state.error)) {
      return (
        <section className="card empty-state">
          <h1>Incident not found</h1>
          <p>This incident doesn&apos;t exist or may have been deleted.</p>
          <Link to="/" className="btn">
            Back to Incidents
          </Link>
        </section>
      );
    }
    return (
      <section>
        <p>
          <Link to="/">← Back to Incidents</Link>
        </p>
        <div className="error state-error" role="alert">
          <span>{state.error.message}</span>
          <button type="button" className="btn btn-secondary" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      </section>
    );
  }

  const { incident } = state;
  const resolvedMs = timeToResolveMs(incident);

  return (
    <section className="incident-detail">
      <p className="back-link">
        <Link to="/">← Back to Incidents</Link>
      </p>

      {actionError && (
        <div className="error form-error" role="alert">
          {actionError}
        </div>
      )}

      {editing ? (
        <EditIncidentForm
          incident={incident}
          busy={busy}
          onSave={handleSaveEdit}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <div className="card detail-card">
            <div className="detail-header">
              <h1 className="detail-title">{incident.title}</h1>
              <div className="incident-card-badges">
                <SeverityBadge severity={incident.severity} />
                <StatusBadge status={incident.status} />
              </div>
            </div>

            <dl className="detail-meta">
              <div>
                <dt>Service</dt>
                <dd className="incident-service">{incident.service}</dd>
              </div>
              <div>
                <dt>Reported by</dt>
                <dd>{incident.reportedBy}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>
                  <time dateTime={incident.createdAt}>{formatDateTime(incident.createdAt)}</time>
                </dd>
              </div>
            </dl>

            <h2 className="detail-section-title">Description</h2>
            <p className="detail-description">{incident.description}</p>

            {incident.status === 'Resolved' && (
              <div className="resolved-block">
                <h2 className="detail-section-title">Resolution</h2>
                <p className="detail-description">{incident.rootCause}</p>
                <dl className="detail-meta">
                  <div>
                    <dt>Resolved</dt>
                    <dd>
                      <time dateTime={incident.resolvedAt}>{formatDateTime(incident.resolvedAt)}</time>
                    </dd>
                  </div>
                  {resolvedMs !== null && (
                    <div>
                      <dt>Time to resolve</dt>
                      <dd>{formatDuration(resolvedMs)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>

          <div className="detail-actions">
            <StatusActions incident={incident} busy={busy} onChangeStatus={handleChangeStatus} />
            <div className="detail-actions-secondary">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </>
      )}

      <Timeline updates={incident.updates} busy={busy} onAddUpdate={handleAddUpdate} />
    </section>
  );
}

export default IncidentDetail;
