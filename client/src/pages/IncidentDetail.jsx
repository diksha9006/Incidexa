import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import useFetch from '../hooks/useFetch.js';
import { incidentApi, serviceApi, parseError } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  PostmortemBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges.jsx';

import Timeline from '../components/Timeline.jsx';
import Modal from '../components/Modal.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import Icon from '../components/ui/Icon.jsx';

import { ErrorBox, Loading } from '../components/States.jsx';
import { STATUSES } from '../constants.js';

import {
  formatDateTime,
  formatDuration,
  incidentRef,
  timeAgo,
} from '../utils/format.js';

// Remount incident-specific state when the route changes.
export default function IncidentDetail() {
  const { id } = useParams();

  return <IncidentDetailContent key={id} id={id} />;
}

function IncidentDetailContent({ id }) {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  // Role-based permissions.
  const canEdit =
    permissions.canUpdateIncident && !isLoggingOut;

  const canDelete =
    permissions.canDeleteIncident && !isLoggingOut;

  const canAddTimeline =
    permissions.canAddTimeline && !isLoggingOut;

  const canEditTimeline =
    permissions.canEditTimeline && !isLoggingOut;

  const canDeleteTimeline =
    permissions.canDeleteTimeline && !isLoggingOut;

  const canWritePostmortem =
    permissions.canCreatePostmortem && !isLoggingOut;

  const { data: incident, loading, error, reload } = useFetch(
    () => incidentApi.get(id),
    [id]
  );

  const { data: services } = useFetch(
    () => serviceApi.list(),
    []
  );

  // Incident actions.
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingIncident, setSavingIncident] = useState(false);
  const [removingIncident, setRemovingIncident] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [actionError, setActionError] = useState(null);

  // Timeline form.
  const [message, setMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [posting, setPosting] = useState(false);
  const [timelineError, setTimelineError] = useState(null);

  // Individual timeline editing and deletion.
  const [editingEntry, setEditingEntry] = useState(null);
  const [deletingEntry, setDeletingEntry] = useState(null);
  const [editMessage, setEditMessage] = useState('');
  const [savingTimeline, setSavingTimeline] = useState(false);
  const [removingTimeline, setRemovingTimeline] = useState(false);
  const [editTimelineError, setEditTimelineError] = useState(null);

  // Root-cause analysis.
  const [rootCause, setRootCause] = useState('');
  const [savingRca, setSavingRca] = useState(false);
  const [rcaError, setRcaError] = useState(null);

  const incidentId = incident?._id;
  const currentStatus = incident?.status;

  // Initialize root cause for the selected incident.
  useEffect(() => {
    if (incident) {
      setRootCause(incident.rootCause || '');
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidentId]);

  // Keep the status selector synchronized.
  useEffect(() => {
    if (currentStatus) {
      setNewStatus(currentStatus);
    }
  }, [incidentId, currentStatus]);

  // Remove restricted forms and drafts when permissions change.
  useEffect(() => {
    if (!canEdit) {
      setEditing(false);
      setActionError(null);
      setRcaError(null);
      setRootCause(incident?.rootCause || '');
    }

    if (!canDelete) {
      setDeleting(false);
    }

    if (!canAddTimeline) {
      setMessage('');
      setTimelineError(null);
    }

    if (!canEditTimeline) {
      setEditingEntry(null);
      setEditMessage('');
      setEditTimelineError(null);
    }

    if (!canDeleteTimeline) {
      setDeletingEntry(null);
    }
  }, [
    canEdit,
    canDelete,
    canAddTimeline,
    canEditTimeline,
    canDeleteTimeline,
    incident?.rootCause,
  ]);

  if (loading && !incident) {
    return <Loading text="Loading incident..." />;
  }

  if (error) {
    return (
      <>
        <Link to="/incidents" className="back-link">
          <Icon name="back" size={16} />
          Back to incidents
        </Link>

        <ErrorBox
          error={error}
          onRetry={error.status === 404 ? undefined : reload}
        />
      </>
    );
  }

  if (!incident || incident._id !== id) {
    return <Loading text="Loading incident..." />;
  }

  const isResolved = incident.status === 'Resolved';

  const resolveMs = incident.resolvedAt
    ? new Date(incident.resolvedAt) -
      new Date(incident.createdAt)
    : null;

  const openForMs =
    Date.now() - new Date(incident.createdAt).getTime();

  // Prevent overlapping incident mutations.
  const mutationBusy =
    savingIncident ||
    removingIncident ||
    changingStatus ||
    posting ||
    savingTimeline ||
    removingTimeline ||
    savingRca;

  const dialogOpen =
    editing ||
    deleting ||
    Boolean(editingEntry) ||
    Boolean(deletingEntry);

  const actionsBusy = mutationBusy || dialogOpen;

  // ========================================
  // INCIDENT ACTIONS
  // ========================================

  const openIncidentEdit = () => {
    if (!canEdit || actionsBusy) return;

    setEditing(true);
  };

  const openIncidentDelete = () => {
    if (!canDelete || actionsBusy) return;

    setDeleting(true);
  };

  const handleEdit = async (data) => {
    if (!canEdit) {
      throw new Error(
        'You do not have permission to edit incidents.'
      );
    }

    if (!editing || mutationBusy) {
      throw new Error(
        'Another operation is already in progress.'
      );
    }

    setSavingIncident(true);

    try {
      const updated = await incidentApi.update(id, data);

      if (typeof updated?.rootCause === 'string') {
        setRootCause(updated.rootCause);
      }

      setEditing(false);
      toast.success('Incident updated');

      await reload();
    } finally {
      setSavingIncident(false);
    }
  };

  const handleDelete = async () => {
    if (!canDelete) {
      throw new Error(
        'Only administrators can delete incidents.'
      );
    }

    if (!deleting || mutationBusy) {
      throw new Error(
        'Another operation is already in progress.'
      );
    }

    setRemovingIncident(true);

    try {
      await incidentApi.remove(id);

      setDeleting(false);

      toast.success('Incident deleted');
      navigate('/incidents');
    } finally {
      setRemovingIncident(false);
    }
  };

  // Backend automatically records status changes.
  const handleStatusChange = async (status) => {
    if (!canEdit || actionsBusy) return;

    if (
      !STATUSES.includes(status) ||
      status === incident.status
    ) {
      return;
    }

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

  // ========================================
  // ADD TIMELINE UPDATE
  // ========================================

  const handleAddUpdate = async (e) => {
    e.preventDefault();

    if (!canAddTimeline || actionsBusy) return;

    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      return setTimelineError({
        message: 'Please write an update message',
        errors: [],
      });
    }

    if (trimmedMessage.length > 500) {
      return setTimelineError({
        message: 'Timeline message must be at most 500 characters',
        errors: [],
      });
    }

    const selectedStatus = canEdit
      ? newStatus || incident.status
      : incident.status;

    if (!STATUSES.includes(selectedStatus)) {
      return setTimelineError({
        message: 'Please select a valid incident status',
        errors: [],
      });
    }

    setPosting(true);
    setTimelineError(null);

    try {
      await incidentApi.addTimeline(id, {
        message: trimmedMessage,
        status: selectedStatus,
      });

      setMessage('');

      toast.success('Update posted');

      await reload();
    } catch (err) {
      setTimelineError(parseError(err));
    } finally {
      setPosting(false);
    }
  };

  // ========================================
  // EDIT TIMELINE ENTRY
  // ========================================

  const openTimelineEdit = (entry) => {
    if (
      !canEditTimeline ||
      actionsBusy ||
      !entry?._id ||
      entry.isSystem !== false
    ) {
      return;
    }

    setEditingEntry(entry);
    setEditMessage(entry.message || '');
    setEditTimelineError(null);
  };

  const closeTimelineEdit = () => {
    if (savingTimeline) return;

    setEditingEntry(null);
    setEditMessage('');
    setEditTimelineError(null);
  };

  const handleSaveTimeline = async (e) => {
    e.preventDefault();

    if (
      !canEditTimeline ||
      mutationBusy ||
      !editingEntry?._id
    ) {
      return;
    }

    const currentEntry = incident.timeline.find(
      (entry) => entry._id === editingEntry._id
    );

    if (!currentEntry) {
      return setEditTimelineError({
        message: 'This timeline entry no longer exists.',
        errors: [],
      });
    }

    if (currentEntry.isSystem !== false) {
      return setEditTimelineError({
        message: 'Protected timeline entries cannot be edited',
        errors: [],
      });
    }

    const trimmedMessage = editMessage.trim();

    if (!trimmedMessage) {
      return setEditTimelineError({
        message: 'Please write an update message',
        errors: [],
      });
    }

    if (trimmedMessage.length > 500) {
      return setEditTimelineError({
        message: 'Timeline message must be at most 500 characters',
        errors: [],
      });
    }

    if (trimmedMessage === currentEntry.message) {
      return;
    }

    setSavingTimeline(true);
    setEditTimelineError(null);

    try {
      await incidentApi.updateTimeline(
        id,
        editingEntry._id,
        trimmedMessage
      );

      setEditingEntry(null);
      setEditMessage('');

      toast.success('Timeline entry updated');

      await reload();
    } catch (err) {
      setEditTimelineError(parseError(err));
    } finally {
      setSavingTimeline(false);
    }
  };

  // ========================================
  // DELETE TIMELINE ENTRY
  // ========================================

  const openTimelineDelete = (entry) => {
    if (
      !canDeleteTimeline ||
      actionsBusy ||
      !entry?._id ||
      entry.isSystem !== false
    ) {
      return;
    }

    setDeletingEntry(entry);
  };

  const handleDeleteTimeline = async () => {
    if (!canDeleteTimeline) {
      throw new Error(
        'You do not have permission to delete timeline entries.'
      );
    }

    if (mutationBusy || !deletingEntry?._id) {
      throw new Error(
        'No timeline entry selected or another operation is in progress.'
      );
    }

    const currentEntry = incident.timeline.find(
      (entry) => entry._id === deletingEntry._id
    );

    if (!currentEntry) {
      throw new Error(
        'This timeline entry no longer exists.'
      );
    }

    if (currentEntry.isSystem !== false) {
      throw new Error(
        'Protected timeline entries cannot be deleted'
      );
    }

    setRemovingTimeline(true);

    try {
      await incidentApi.deleteTimeline(
        id,
        deletingEntry._id
      );

      setDeletingEntry(null);

      toast.success('Timeline entry deleted');

      await reload();
    } finally {
      setRemovingTimeline(false);
    }
  };

  // ========================================
  // ROOT-CAUSE ANALYSIS
  // ========================================

  const handleSaveRootCause = async (e) => {
    e.preventDefault();

    if (!canEdit || actionsBusy) return;

    if (rootCause.length > 2000) {
      return setRcaError({
        message: 'Root cause must be at most 2000 characters',
        errors: [],
      });
    }

    const trimmedRootCause = rootCause.trim();

    setSavingRca(true);
    setRcaError(null);

    try {
      await incidentApi.update(id, {
        rootCause: trimmedRootCause,
      });

      setRootCause(trimmedRootCause);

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
      {/* Back navigation */}
      <Link to="/incidents" className="back-link">
        <Icon name="back" size={16} />
        Back to incidents
      </Link>

      {/* Incident heading */}
      <div className="page-header">
        <div>
          <div className="page-title-line">
            <span className="ref">
              {incidentRef(incident._id)}
            </span>

            {incident.isDemo && <DemoTag />}
          </div>

          <h1>{incident.title}</h1>

          <div className="badge-row">
            <SeverityBadge severity={incident.severity} />

            <StatusBadge status={incident.status} />

            <span className="muted small">
              {isResolved
                ? `Resolved in ${formatDuration(resolveMs)}`
                : `Open for ${formatDuration(openForMs)}`}
            </span>
          </div>
        </div>

        {(canEdit || canDelete) && (
          <div className="header-actions">
            {canEdit && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={openIncidentEdit}
                disabled={actionsBusy}
              >
                <Icon name="edit" size={16} />
                Edit
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={openIncidentDelete}
                disabled={actionsBusy}
              >
                <Icon name="trash" size={16} />
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {/* Read-only access notice */}
      {permissions.isViewer && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Viewer access — You can review incident
          details, timeline history, root-cause analysis
          and existing postmortems. Changes are restricted.
        </div>
      )}

      <ErrorBox error={actionError} />

      <div className="detail-grid">
        <div className="stack">

          {/* Status and description */}
          <section className="panel">
            <div className="panel-head">
              <h2>Status</h2>

              {canEdit ? (
                <SegmentedControl
                  label="Incident status"
                  variant="status"
                  value={incident.status}
                  options={STATUSES}
                  onChange={handleStatusChange}
                  disabled={actionsBusy}
                />
              ) : (
                <StatusBadge status={incident.status} />
              )}
            </div>

            <h3
              className="subtitle"
              style={{ marginTop: 0 }}
            >
              Description
            </h3>

            <p className="description">
              {incident.description || (
                <span className="muted">
                  No description provided.
                </span>
              )}
            </p>

            <h3 className="subtitle">
              Affected services
            </h3>

            {incident.services.length === 0 ? (
              <p className="muted">
                {canEdit
                  ? 'No services linked. Edit the incident to link the services it affects.'
                  : 'No services are linked to this incident.'}
              </p>
            ) : (
              <div className="chips">
                {incident.services.map((s) => (
                  <Link
                    key={s._id}
                    to={`/services/${s._id}`}
                    className="chip"
                  >
                    <span
                      className={`health-dot ${s.healthStatus}`}
                    />

                    {s.name}

                    <span className="muted">
                      {s.healthStatus}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Timeline */}
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Timeline</h2>

                <div className="sub">
                  {incident.timeline.length} update
                  {incident.timeline.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            {/* Admin and Engineer can post updates */}
            {canAddTimeline && (
              <form
                onSubmit={handleAddUpdate}
                className="form timeline-form"
              >
                <ErrorBox error={timelineError} />

                <textarea
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setTimelineError(null);
                  }}
                  rows={2}
                  maxLength={500}
                  aria-label="Timeline update"
                  placeholder="Post an update, for example: Rolled back the release, monitoring the error rate"
                  disabled={actionsBusy}
                />

                <div
                  className="counter"
                  style={{ textAlign: 'right' }}
                >
                  {message.length}/500
                </div>

                <div className="timeline-form-row">
                  {canEdit && (
                    <label className="inline-field">
                      Set status to

                      <select
                        value={newStatus || incident.status}
                        onChange={(e) =>
                          setNewStatus(e.target.value)
                        }
                        disabled={actionsBusy}
                      >
                        {STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      actionsBusy ||
                      !message.trim()
                    }
                  >
                    {posting
                      ? 'Posting...'
                      : 'Post update'}
                  </button>
                </div>
              </form>
            )}

            {permissions.isViewer && (
              <p
                className="muted small"
                style={{ marginBottom: 16 }}
              >
                Timeline history is available in read-only mode.
              </p>
            )}

            {/* Ordinary notes remain editable for authorized roles */}
            <Timeline
              entries={incident.timeline}
              onEdit={
                canEditTimeline
                  ? openTimelineEdit
                  : undefined
              }
              onDelete={
                canDeleteTimeline
                  ? openTimelineDelete
                  : undefined
              }
              disabled={actionsBusy}
            />
          </section>
        </div>

        <div className="stack">

          {/* Incident metadata */}
          <section className="panel">
            <div className="panel-head">
              <h2>Details</h2>
            </div>

            <dl className="facts two">
              <div>
                <dt>Assignee</dt>
                <dd>
                  {incident.assignee || 'Unassigned'}
                </dd>
              </div>

              <div>
                <dt>Severity</dt>
                <dd>{incident.severity}</dd>
              </div>

              <div>
                <dt>Reported</dt>

                <dd title={formatDateTime(incident.createdAt)}>
                  {formatDateTime(incident.createdAt)}
                </dd>
              </div>

              <div>
                <dt>Last updated</dt>

                <dd title={formatDateTime(incident.updatedAt)}>
                  {timeAgo(incident.updatedAt)}
                </dd>
              </div>

              <div>
                <dt>Resolved</dt>

                <dd>
                  {incident.resolvedAt
                    ? formatDateTime(incident.resolvedAt)
                    : 'Not yet'}
                </dd>
              </div>

              <div>
                <dt>Time to resolve</dt>

                <dd>
                  {resolveMs !== null
                    ? formatDuration(resolveMs)
                    : 'In progress'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Root-cause analysis */}
          <section className="panel">
            <div className="panel-head">
              <h2>Root-cause analysis</h2>
            </div>

            {canEdit ? (
              <form
                onSubmit={handleSaveRootCause}
                className="form"
              >
                <ErrorBox error={rcaError} />

                <textarea
                  value={rootCause}
                  onChange={(e) => {
                    setRootCause(e.target.value);
                    setRcaError(null);
                  }}
                  rows={6}
                  maxLength={2000}
                  aria-label="Root cause"
                  placeholder="What was the underlying cause, not just the symptom?"
                  disabled={actionsBusy}
                />

                <div className="form-actions">
                  <span className="counter">
                    {rootCause.length}/2000
                  </span>

                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={
                      actionsBusy ||
                      rootCause.trim() ===
                        (incident.rootCause || '').trim()
                    }
                  >
                    {savingRca
                      ? 'Saving...'
                      : 'Save root cause'}
                  </button>
                </div>
              </form>
            ) : (
              <div
                className="description"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {incident.rootCause || (
                  <span className="muted">
                    No root-cause analysis has been recorded yet.
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Postmortem navigation */}
          <section className="panel">
            <div className="panel-head">
              <h2>Postmortem</h2>

              {incident.hasPostmortem && (
                <PostmortemBadge
                  status={incident.postmortemStatus}
                />
              )}
            </div>

            <p className="muted">
              {incident.hasPostmortem
                ? 'A postmortem exists for this incident.'
                : !canWritePostmortem
                ? 'No postmortem has been created for this incident yet.'
                : isResolved
                ? 'This incident is resolved. Document what happened and how to prevent it.'
                : 'Usually written after the incident is resolved, but you can start early.'}
            </p>

            {!isLoggingOut &&
              (incident.hasPostmortem || canWritePostmortem) && (
                <Link
                  to={`/incidents/${id}/postmortem`}
                  className="btn btn-primary block"
                >
                  <Icon name="doc" size={16} />

                  {incident.hasPostmortem
                    ? permissions.isViewer
                      ? 'View postmortem'
                      : 'Open postmortem'
                    : 'Write postmortem'}
                </Link>
              )}
          </section>
        </div>
      </div>

      {/* Admin and Engineer: Edit incident */}
      {canEdit && editing && (
        <Modal
          title="Edit incident"
          onClose={() => {
            if (!savingIncident) {
              setEditing(false);
            }
          }}
        >
          <IncidentForm
            initial={incident}
            services={services || []}
            onSubmit={handleEdit}
            onCancel={() => {
              if (!savingIncident) {
                setEditing(false);
              }
            }}
          />
        </Modal>
      )}

      {/* Admin only: Delete incident */}
      {canDelete && deleting && (
        <ConfirmDialog
          title="Delete this incident?"
          message={`"${incident.title}" will be permanently deleted, together with its timeline and postmortem. This cannot be undone.`}
          confirmLabel="Delete incident"
          onConfirm={handleDelete}
          onCancel={() => {
            if (!removingIncident) {
              setDeleting(false);
            }
          }}
        />
      )}

      {/* Admin and Engineer: Edit ordinary timeline note */}
      {canEditTimeline && editingEntry && (
        <Modal
          title="Edit timeline entry"
          onClose={closeTimelineEdit}
          narrow
        >
          <form
            className="form"
            onSubmit={handleSaveTimeline}
          >
            <ErrorBox error={editTimelineError} />

            <p className="muted small">
              Update the message below. The original timestamp
              and incident status will remain unchanged.
            </p>

            <div className="badge-row">
              <StatusBadge status={editingEntry.status} />

              <span className="muted small">
                {formatDateTime(editingEntry.createdAt)}
              </span>
            </div>

            <label htmlFor="edit-timeline-message">
              Update message
            </label>

            <textarea
              id="edit-timeline-message"
              value={editMessage}
              onChange={(e) => {
                setEditMessage(e.target.value);
                setEditTimelineError(null);
              }}
              rows={5}
              maxLength={500}
              placeholder="Enter your updated message..."
              disabled={savingTimeline}
              required
              autoFocus
            />

            <div
              className="counter"
              style={{ textAlign: 'right' }}
            >
              {editMessage.length}/500
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={closeTimelineEdit}
                disabled={savingTimeline}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  mutationBusy ||
                  !editMessage.trim() ||
                  editMessage.trim().length > 500 ||
                  editMessage.trim() === editingEntry.message
                }
              >
                {savingTimeline
                  ? 'Saving...'
                  : 'Save changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Admin and Engineer: Delete ordinary timeline note */}
      {canDeleteTimeline && deletingEntry && (
        <ConfirmDialog
          title="Delete timeline entry?"
          message={`"${deletingEntry.message}" will be permanently deleted from this timeline. The incident status and other updates will remain unchanged. This cannot be undone.`}
          confirmLabel="Delete entry"
          onConfirm={handleDeleteTimeline}
          onCancel={() => {
            if (!removingTimeline) {
              setDeletingEntry(null);
            }
          }}
        />
      )}
    </>
  );
}
