import { useEffect, useRef, useState } from 'react';
import CharCount from './CharCount.jsx';
import { SERVICES, SEVERITIES, SEVERITY_LABELS } from '../utils/constants.js';
import { EDIT_FIELDS, LIMITS, toEditPayload, validateIncident } from '../utils/validation.js';

// Edits title, description, service and severity with the create form's rules.
// `onSave(changes)` returns a promise that rejects with a readable Error.
function EditIncidentForm({ incident, busy, onSave, onCancel }) {
  const [values, setValues] = useState({
    title: incident.title || '',
    description: incident.description || '',
    service: incident.service || '',
    severity: incident.severity || '',
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const fieldRefs = useRef({});

  // Opening the form replaces the Edit button, so put the cursor in Title.
  useEffect(() => {
    fieldRefs.current.title?.focus();
  }, []);

  const errors = validateIncident(values, EDIT_FIELDS);
  const visibleError = (field) => (touched[field] || submitted ? errors[field] : undefined);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setServerError('');

    const firstInvalid = EDIT_FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    const changes = toEditPayload(incident, values);
    if (Object.keys(changes).length === 0) {
      onCancel(); // nothing changed
      return;
    }

    try {
      await onSave(changes);
    } catch (err) {
      setServerError(err.message);
    }
  };

  const fieldProps = (field, extraDescribedBy) => {
    const error = visibleError(field);
    const describedBy = [error && `edit-${field}-error`, extraDescribedBy].filter(Boolean).join(' ');
    return {
      id: `edit-${field}`,
      name: field,
      value: values[field],
      onChange: handleChange,
      onBlur: handleBlur,
      ref: (el) => {
        fieldRefs.current[field] = el;
      },
      className: error ? 'invalid' : undefined,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': describedBy || undefined,
    };
  };

  const fieldError = (field) => {
    const error = visibleError(field);
    return error ? (
      <span id={`edit-${field}-error`} className="field-error">
        {error}
      </span>
    ) : null;
  };

  return (
    <form className="card inline-form" onSubmit={handleSubmit} noValidate>
      <h3>Edit incident</h3>

      {serverError && (
        <div className="error form-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="form-group">
        <div className="label-row">
          <label htmlFor="edit-title">Title</label>
          <CharCount id="edit-title-count" length={values.title.length} max={LIMITS.titleMax} />
        </div>
        <input type="text" maxLength={LIMITS.titleMax} {...fieldProps('title', 'edit-title-count')} />
        {fieldError('title')}
      </div>

      <div className="form-group">
        <div className="label-row">
          <label htmlFor="edit-description">Description</label>
          <CharCount
            id="edit-description-count"
            length={values.description.length}
            max={LIMITS.descriptionMax}
          />
        </div>
        <textarea
          rows={5}
          maxLength={LIMITS.descriptionMax}
          {...fieldProps('description', 'edit-description-count')}
        />
        {fieldError('description')}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="edit-service">Service</label>
          <select {...fieldProps('service')}>
            <option value="">Select a service</option>
            {SERVICES.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
          {fieldError('service')}
        </div>

        <div className="form-group">
          <label htmlFor="edit-severity">Severity</label>
          <select {...fieldProps('severity')}>
            <option value="">Select a severity</option>
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {SEVERITY_LABELS[severity]}
              </option>
            ))}
          </select>
          {fieldError('severity')}
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

export default EditIncidentForm;
