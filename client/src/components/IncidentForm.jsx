import { useState } from 'react';
import { SEVERITIES, STATUSES } from '../constants.js';
import { ErrorBox } from './States.jsx';
import { parseError } from '../services/api.js';

// Form used both to report a new incident and to edit an existing one.
//   services: list of all services the user can pick from
//   initial:  existing incident when editing (leave out when creating)
//   onSubmit: async function that receives the cleaned form data
export default function IncidentForm({ services, initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    severity: initial?.severity || 'Medium',
    status: initial?.status || 'Open',
    assignee: initial?.assignee || '',
    services: (initial?.services || []).map((s) => s._id || s),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const toggleService = (id) => {
    const selected = form.services.includes(id)
      ? form.services.filter((s) => s !== id)
      : [...form.services, id];
    setForm({ ...form, services: selected });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Quick checks in the browser. The server validates again (never trust the client).
    if (form.title.trim().length < 3) {
      return setError({ message: 'Title must be at least 3 characters', errors: [] });
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({ ...form, title: form.title.trim() });
    } catch (err) {
      setError(parseError(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <ErrorBox error={error} />

      <label className="field">
        <span>Title *</span>
        <input value={form.title} onChange={setField('title')} maxLength={120} placeholder="e.g. Payment gateway timeouts" autoFocus />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea value={form.description} onChange={setField('description')} rows={4} maxLength={2000} placeholder="What is happening? Who is affected?" />
        <span className="counter">{form.description.length}/2000</span>
      </label>

      <div className="field-row">
        <label className="field">
          <span>Severity *</span>
          <select value={form.severity} onChange={setField('severity')}>
            {SEVERITIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select value={form.status} onChange={setField('status')}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Assignee</span>
        <input value={form.assignee} onChange={setField('assignee')} maxLength={60} placeholder="Who is handling this?" />
        <span className="hint">A name or team. Leave empty if nobody has picked it up yet.</span>
      </label>

      <div className="field">
        <span>Affected services</span>
        {services.length === 0 ? (
          <p className="muted">No services yet. Add some on the Services page first.</p>
        ) : (
          <div className="checkbox-grid">
            {services.map((s) => (
              <label key={s._id} className="checkbox">
                <input type="checkbox" checked={form.services.includes(s._id)} onChange={() => toggleService(s._id)} />
                {s.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Report incident'}
        </button>
      </div>
    </form>
  );
}
