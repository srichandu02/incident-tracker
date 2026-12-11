import { useState } from 'react';
import CharCount from './CharCount.jsx';
import StatusBadge from './StatusBadge.jsx';
import { sortUpdatesNewestFirst } from '../utils/incident.js';
import { formatDateTime } from '../utils/format.js';
import { LIMITS, validateUpdateMessage } from '../utils/validation.js';

// The incident's updates, newest first, with an "Add update" form on top.
// `onAddUpdate(message)` returns a promise that rejects with a readable Error.
function Timeline({ updates, busy, onAddUpdate }) {
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');

  const validationError = validateUpdateMessage(message);
  const shownError = submitted ? validationError : '';
  const sorted = sortUpdatesNewestFirst(updates);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setServerError('');
    if (validationError) return;

    try {
      await onAddUpdate(message.trim());
      setMessage('');
      setSubmitted(false);
    } catch (err) {
      setServerError(err.message);
    }
  };

  return (
    <section className="timeline-section">
      <h2>Timeline</h2>

      <form className="card add-update-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <div className="label-row">
            <label htmlFor="update-message">Add update</label>
            <CharCount id="update-message-count" length={message.length} max={LIMITS.messageMax} />
          </div>
          <textarea
            id="update-message"
            rows={2}
            maxLength={LIMITS.messageMax}
            placeholder="What's the latest?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={shownError ? 'invalid' : undefined}
            aria-invalid={shownError ? 'true' : undefined}
            aria-describedby={shownError ? 'update-message-error' : 'update-message-count'}
          />
          {shownError && (
            <span id="update-message-error" className="field-error">
              {shownError}
            </span>
          )}
          {serverError && (
            <span className="field-error" role="alert">
              {serverError}
            </span>
          )}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Saving…' : 'Add update'}
          </button>
        </div>
      </form>

      {sorted.length === 0 ? (
        <p className="muted">No updates yet.</p>
      ) : (
        <ol className="timeline">
          {sorted.map((update, index) => (
            <li key={update._id || index} className="timeline-item">
              <div className="timeline-item-header">
                {update.status && <StatusBadge status={update.status} />}
                {update.createdAt && (
                  <time className="muted" dateTime={update.createdAt}>
                    {formatDateTime(update.createdAt)}
                  </time>
                )}
              </div>
              <p className="timeline-message">{update.message}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default Timeline;
