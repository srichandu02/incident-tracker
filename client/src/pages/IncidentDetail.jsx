import { useEffect, useRef, useState } from 'react';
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
import useDocumentTitle from '../hooks/useDocumentTitle.js';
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

  const titleRef = useRef(null);
  const editButtonRef = useRef(null);
  const restoreEditFocus = useRef(false);

  const notFound = state.status === 'error' && isNotFoundError(state.error);
  useDocumentTitle(
    state.status === 'success' ? state.incident.title : notFound ? 'Incident not found' : 'Incident'
  );

  // Closing the edit form brings the Edit button back; return focus to it.
  useEffect(() => {
    if (!editing && restoreEditFocus.current) {
      restoreEditFocus.current = false;
      editButtonRef.current?.focus();
    }
  }, [editing]);

  const closeEdit = () => {
    restoreEditFocus.current = true;
    setEditing(false);
  };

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

  // After a failed status change the incident on screen may be stale (e.g.
  // someone else already moved it), so reload it quietly before handing the
  // error back to the form.
  const reloadQuietly = async () => {
    setBusy(true);
    try {
      const fresh = await getIncident(id);
      setState((prev) => ({ ...prev, incident: fresh }));
    } catch (err) {
      if (isNotFoundError(err)) setState({ status: 'error', incident: null, error: err });
      // Any other failure: keep what is on screen; the original error is shown.
    } finally {
      setBusy(false);
    }
  };

  const handleChangeStatus = async (payload) => {
    try {
      return await runAction(() => changeStatus(id, payload));
    } catch (err) {
      await reloadQuietly();
      throw err;
    }
  };

  const handleSaveEdit = async (changes) => {
    await runAction(() => updateIncident(id, changes));
    closeEdit();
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
    if (notFound) {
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
          onCancel={closeEdit}
        />
      ) : (
        <>
          <div className="card detail-card">
            <div className="detail-header">
              <h1 className="detail-title" ref={titleRef} tabIndex={-1}>
                {incident.title}
              </h1>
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
            <StatusActions
              incident={incident}
              busy={busy}
              onChangeStatus={handleChangeStatus}
              onFocusFallback={() => titleRef.current?.focus()}
            />
            <div className="detail-actions-secondary">
              <button
                ref={editButtonRef}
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
