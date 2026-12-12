import { useEffect, useRef, useState } from 'react';
import CharCount from './CharCount.jsx';
import { getNextStatuses, getTransitionLabel } from '../utils/incident.js';
import { LIMITS, toStatusPayload, validateStatusChange } from '../utils/validation.js';

const FIRST_BUTTON = Symbol('first status button');

// Buttons for the allowed next statuses. Each opens a small form with an
// optional message; resolving also requires a root cause.
// `onChangeStatus(payload)` returns a promise that rejects with a readable Error.
// `onFocusFallback()` is called when focus should return here but no status
// button is left to receive it.
function StatusActions({ incident, busy, onChangeStatus, onFocusFallback }) {
  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');

  const nextStatuses = getNextStatuses(incident.status);
  const buttonRefs = useRef({});
  // Where focus goes once the form has closed and the buttons are back:
  // a status (the button that opened the form) or FIRST_BUTTON.
  const pendingFocus = useRef(null);

  // If the incident moved on while the form was open (e.g. someone else changed
  // it and the page reloaded it after a failed change), the form's move is no
  // longer allowed: close it and keep the server's error above the buttons.
  const targetStillAllowed = target === null || nextStatuses.includes(target);
  useEffect(() => {
    if (!targetStillAllowed) {
      pendingFocus.current = FIRST_BUTTON;
      setTarget(null);
    }
  }, [targetStillAllowed]);

  // Runs after every render; acts only when a focus move is pending and the
  // buttons are showing.
  useEffect(() => {
    if (target !== null || pendingFocus.current === null) return;
    const wanted = pendingFocus.current;
    pendingFocus.current = null;
    const button =
      (wanted !== FIRST_BUTTON && buttonRefs.current[wanted]) ||
      nextStatuses.map((status) => buttonRefs.current[status]).find(Boolean);
    if (button) button.focus();
    else onFocusFallback?.();
  });

  if (nextStatuses.length === 0) return null;

  const open = (status) => {
    setTarget(status);
    setMessage('');
    setRootCause('');
    setSubmitted(false);
    setServerError('');
  };

  // Cancel: back to the button that opened the form.
  const close = () => {
    pendingFocus.current = target;
    setTarget(null);
  };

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
      // Success: the opener button is gone (the status moved on), so focus the
      // first new status button, or the fallback if there is none.
      pendingFocus.current = FIRST_BUTTON;
      setTarget(null);
    } catch (err) {
      setServerError(err.message);
    }
  };

  if (!target) {
    return (
      <div className="status-actions">
        {serverError && (
          <div className="error form-error status-actions-error" role="alert">
            {serverError}
          </div>
        )}
        {nextStatuses.map((status) => (
          <button
            key={status}
            ref={(el) => {
              buttonRefs.current[status] = el;
            }}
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
