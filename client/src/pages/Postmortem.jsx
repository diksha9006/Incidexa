import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  incidentApi,
  postmortemApi,
  parseError,
} from '../services/api.js';

import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  PostmortemBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges.jsx';

import PostmortemReport from '../components/PostmortemReport.jsx';
import Timeline from '../components/Timeline.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';

import {
  ErrorBox,
  Loading,
} from '../components/States.jsx';

import {
  ACTION_TYPES,
  POSTMORTEM_STATUSES,
} from '../constants.js';

import {
  buildPostmortemMarkdown,
  downloadText,
  postmortemFileName,
} from '../utils/postmortemExport.js';

import { incidentRef } from '../utils/format.js';

// ========================================
// DEFAULT FORM VALUES
// ========================================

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

const TEXT_FIELDS = [
  'summary',
  'impact',
  'rootCause',
  'contributingFactors',
  'whatWentWell',
  'whatWentWrong',
  'lessonsLearned',
];

const createEmptyForm = (incident) => ({
  ...emptyForm,
  rootCause: incident?.rootCause || '',
  actionItems: [],
});

// Convert the saved report into editable form values.
const toForm = (pm) => ({
  ...emptyForm,
  ...pm,

  ...Object.fromEntries(
    TEXT_FIELDS.map((field) => [
      field,
      typeof pm[field] === 'string'
        ? pm[field]
        : '',
    ])
  ),

  actionItems: (
    Array.isArray(pm.actionItems)
      ? pm.actionItems
      : []
  ).map((action) => ({
    ...action,
    description: action.description || '',
    owner: action.owner || '',
    done: Boolean(action.done),
    dueDate: action.dueDate
      ? String(action.dueDate).slice(0, 10)
      : '',
  })),
});

// ========================================
// REUSABLE TEXT FIELD
// ========================================

function TextField({
  label,
  value,
  onChange,
  rows = 4,
  required = false,
  hint,
  placeholder,
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && ' *'}
      </span>

      {hint && (
        <span className="hint">
          {hint}
        </span>
      )}

      <textarea
        value={value}
        onChange={onChange}
        rows={rows}
        maxLength={3000}
        placeholder={placeholder}
        required={required}
      />

      <span className="counter">
        {value.length}/3000
      </span>
    </label>
  );
}

// Reset report-specific state when the incident changes.
export default function Postmortem() {
  const { id } = useParams();

  return (
    <PostmortemContent
      key={id}
      id={id}
    />
  );
}

function PostmortemContent({ id }) {
  const toast = useToast();

  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  // ========================================
  // ROLE-BASED PERMISSIONS
  // ========================================

  const canView =
    permissions.canViewPostmortems &&
    !isLoggingOut;

  const canCreate =
    permissions.canCreatePostmortem &&
    !isLoggingOut;

  const canUpdate =
    permissions.canUpdatePostmortem &&
    !isLoggingOut;

  const canDelete =
    permissions.canDeletePostmortem &&
    !isLoggingOut;

  // ========================================
  // LOCAL STATE
  // ========================================

  const [incident, setIncident] = useState(null);
  const [saved, setSaved] = useState(null);

  const [form, setForm] = useState(
    createEmptyForm()
  );

  const [mode, setMode] = useState('report');
  const [dirty, setDirty] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [loadVersion, setLoadVersion] = useState(0);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [saveError, setSaveError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mountedRef = useRef(false);
  const mutationRef = useRef(false);

  const canWrite = saved
    ? canUpdate
    : canCreate;

  const mutationBusy = saving || deleting;

  const actionsBusy =
    mutationBusy || confirmDelete;

  const inReport = Boolean(
    saved &&
    (mode === 'report' || !canWrite)
  );

  const inEditor =
    canWrite &&
    !inReport;

  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ========================================
  // LOAD INCIDENT AND POSTMORTEM
  // ========================================

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      setSaveError(null);
      setDirty(false);
      setConfirmDelete(false);

      try {
        const inc = await incidentApi.get(id);

        if (!active) return;

        setIncident(inc);

        try {
          const pm = await postmortemApi.get(id);

          if (!active) return;

          setSaved(pm);
          setForm(toForm(pm));
          setMode('report');
        } catch (err) {
          if (!active) return;

          const parsed = parseError(err);

          // A missing report is expected for
          // incidents that have not been documented.
          if (
            err.response?.status !== 404 &&
            parsed.status !== 404
          ) {
            throw err;
          }

          setSaved(null);
          setForm(createEmptyForm(inc));
          setMode('edit');
        }
      } catch (err) {
        if (!active) return;

        setLoadError(parseError(err));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [id, loadVersion]);

  // ========================================
  // HANDLE PERMISSION CHANGES
  // ========================================

  useEffect(() => {
    if (!canWrite) {
      // Discard unauthorized unsaved changes.
      setForm(
        saved
          ? toForm(saved)
          : createEmptyForm(incident)
      );

      setDirty(false);
      setSaveError(null);
      setMode('report');
    }

    if (!canDelete) {
      setConfirmDelete(false);
    }
  }, [
    canWrite,
    canDelete,
    saved,
    incident,
  ]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || !canWrite) {
      return undefined;
    }

    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener(
      'beforeunload',
      warn
    );

    return () => {
      window.removeEventListener(
        'beforeunload',
        warn
      );
    };
  }, [dirty, canWrite]);

  // ========================================
  // EDITOR CONTROLS
  // ========================================

  const openEditor = () => {
    if (
      !saved ||
      !canUpdate ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    setForm(toForm(saved));
    setSaveError(null);
    setDirty(false);
    setMode('edit');
  };

  const cancelEditor = () => {
    if (
      !saved ||
      mutationBusy ||
      mutationRef.current
    ) {
      return;
    }

    setForm(toForm(saved));
    setSaveError(null);
    setDirty(false);
    setMode('report');
  };

  const change = (changes) => {
    if (
      !inEditor ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      ...changes,
    }));

    setDirty(true);
  };

  const setField = (name) => (event) => {
    change({
      [name]: event.target.value,
    });
  };

  // ========================================
  // ACTION ITEM MANAGEMENT
  // ========================================

  const addAction = (type) => {
    if (
      !inEditor ||
      actionsBusy ||
      mutationRef.current ||
      !ACTION_TYPES.includes(type)
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      actionItems: [
        ...current.actionItems,
        {
          description: '',
          type,
          owner: '',
          dueDate: '',
          done: false,
        },
      ],
    }));

    setDirty(true);
  };

  const updateAction = (index, changes) => {
    if (
      !inEditor ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= form.actionItems.length
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      actionItems: current.actionItems.map(
        (item, itemIndex) =>
          itemIndex === index
            ? { ...item, ...changes }
            : item
      ),
    }));

    setDirty(true);
  };

  const removeAction = (index) => {
    if (
      !inEditor ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= form.actionItems.length
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      actionItems: current.actionItems.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));

    setDirty(true);
  };

  // ========================================
  // SAVE OR CREATE POSTMORTEM
  // ========================================

  const handleSave = async (event) => {
    event.preventDefault();

    if (
      !inEditor ||
      !canWrite ||
      actionsBusy ||
      mutationRef.current ||
      !incident
    ) {
      return;
    }

    setSaveError(null);

    // Client-side validation.
    // Backend validation remains authoritative.
    const problems = [];

    if (!form.summary.trim()) {
      problems.push({
        message: 'Summary is required',
      });
    }

    if (!form.rootCause.trim()) {
      problems.push({
        message: 'Root cause is required',
      });
    }

    if (
      !POSTMORTEM_STATUSES.includes(form.status)
    ) {
      problems.push({
        message: 'Invalid postmortem status',
      });
    }

    TEXT_FIELDS.forEach((field) => {
      if (form[field].length > 3000) {
        problems.push({
          message: `${field} must not exceed 3000 characters`,
        });
      }
    });

    form.actionItems.forEach((action, index) => {
      const number = index + 1;

      const description =
        action.description.trim();

      if (
        description.length < 3 ||
        description.length > 300
      ) {
        problems.push({
          message: `Action ${number}: description must contain 3 to 300 characters`,
        });
      }

      if (
        !ACTION_TYPES.includes(action.type)
      ) {
        problems.push({
          message: `Action ${number}: invalid action type`,
        });
      }

      if (action.owner.length > 60) {
        problems.push({
          message: `Action ${number}: owner must not exceed 60 characters`,
        });
      }

      if (
        action.dueDate &&
        (
          !/^\d{4}-\d{2}-\d{2}$/.test(
            action.dueDate
          ) ||
          !Number.isFinite(
            Date.parse(action.dueDate)
          )
        )
      ) {
        problems.push({
          message: `Action ${number}: invalid due date`,
        });
      }
    });

    if (problems.length > 0) {
      setSaveError({
        message: 'Please fix the following',
        errors: problems,
      });

      return;
    }

    mutationRef.current = true;
    setSaving(true);

    try {
      // Send only fields accepted by the API.
      const {
        status,
        summary,
        impact,
        rootCause,
        contributingFactors,
        whatWentWell,
        whatWentWrong,
        lessonsLearned,
      } = form;

      const actionItems = form.actionItems.map(
        ({
          description,
          type,
          owner,
          dueDate,
          done,
        }) => ({
          description: description.trim(),
          type,
          owner: owner.trim(),
          done: Boolean(done),
          dueDate: dueDate || null,
        })
      );

      const pm = await postmortemApi.save(
        id,
        {
          status,
          summary: summary.trim(),
          impact: impact.trim(),
          rootCause: rootCause.trim(),
          contributingFactors:
            contributingFactors.trim(),
          whatWentWell: whatWentWell.trim(),
          whatWentWrong: whatWentWrong.trim(),
          lessonsLearned: lessonsLearned.trim(),
          actionItems,
        }
      );

      if (!mountedRef.current) return;

      setSaved(pm);
      setForm(toForm(pm));
      setDirty(false);
      setMode('report');

      toast.success('Postmortem saved');
    } catch (err) {
      if (!mountedRef.current) return;

      const parsed = parseError(err);

      if (!parsed.cancelled) {
        setSaveError(parsed);
      }
    } finally {
      mutationRef.current = false;

      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  // ========================================
  // ADMINISTRATOR-ONLY DELETION
  // ========================================

  const openDelete = () => {
    if (
      !canDelete ||
      !saved ||
      !inReport ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    setConfirmDelete(true);
  };

  const closeDelete = () => {
    if (
      deleting ||
      mutationRef.current
    ) {
      return;
    }

    setConfirmDelete(false);
  };

  const handleDelete = async () => {
    if (!canDelete) {
      throw new Error(
        'Only administrators can delete postmortems.'
      );
    }

    if (
      !saved ||
      !confirmDelete ||
      !inReport ||
      mutationBusy ||
      mutationRef.current
    ) {
      throw new Error(
        'No valid postmortem deletion is pending.'
      );
    }

    mutationRef.current = true;
    setDeleting(true);
    setSaveError(null);

    try {
      await postmortemApi.remove(id);

      if (!mountedRef.current) return;

      setSaved(null);
      setForm(createEmptyForm(incident));
      setDirty(false);
      setConfirmDelete(false);

      setMode(
        canCreate
          ? 'edit'
          : 'report'
      );

      toast.success('Postmortem deleted');
    } finally {
      mutationRef.current = false;

      if (mountedRef.current) {
        setDeleting(false);
      }
    }
  };

  // ========================================
  // READ-ONLY REPORT EXPORT
  // ========================================

  const handleDownload = () => {
    if (
      !canView ||
      !incident ||
      !saved ||
      !inReport ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    try {
      downloadText(
        postmortemFileName(incident),
        buildPostmortemMarkdown(
          incident,
          saved
        )
      );

      toast.success('Markdown file downloaded');
    } catch (err) {
      setSaveError(parseError(err));
    }
  };

  const handlePrint = () => {
    if (
      !canView ||
      !incident ||
      !saved ||
      !inReport ||
      actionsBusy ||
      mutationRef.current
    ) {
      return;
    }

    window.print();
  };

  // ========================================
  // LOADING AND ERROR STATES
  // ========================================

  if (isLoggingOut) {
    return (
      <Loading text="Signing out..." />
    );
  }

  if (loading) {
    return (
      <Loading text="Loading postmortem..." />
    );
  }

  if (loadError) {
    return (
      <>
        <Link
          to="/incidents"
          className="back-link"
        >
          <Icon name="back" size={16} />

          Back to incidents
        </Link>

        <ErrorBox
          error={loadError}
          onRetry={
            loadError.status === 404
              ? undefined
              : () =>
                  setLoadVersion(
                    (version) => version + 1
                  )
          }
        />
      </>
    );
  }

  if (!incident) {
    return (
      <Loading text="Loading incident..." />
    );
  }

  if (!canView) {
    return (
      <div className="panel">
        <h2>Access restricted</h2>

        <p className="muted">
          You do not have permission to view
          this postmortem.
        </p>

        <Link
          to="/incidents"
          className="btn btn-ghost"
        >
          Back to incidents
        </Link>
      </div>
    );
  }

  const doneCount = form.actionItems.filter(
    (action) => action.done
  ).length;

  return (
    <>
      {/* Back navigation */}
      <Link
        to={`/incidents/${id}`}
        className="back-link no-print"
      >
        <Icon name="back" size={16} />

        Back to incident
      </Link>

      {/* Page heading */}
      <div className="page-header">
        <div>
          <div className="page-title-line">
            <span className="ref">
              {incidentRef(incident._id)}
            </span>

            {incident.isDemo && (
              <DemoTag />
            )}
          </div>

          <h1>Postmortem</h1>

          <p className="lede">
            {incident.title}
          </p>

          <div className="badge-row">
            <SeverityBadge
              severity={incident.severity}
            />

            <StatusBadge
              status={incident.status}
            />

            {saved && (
              <PostmortemBadge
                status={saved.status}
              />
            )}
          </div>
        </div>

        <div className="header-actions no-print">
          {inReport ? (
            <>
              {/* Admin and Engineer only */}
              {canUpdate && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={openEditor}
                  disabled={actionsBusy}
                >
                  <Icon name="edit" size={16} />

                  Edit
                </button>
              )}

              {/* Export available to all roles */}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleDownload}
                disabled={actionsBusy}
              >
                <Icon name="download" size={16} />

                Markdown
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePrint}
                disabled={actionsBusy}
              >
                <Icon name="print" size={16} />

                Print or save as PDF
              </button>
            </>
          ) : (
            saved &&
            inEditor && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={cancelEditor}
                disabled={actionsBusy}
              >
                Cancel and view report
              </button>
            )
          )}
        </div>
      </div>

      {/* Viewer access notice */}
      {permissions.isViewer && (
        <div
          className="callout no-print"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Viewer access — You can review
          and export existing postmortems.
          Creating, editing and deleting reports
          is restricted.
        </div>
      )}

      {/* Engineer access notice */}
      {permissions.isEngineer && (
        <div
          className="callout no-print"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Engineer access — You can create,
          update and publish reports. Only
          administrators can delete postmortems.
        </div>
      )}

      {/* Saved report */}
      {inReport ? (
        <>
          <div className="no-print">
            <ErrorBox error={saveError} />
          </div>

          <PostmortemReport
            incident={incident}
            postmortem={saved}
          />

          {/* Administrator-only delete action */}
          {canDelete && (
            <div
              className="no-print"
              style={{
                maxWidth: 860,
                margin: '14px auto 0',
                textAlign: 'right',
              }}
            >
              <button
                type="button"
                className="btn btn-quiet btn-sm danger-text"
                onClick={openDelete}
                disabled={actionsBusy}
              >
                <Icon name="trash" size={15} />

                Delete postmortem
              </button>
            </div>
          )}
        </>
      ) : inEditor ? (

        /* Admin and Engineer report editor */
        <form
          onSubmit={handleSave}
          noValidate
        >
          <ErrorBox error={saveError} />

          <fieldset
            disabled={mutationBusy}
            style={{
              border: 0,
              padding: 0,
              margin: 0,
              minWidth: 0,
            }}
          >
            <div className="pm-layout">
              <div className="stack">

                {/* Incident summary */}
                <section className="panel form">
                  <div
                    className="panel-head"
                    style={{ marginBottom: 0 }}
                  >
                    <h2>What happened</h2>
                  </div>

                  <TextField
                    label="Summary"
                    required
                    rows={3}
                    value={form.summary}
                    onChange={setField('summary')}
                    placeholder="A short, factual description of the incident."
                  />

                  <TextField
                    label="Impact"
                    rows={3}
                    value={form.impact}
                    onChange={setField('impact')}
                    placeholder="Who or what was affected, and for how long?"
                  />
                </section>

                {/* Root cause analysis */}
                <section className="panel form">
                  <div
                    className="panel-head"
                    style={{ marginBottom: 0 }}
                  >
                    <h2>Why it happened</h2>
                  </div>

                  <TextField
                    label="Root cause analysis"
                    required
                    rows={4}
                    value={form.rootCause}
                    onChange={setField('rootCause')}
                    placeholder="The underlying cause, not just the symptom."
                  />

                  <TextField
                    label="Contributing factors"
                    rows={3}
                    value={form.contributingFactors}
                    onChange={setField(
                      'contributingFactors'
                    )}
                    hint="Other conditions that made the incident possible or worse."
                  />
                </section>

                {/* Lessons learned */}
                <section className="panel form">
                  <div
                    className="panel-head"
                    style={{ marginBottom: 0 }}
                  >
                    <h2>Lessons learned</h2>
                  </div>

                  <div className="field-row">
                    <TextField
                      label="What went well"
                      rows={4}
                      value={form.whatWentWell}
                      onChange={setField(
                        'whatWentWell'
                      )}
                    />

                    <TextField
                      label="What went wrong"
                      rows={4}
                      value={form.whatWentWrong}
                      onChange={setField(
                        'whatWentWrong'
                      )}
                    />
                  </div>

                  <TextField
                    label="Lessons learned"
                    rows={3}
                    value={form.lessonsLearned}
                    onChange={setField(
                      'lessonsLearned'
                    )}
                    hint="What should the team do differently from now on?"
                  />
                </section>

                {/* Corrective and preventive actions */}
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>
                        Corrective and preventive actions
                      </h2>

                      <div className="sub">
                        <strong>Corrective</strong>
                        {' '}actions fix what broke.
                        {' '}
                        <strong>Preventive</strong>
                        {' '}actions stop it happening again.
                      </div>
                    </div>

                    {form.actionItems.length > 0 && (
                      <span className="muted small">
                        {doneCount} of{' '}
                        {form.actionItems.length} done
                      </span>
                    )}
                  </div>

                  {form.actionItems.length === 0 ? (
                    <p className="muted">
                      No actions yet. Add at least one
                      preventive action so this does
                      not repeat.
                    </p>
                  ) : (
                    <>
                      <div className="action-row action-head">
                        <span />
                        <span>Type</span>
                        <span>Action</span>
                        <span>Owner</span>
                        <span>Due date</span>
                        <span />
                      </div>

                      {form.actionItems.map(
                        (item, index) => (
                          <div
                            key={item._id || index}
                            className="action-row"
                          >
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={(event) =>
                                updateAction(index, {
                                  done:
                                    event.target.checked,
                                })
                              }
                              aria-label={`Action ${index + 1} completed`}
                            />

                            <select
                              value={item.type}
                              onChange={(event) =>
                                updateAction(index, {
                                  type:
                                    event.target.value,
                                })
                              }
                              aria-label={`Action ${index + 1} type`}
                            >
                              {ACTION_TYPES.map(
                                (type) => (
                                  <option key={type}>
                                    {type}
                                  </option>
                                )
                              )}
                            </select>

                            <input
                              value={item.description}
                              onChange={(event) =>
                                updateAction(index, {
                                  description:
                                    event.target.value,
                                })
                              }
                              maxLength={300}
                              placeholder="Describe the action"
                              aria-label={`Action ${index + 1} description`}
                            />

                            <input
                              className="owner"
                              value={item.owner}
                              onChange={(event) =>
                                updateAction(index, {
                                  owner:
                                    event.target.value,
                                })
                              }
                              maxLength={60}
                              placeholder="Owner"
                              aria-label={`Action ${index + 1} owner`}
                            />

                            <input
                              className="due"
                              type="date"
                              value={item.dueDate}
                              onChange={(event) =>
                                updateAction(index, {
                                  dueDate:
                                    event.target.value,
                                })
                              }
                              aria-label={`Action ${index + 1} due date`}
                            />

                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() =>
                                removeAction(index)
                              }
                              aria-label={`Remove action ${index + 1}`}
                            >
                              <Icon name="x" size={16} />
                            </button>
                          </div>
                        )
                      )}
                    </>
                  )}

                  <div
                    className="btn-row"
                    style={{ marginTop: 14 }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        addAction('Corrective')
                      }
                    >
                      <Icon name="plus" size={14} />

                      Corrective action
                    </button>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        addAction('Preventive')
                      }
                    >
                      <Icon name="plus" size={14} />

                      Preventive action
                    </button>
                  </div>
                </section>

                {/* Save controls */}
                <div className="form-actions sticky-actions">
                  {dirty && (
                    <span className="muted small">
                      Unsaved changes
                    </span>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      !canWrite ||
                      actionsBusy
                    }
                  >
                    {saving
                      ? 'Saving...'
                      : saved
                      ? 'Save changes'
                      : 'Create postmortem'}
                  </button>
                </div>
              </div>

              {/* Report settings and timeline */}
              <aside className="stack pm-side">
                <section className="panel">
                  <div className="panel-head">
                    <h2>Report status</h2>
                  </div>

                  <label className="field">
                    <span className="sr-only">
                      Postmortem status
                    </span>

                    <select
                      value={form.status}
                      onChange={setField('status')}
                    >
                      {POSTMORTEM_STATUSES.map(
                        (status) => (
                          <option key={status}>
                            {status}
                          </option>
                        )
                      )}
                    </select>

                    <span className="hint">
                      Draft while writing, In Review
                      when others should read it,
                      Published when final.
                    </span>
                  </label>
                </section>

                {/* Incident timeline remains read-only */}
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Incident timeline</h2>

                      <div className="sub">
                        Added to the report automatically
                      </div>
                    </div>
                  </div>

                  <div className="pm-mini-timeline">
                    <Timeline
                      entries={incident.timeline || []}
                      oldestFirst
                    />
                  </div>
                </section>
              </aside>
            </div>
          </fieldset>
        </form>
      ) : (

        /* Viewer accessing an undocumented incident */
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>No postmortem available yet</h2>

              <div className="sub">
                This incident has not been documented.
              </div>
            </div>
          </div>

          <p className="muted">
            An administrator or engineer must create
            a postmortem before it can be reviewed
            or exported.
          </p>

          <div
            className="btn-row"
            style={{ marginTop: 16 }}
          >
            <Link
              to={`/incidents/${id}`}
              className="btn btn-primary"
            >
              <Icon name="back" size={16} />

              View incident
            </Link>

            <Link
              to="/postmortems"
              className="btn btn-ghost"
            >
              View all postmortems
            </Link>
          </div>
        </section>
      )}

      {/* Administrator-only deletion confirmation */}
      {canDelete &&
        saved &&
        confirmDelete && (
          <ConfirmDialog
            title="Delete this postmortem?"
            message="The postmortem report will be permanently deleted. The incident itself is kept."
            confirmLabel="Delete postmortem"
            onConfirm={handleDelete}
            onCancel={closeDelete}
          />
        )}
    </>
  );
}
