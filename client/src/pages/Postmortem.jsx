import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { incidentApi, postmortemApi, parseError } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { DemoTag, PostmortemBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import PostmortemReport from '../components/PostmortemReport.jsx';
import Timeline from '../components/Timeline.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';
import { ErrorBox, Loading } from '../components/States.jsx';
import { ACTION_TYPES, POSTMORTEM_STATUSES } from '../constants.js';
import { buildPostmortemMarkdown, downloadText, postmortemFileName } from '../utils/postmortemExport.js';
import { incidentRef } from '../utils/format.js';

const emptyForm = {
  status: 'Draft',
  summary: '',
  impact: '',
  rootCause: '',
  contributingFactors: '',
  whatWentWell: '',
  whatWentWrong: '',
  lessonsLearned: '',
  actionItems: [],
};

// Turns a postmortem from the API into form values (dates become yyyy-mm-dd for <input type="date">).
const toForm = (pm) => ({
  ...emptyForm,
  ...pm,
  actionItems: (pm.actionItems || []).map((a) => ({ ...a, dueDate: a.dueDate ? String(a.dueDate).slice(0, 10) : '' })),
});

// A labelled text area with a character counter.
function TextField({ label, value, onChange, rows = 4, required = false, hint, placeholder }) {
  return (
    <label className="field">
      <span>{label}{required && ' *'}</span>
      {hint && <span className="hint">{hint}</span>}
      <textarea value={value} onChange={onChange} rows={rows} maxLength={3000} placeholder={placeholder} />
      <span className="counter">{value.length}/3000</span>
    </label>
  );
}

export default function Postmortem() {
  const { id } = useParams();
  const toast = useToast();
  const [incident, setIncident] = useState(null);
  const [saved, setSaved] = useState(null); // the postmortem as stored in the database (null = none yet)
  const [form, setForm] = useState(emptyForm);
  const [mode, setMode] = useState('edit'); // 'edit' | 'report'
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Load the incident, then try to load an existing postmortem for it.
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const inc = await incidentApi.get(id);
        setIncident(inc);
        try {
          const pm = await postmortemApi.get(id);
          setSaved(pm);
          setForm(toForm(pm));
          setMode('report');
        } catch (err) {
          if (err.response?.status !== 404) throw err;
          // No postmortem yet: start a blank form, pre-filled with the incident's root cause.
          setSaved(null);
          setForm({ ...emptyForm, rootCause: inc.rootCause || '' });
          setMode('edit');
        }
      } catch (err) {
        setLoadError(parseError(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (changes) => {
    setForm((f) => ({ ...f, ...changes }));
    setDirty(true);
  };
  const setField = (name) => (e) => change({ [name]: e.target.value });

  // ----- action items (corrective and preventive) -----
  const addAction = (type) =>
    change({ actionItems: [...form.actionItems, { description: '', type, owner: '', dueDate: '', done: false }] });
  const updateAction = (index, changes) =>
    change({ actionItems: form.actionItems.map((item, i) => (i === index ? { ...item, ...changes } : item)) });
  const removeAction = (index) => change({ actionItems: form.actionItems.filter((_, i) => i !== index) });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);

    // Checks in the browser first; the server validates again.
    const problems = [];
    if (!form.summary.trim()) problems.push({ message: 'Summary is required' });
    if (!form.rootCause.trim()) problems.push({ message: 'Root cause is required' });
    form.actionItems.forEach((a, i) => {
      if (a.description.trim().length < 3) problems.push({ message: `Action ${i + 1}: description must be at least 3 characters` });
    });
    if (problems.length) {
      return setSaveError({ message: 'Please fix the following', errors: problems });
    }

    setSaving(true);
    try {
      // Only send the fields the server accepts (drops _id, createdAt, etc.)
      const { status, summary, impact, rootCause, contributingFactors, whatWentWell, whatWentWrong, lessonsLearned } = form;
      const actionItems = form.actionItems.map(({ description, type, owner, dueDate, done }) => ({
        description, type, owner, done, dueDate: dueDate || null,
      }));
      const pm = await postmortemApi.save(id, {
        status, summary, impact, rootCause, contributingFactors, whatWentWell, whatWentWrong, lessonsLearned, actionItems,
      });
      setSaved(pm);
      setForm(toForm(pm));
      setDirty(false);
      setMode('report');
      toast.success('Postmortem saved');
    } catch (err) {
      setSaveError(parseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    await postmortemApi.remove(id);
    setSaved(null);
    setForm({ ...emptyForm, rootCause: incident?.rootCause || '' });
    setDirty(false);
    setConfirmDelete(false);
    setMode('edit');
    toast.success('Postmortem deleted');
  };

  const handleDownload = () => {
    downloadText(postmortemFileName(incident), buildPostmortemMarkdown(incident, saved));
    toast.success('Markdown file downloaded');
  };

  if (loading) return <Loading text="Loading postmortem..." />;
  if (loadError) {
    return (
      <>
        <Link to="/incidents" className="back-link"><Icon name="back" size={16} />Back to incidents</Link>
        <ErrorBox error={loadError} />
      </>
    );
  }

  const doneCount = form.actionItems.filter((a) => a.done).length;
  const inReport = mode === 'report' && saved;

  return (
    <>
      <Link to={`/incidents/${id}`} className="back-link"><Icon name="back" size={16} />Back to incident</Link>

      <div className="page-header">
        <div>
          <div className="page-title-line">
            <span className="ref">{incidentRef(incident._id)}</span>
            {incident.isDemo && <DemoTag />}
          </div>
          <h1>Postmortem</h1>
          <p className="lede">{incident.title}</p>
          <div className="badge-row">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            {saved && <PostmortemBadge status={saved.status} />}
          </div>
        </div>
        <div className="header-actions no-print">
          {inReport ? (
            <>
              <button className="btn btn-ghost" onClick={() => setMode('edit')}><Icon name="edit" size={16} />Edit</button>
              <button className="btn btn-ghost" onClick={handleDownload}><Icon name="download" size={16} />Markdown</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Icon name="print" size={16} />Print or save as PDF</button>
            </>
          ) : (
            saved && <button className="btn btn-ghost" onClick={() => { setForm(toForm(saved)); setDirty(false); setMode('report'); }}>Cancel and view report</button>
          )}
        </div>
      </div>

      {inReport ? (
        <>
          <PostmortemReport incident={incident} postmortem={saved} />
          <div className="no-print" style={{ maxWidth: 860, margin: '14px auto 0', textAlign: 'right' }}>
            <button className="btn btn-quiet btn-sm danger-text" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={15} />Delete postmortem</button>
          </div>
        </>
      ) : (
        <form onSubmit={handleSave} noValidate>
          <ErrorBox error={saveError} />
          <div className="pm-layout">
            <div className="stack">
              <section className="panel form">
                <div className="panel-head" style={{ marginBottom: 0 }}><h2>What happened</h2></div>
                <TextField label="Summary" required rows={3} value={form.summary} onChange={setField('summary')} placeholder="A short, factual description of the incident." />
                <TextField label="Impact" rows={3} value={form.impact} onChange={setField('impact')} placeholder="Who or what was affected, and for how long?" />
              </section>

              <section className="panel form">
                <div className="panel-head" style={{ marginBottom: 0 }}><h2>Why it happened</h2></div>
                <TextField label="Root cause analysis" required rows={4} value={form.rootCause} onChange={setField('rootCause')} placeholder="The underlying cause, not just the symptom." />
                <TextField label="Contributing factors" rows={3} value={form.contributingFactors} onChange={setField('contributingFactors')} hint="Other conditions that made the incident possible or worse." />
              </section>

              <section className="panel form">
                <div className="panel-head" style={{ marginBottom: 0 }}><h2>Lessons learned</h2></div>
                <div className="field-row">
                  <TextField label="What went well" rows={4} value={form.whatWentWell} onChange={setField('whatWentWell')} />
                  <TextField label="What went wrong" rows={4} value={form.whatWentWrong} onChange={setField('whatWentWrong')} />
                </div>
                <TextField label="Lessons learned" rows={3} value={form.lessonsLearned} onChange={setField('lessonsLearned')} hint="What should the team do differently from now on?" />
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Corrective and preventive actions</h2>
                    <div className="sub"><strong>Corrective</strong> actions fix what broke. <strong>Preventive</strong> actions stop it happening again.</div>
                  </div>
                  {form.actionItems.length > 0 && <span className="muted small">{doneCount} of {form.actionItems.length} done</span>}
                </div>

                {form.actionItems.length === 0 ? (
                  <p className="muted">No actions yet. Add at least one preventive action so this does not repeat.</p>
                ) : (
                  <>
                    <div className="action-row action-head">
                      <span /><span>Type</span><span>Action</span><span>Owner</span><span>Due date</span><span />
                    </div>
                    {form.actionItems.map((item, index) => (
                      <div key={index} className="action-row">
                        <input type="checkbox" checked={item.done} onChange={(e) => updateAction(index, { done: e.target.checked })} aria-label="Done" />
                        <select value={item.type} onChange={(e) => updateAction(index, { type: e.target.value })} aria-label="Action type">
                          {ACTION_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <input value={item.description} onChange={(e) => updateAction(index, { description: e.target.value })} maxLength={300} placeholder="Describe the action" aria-label="Action description" />
                        <input className="owner" value={item.owner} onChange={(e) => updateAction(index, { owner: e.target.value })} maxLength={60} placeholder="Owner" aria-label="Owner" />
                        <input className="due" type="date" value={item.dueDate} onChange={(e) => updateAction(index, { dueDate: e.target.value })} aria-label="Due date" />
                        <button type="button" className="icon-btn danger" onClick={() => removeAction(index)} aria-label="Remove action"><Icon name="x" size={16} /></button>
                      </div>
                    ))}
                  </>
                )}

                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => addAction('Corrective')}><Icon name="plus" size={14} />Corrective action</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => addAction('Preventive')}><Icon name="plus" size={14} />Preventive action</button>
                </div>
              </section>

              <div className="form-actions sticky-actions">
                {dirty && <span className="muted small">Unsaved changes</span>}
                <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : saved ? 'Save changes' : 'Create postmortem'}</button>
              </div>
            </div>

            <aside className="stack pm-side">
              <section className="panel">
                <div className="panel-head"><h2>Report status</h2></div>
                <label className="field">
                  <span className="sr-only">Postmortem status</span>
                  <select value={form.status} onChange={setField('status')}>
                    {POSTMORTEM_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <span className="hint">Draft while writing, In Review when others should read it, Published when final.</span>
                </label>
              </section>
              <section className="panel">
                <div className="panel-head">
                  <div><h2>Incident timeline</h2><div className="sub">Added to the report automatically</div></div>
                </div>
                <div className="pm-mini-timeline"><Timeline entries={incident.timeline} oldestFirst /></div>
              </section>
            </aside>
          </div>
        </form>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete this postmortem?"
          message="The postmortem report will be permanently deleted. The incident itself is kept."
          confirmLabel="Delete postmortem"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
