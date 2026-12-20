import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { incidentApi, serviceApi, parseError } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { DemoTag, PostmortemBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import Timeline from '../components/Timeline.jsx';
import Modal from '../components/Modal.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import Icon from '../components/ui/Icon.jsx';
import { ErrorBox, Loading } from '../components/States.jsx';
import { STATUSES } from '../constants.js';
import { formatDateTime, formatDuration, incidentRef, timeAgo } from '../utils/format.js';

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: incident, loading, error, reload } = useFetch(() => incidentApi.get(id), [id]);
  const { data: services } = useFetch(() => serviceApi.list(), []);

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [actionError, setActionError] = useState(null);

  // Timeline form
  const [message, setMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [posting, setPosting] = useState(false);
  const [timelineError, setTimelineError] = useState(null);

  // Root cause form
  const [rootCause, setRootCause] = useState('');
  const [savingRca, setSavingRca] = useState(false);
  const [rcaError, setRcaError] = useState(null);

  // Fill the root-cause box only when a different incident is opened, so text you are
  // typing is not overwritten when the page reloads after posting a timeline update.
  const incidentId = incident?._id;
  useEffect(() => {
    if (incident) setRootCause(incident.rootCause || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidentId]);

  // The status dropdown of the timeline form follows the incident's current status.
  const currentStatus = incident?.status;
  useEffect(() => {
    if (currentStatus) setNewStatus(currentStatus);
  }, [currentStatus]);

  if (loading && !incident) return <Loading text="Loading incident..." />;
  if (error) {
    return (
      <>
        <Link to="/incidents" className="back-link"><Icon name="back" size={16} />Back to incidents</Link>
        <ErrorBox error={error} onRetry={error.status === 404 ? undefined : reload} />
      </>
    );
  }

  const isResolved = incident.status === 'Resolved';
  const resolveMs = incident.resolvedAt ? new Date(incident.resolvedAt) - new Date(incident.createdAt) : null;
  const openForMs = Date.now() - new Date(incident.createdAt).getTime();

  const handleEdit = async (data) => {
    await incidentApi.update(id, data);
    setEditing(false);
    toast.success('Incident updated');
    reload();
  };

  const handleDelete = async () => {
    await incidentApi.remove(id);
    toast.success('Incident deleted');
    navigate('/incidents');
  };

  // The backend writes "Status changed from X to Y" on the timeline by itself.
  const handleStatusChange = async (status) => {
    setChangingStatus(true);
    setActionError(null);
    try {
      await incidentApi.update(id, { status });
      toast.success(`Marked as ${status}`);
      await reload();
    } catch (err) {
      setActionError(parseError(err));
    } finally {
      setChangingStatus(false);
    }
  };

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      return setTimelineError({ message: 'Please write an update message', errors: [] });
    }
    setPosting(true);
    setTimelineError(null);
    try {
      await incidentApi.addTimeline(id, { message, status: newStatus });
      setMessage('');
      toast.success('Update posted');
      await reload();
    } catch (err) {
      setTimelineError(parseError(err));
    } finally {
      setPosting(false);
    }
  };

  const handleSaveRootCause = async (e) => {
    e.preventDefault();
    setSavingRca(true);
    setRcaError(null);
    try {
      await incidentApi.update(id, { rootCause });
      toast.success('Root cause saved');
      await reload();
    } catch (err) {
      setRcaError(parseError(err));
    } finally {
      setSavingRca(false);
    }
  };

  return (
    <>
      <Link to="/incidents" className="back-link"><Icon name="back" size={16} />Back to incidents</Link>

      <div className="page-header">
        <div>
          <div className="page-title-line">
            <span className="ref">{incidentRef(incident._id)}</span>
            {incident.isDemo && <DemoTag />}
          </div>
          <h1>{incident.title}</h1>
          <div className="badge-row">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="muted small">
              {isResolved ? `Resolved in ${formatDuration(resolveMs)}` : `Open for ${formatDuration(openForMs)}`}
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={() => setEditing(true)}><Icon name="edit" size={16} />Edit</button>
          <button className="btn btn-ghost" onClick={() => setDeleting(true)}><Icon name="trash" size={16} />Delete</button>
        </div>
      </div>

      <ErrorBox error={actionError} />

      <div className="detail-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>Status</h2>
              <SegmentedControl label="Incident status" variant="status" value={incident.status} options={STATUSES} onChange={handleStatusChange} disabled={changingStatus} />
            </div>
            <h3 className="subtitle" style={{ marginTop: 0 }}>Description</h3>
            <p className="description">{incident.description || <span className="muted">No description provided.</span>}</p>

            <h3 className="subtitle">Affected services</h3>
            {incident.services.length === 0 ? (
              <p className="muted">No services linked. Edit the incident to link the services it affects.</p>
            ) : (
              <div className="chips">
                {incident.services.map((s) => (
                  <Link key={s._id} to={`/services/${s._id}`} className="chip">
                    <span className={`health-dot ${s.healthStatus}`} />{s.name}<span className="muted">{s.healthStatus}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Timeline</h2>
                <div className="sub">{incident.timeline.length} update{incident.timeline.length === 1 ? '' : 's'}</div>
              </div>
            </div>
            <form onSubmit={handleAddUpdate} className="form timeline-form">
              <ErrorBox error={timelineError} />
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
                maxLength={500}
                aria-label="Timeline update"
                placeholder="Post an update, for example: Rolled back the release, monitoring the error rate"
              />
              <div className="timeline-form-row">
                <label className="inline-field">
                  Set status to
                  <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <button className="btn btn-primary" disabled={posting}>{posting ? 'Posting...' : 'Post update'}</button>
              </div>
            </form>
            <Timeline entries={incident.timeline} />
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head"><h2>Details</h2></div>
            <dl className="facts two">
              <div><dt>Assignee</dt><dd>{incident.assignee || 'Unassigned'}</dd></div>
              <div><dt>Severity</dt><dd>{incident.severity}</dd></div>
              <div><dt>Reported</dt><dd title={formatDateTime(incident.createdAt)}>{formatDateTime(incident.createdAt)}</dd></div>
              <div><dt>Last updated</dt><dd title={formatDateTime(incident.updatedAt)}>{timeAgo(incident.updatedAt)}</dd></div>
              <div><dt>Resolved</dt><dd>{incident.resolvedAt ? formatDateTime(incident.resolvedAt) : 'Not yet'}</dd></div>
              <div><dt>Time to resolve</dt><dd>{resolveMs !== null ? formatDuration(resolveMs) : 'In progress'}</dd></div>
            </dl>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Root-cause analysis</h2></div>
            <form onSubmit={handleSaveRootCause} className="form">
              <ErrorBox error={rcaError} />
              <textarea
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                rows={6}
                maxLength={2000}
                aria-label="Root cause"
                placeholder="What was the underlying cause, not just the symptom?"
              />
              <div className="form-actions">
                <span className="counter">{rootCause.length}/2000</span>
                <button className="btn btn-primary btn-sm" disabled={savingRca}>{savingRca ? 'Saving...' : 'Save root cause'}</button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Postmortem</h2>
              {incident.hasPostmortem && <PostmortemBadge status={incident.postmortemStatus} />}
            </div>
            <p className="muted">
              {incident.hasPostmortem
                ? 'A postmortem exists for this incident.'
                : isResolved
                  ? 'This incident is resolved. Document what happened and how to prevent it.'
                  : 'Usually written after the incident is resolved, but you can start early.'}
            </p>
            <Link to={`/incidents/${id}/postmortem`} className="btn btn-primary block">
              <Icon name="doc" size={16} />{incident.hasPostmortem ? 'Open postmortem' : 'Write postmortem'}
            </Link>
          </section>
        </div>
      </div>

      {editing && (
        <Modal title="Edit incident" onClose={() => setEditing(false)}>
          <IncidentForm initial={incident} services={services || []} onSubmit={handleEdit} onCancel={() => setEditing(false)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this incident?"
          message={`"${incident.title}" will be permanently deleted, together with its timeline and postmortem. This cannot be undone.`}
          confirmLabel="Delete incident"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
    </>
  );
}
