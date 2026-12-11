import { useState } from 'react';
import CharCount from './CharCount.jsx';
import { getNextStatuses, getTransitionLabel } from '../utils/incident.js';
import { LIMITS, toStatusPayload, validateStatusChange } from '../utils/validation.js';

// Buttons for the allowed next statuses. Each opens a small form with an
// optional message; resolving also requires a root cause.
// `onChangeStatus(payload)` returns a promise that rejects with a readable Error.
function StatusActions({ incident, busy, onChangeStatus }) {
  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');

  const nextStatuses = getNextStatuses(incident.status);
  if (nextStatuses.length === 0) return null;

  const open = (status) => {
    setTarget(status);
    setMessage('');
    setRootCause('');
    setSubmitted(false);
    setServerError('');
  };

  const close = () => setTarget(null);

  const values = { status: target, message, rootCause };
  const errors = target ? validateStatusChange(values) : {};
  const showError = (field) => (submitted ? errors[field] : undefined);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setServerError('');
    if (Object.keys(errors).length > 0) return;

    try {
      await onChangeStatus(toStatusPayload(values));
      close();
    } catch (err) {
      setServerError(err.message);
    }
  };

  if (!target) {
    return (
      <div className="status-actions">
        {nextStatuses.map((status) => (
          <button
            key={status}
            type="button"
            className={status === 'Resolved' ? 'btn btn-success' : 'btn'}
            disabled={busy}
            onClick={() => open(status)}
          >
            {getTransitionLabel(incident.status, status)}
          </button>
        ))}
      </div>
    );
  }

  const resolving = target === 'Resolved';
  const messageError = showError('message');
  const rootCauseError = showError('rootCause');

  return (
    <form className="card inline-form" onSubmit={handleSubmit} noValidate>
      <h3>
        {getTransitionLabel(incident.status, target)}
        <span className="muted inline-form-subtitle">
          {' '}
          {incident.status} → {target}
        </span>
      </h3>

      {serverError && (
        <div className="error form-error" role="alert">
          {serverError}
        </div>
      )}

      {resolving && (
        <div className="form-group">
          <div className="label-row">
            <label htmlFor="status-root-cause">Root cause</label>
            <CharCount id="status-root-cause-count" length={rootCause.length} max={LIMITS.rootCauseMax} />
          </div>
          <textarea
            id="status-root-cause"
            rows={3}
            maxLength={LIMITS.rootCauseMax}
            placeholder="What caused this incident?"
            value={rootCause}
            onChange={(e) => setRootCause(e.target.value)}
            className={rootCauseError ? 'invalid' : undefined}
            aria-invalid={rootCauseError ? 'true' : undefined}
            aria-describedby={rootCauseError ? 'status-root-cause-error' : 'status-root-cause-count'}
            autoFocus
          />
          {rootCauseError && (
            <span id="status-root-cause-error" className="field-error">
              {rootCauseError}
            </span>
          )}
        </div>
      )}

      <div className="form-group">
        <div className="label-row">
          <label htmlFor="status-message">
            Message <span className="muted">(optional)</span>
          </label>
          <CharCount id="status-message-count" length={message.length} max={LIMITS.messageMax} />
        </div>
        <textarea
          id="status-message"
          rows={2}
          maxLength={LIMITS.messageMax}
          placeholder={`Defaults to "Status changed to ${target}"`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={messageError ? 'invalid' : undefined}
          aria-invalid={messageError ? 'true' : undefined}
          aria-describedby={messageError ? 'status-message-error' : 'status-message-count'}
          autoFocus={!resolving}
        />
        {messageError && (
          <span id="status-message-error" className="field-error">
            {messageError}
          </span>
        )}
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className={resolving ? 'btn btn-success' : 'btn'} disabled={busy}>
          {busy ? 'Saving…' : getTransitionLabel(incident.status, target)}
        </button>
      </div>
    </form>
  );
}

export default StatusActions;
