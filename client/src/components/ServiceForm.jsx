import { useState } from 'react';
import { HEALTH_STATUSES } from '../constants.js';
import { ErrorBox } from './States.jsx';
import { parseError } from '../services/api.js';

// Form to add or edit a service (including its manually set health status).
export default function ServiceForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    description: initial?.description || '',
    owner: initial?.owner || '',
    healthStatus: initial?.healthStatus || 'Operational',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      return setError({ message: 'Service name must be at least 2 characters', errors: [] });
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ ...form, name: form.name.trim() });
    } catch (err) {
      setError(parseError(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <ErrorBox error={error} />

      <label className="field">
        <span>Service name *</span>
        <input value={form.name} onChange={setField('name')} maxLength={60} placeholder="e.g. Payments API" autoFocus />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea value={form.description} onChange={setField('description')} rows={3} maxLength={300} placeholder="What does this service do?" />
        <span className="counter">{form.description.length}/300</span>
      </label>

      <div className="field-row">
        <label className="field">
          <span>Owner</span>
          <input value={form.owner} onChange={setField('owner')} maxLength={60} placeholder="Team or person" />
        </label>
        <label className="field">
          <span>Health status</span>
          <select value={form.healthStatus} onChange={setField('healthStatus')}>
            {HEALTH_STATUSES.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Add service'}
        </button>
      </div>
    </form>
  );
}
