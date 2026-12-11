import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createIncident } from '../api/incidentApi.js';
import { SERVICES, SEVERITIES, SEVERITY_LABELS } from '../utils/constants.js';
import { INCIDENT_FIELDS, LIMITS, toIncidentPayload, validateIncident } from '../utils/validation.js';

const INITIAL_VALUES = { title: '', description: '', service: '', severity: '', reportedBy: '' };

function CharCount({ id, length, max }) {
  const nearLimit = length >= max * 0.9;
  return (
    <span id={id} className={nearLimit ? 'char-count near-limit' : 'char-count'}>
      {length}/{max}
    </span>
  );
}

function CreateIncident() {
  const navigate = useNavigate();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const fieldRefs = useRef({});

  const errors = validateIncident(values);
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
    if (saving) return;
    setSubmitted(true);
    setServerError('');

    const firstInvalid = INCIDENT_FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setSaving(true);
    try {
      const created = await createIncident(toIncidentPayload(values));
      navigate(`/incidents/${created._id}`);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  };

  // Shared props for every field: value, handlers, ref and accessibility wiring.
  const fieldProps = (field, extraDescribedBy) => {
    const error = visibleError(field);
    const describedBy = [error && `${field}-error`, extraDescribedBy].filter(Boolean).join(' ');
    return {
      id: field,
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
      <span id={`${field}-error`} className="field-error">
        {error}
      </span>
    ) : null;
  };

  return (
    <section className="form-page">
      <h1>Report Incident</h1>

      <form className="card incident-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className="error form-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="title">Title</label>
            <CharCount id="title-count" length={values.title.length} max={LIMITS.titleMax} />
          </div>
          <input
            type="text"
            maxLength={LIMITS.titleMax}
            placeholder="Short summary of the problem"
            {...fieldProps('title', 'title-count')}
          />
          {fieldError('title')}
        </div>

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="description">Description</label>
            <CharCount
              id="description-count"
              length={values.description.length}
              max={LIMITS.descriptionMax}
            />
          </div>
          <textarea
            rows={5}
            maxLength={LIMITS.descriptionMax}
            placeholder="What is happening, who is affected, since when?"
            {...fieldProps('description', 'description-count')}
          />
          {fieldError('description')}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="service">Service</label>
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
            <label htmlFor="severity">Severity</label>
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

        <div className="form-group">
          <label htmlFor="reportedBy">Reported by</label>
          <input
            type="text"
            maxLength={LIMITS.reportedByMax}
            placeholder="Your name"
            {...fieldProps('reportedBy')}
          />
          {fieldError('reportedBy')}
        </div>

        <div className="form-actions">
          <Link to="/" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Savingâ€¦' : 'Report Incident'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreateIncident;
