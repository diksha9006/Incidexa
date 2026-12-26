import { useState } from 'react';
import { Link } from 'react-router-dom';

import useFetch from '../hooks/useFetch.js';

import {
  incidentApi,
  postmortemApi,
} from '../services/api.js';

import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  PostmortemBadge,
  SeverityBadge,
} from '../components/Badges.jsx';

import Icon from '../components/ui/Icon.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';

import {
  EmptyState,
  ErrorBox,
  TableSkeleton,
} from '../components/States.jsx';

import { POSTMORTEM_STATUSES } from '../constants.js';

import {
  formatDuration,
  incidentRef,
  timeAgo,
} from '../utils/format.js';

export default function Postmortems() {
  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  // Admin and Engineer can create and update reports.
  const canCreate =
    permissions.canCreatePostmortem && !isLoggingOut;

  const canEdit =
    permissions.canUpdatePostmortem && !isLoggingOut;

  const canView =
    permissions.canViewPostmortems && !isLoggingOut;

  const [filter, setFilter] = useState('All');

  // ========================================
  // FETCH POSTMORTEMS
  // ========================================

  const pm = useFetch(
    () => postmortemApi.list(),
    []
  );

  // Preserve Feature 1:
  // Fetch all resolved incidents across paginated responses.
  const resolved = useFetch(
    () => incidentApi.listAll({
      status: 'Resolved',
    }),
    []
  );

  const loading =
    (pm.loading && !pm.data) ||
    (resolved.loading && !resolved.data);

  const error =
    pm.error || resolved.error;

  const reloadAll = () => {
    pm.reload();
    resolved.reload();
  };

  // ========================================
  // POSTMORTEM DATA
  // ========================================

  // Ignore orphaned reports whose incident is unavailable.
  const reports = (pm.data || []).filter(
    (report) => report.incident?._id
  );

  const documented = new Set(
    reports.map(
      (report) => String(report.incident._id)
    )
  );

  // Resolved incidents awaiting documentation.
  const waiting = (resolved.data || []).filter(
    (incident) =>
      !documented.has(String(incident._id))
  );

  // Filter existing reports by status.
  const shown = reports.filter(
    (report) =>
      filter === 'All' ||
      report.status === filter
  );

  const handleFilterChange = (status) => {
    if (
      status === 'All' ||
      POSTMORTEM_STATUSES.includes(status)
    ) {
      setFilter(status);
    }
  };

  return (
    <>
      {/* Page heading */}
      <div className="page-header">
        <div>
          <h1>Postmortems</h1>

          <p className="lede">
            {canCreate
              ? 'Written reviews of what went wrong and what the team will change. Start one from a resolved incident.'
              : 'Review incident findings, root causes, lessons learned and follow-up actions across your team.'}
          </p>
        </div>
      </div>

      {/* Viewer access notice */}
      {permissions.isViewer && !isLoggingOut && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Viewer access — You can review existing
          postmortems, report statuses and action-item
          progress. Creating, editing and deleting
          reports is restricted.
        </div>
      )}

      {/* Engineer access notice */}
      {permissions.isEngineer && !isLoggingOut && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Engineer access — You can create and
          update postmortems, document findings and
          manage follow-up actions. Only administrators
          can delete reports.
        </div>
      )}

      {/* Error and loading states */}
      {error ? (
        <ErrorBox
          error={error}
          onRetry={reloadAll}
        />
      ) : loading || !pm.data || !resolved.data ? (
        <div className="panel flush">
          <TableSkeleton />
        </div>
      ) : (
        <div className="stack">

          {/* Resolved incidents awaiting postmortems */}
          {waiting.length > 0 && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Waiting for a postmortem</h2>

                  <div className="sub">
                    {waiting.length} resolved incident
                    {waiting.length === 1 ? '' : 's'}
                    {' not documented yet'}
                  </div>
                </div>
              </div>

              {/* Explain the read-only waiting list */}
              {!canCreate && !isLoggingOut && (
                <p
                  className="muted small"
                  style={{ marginBottom: 12 }}
                >
                  These incidents are awaiting documentation
                  by an administrator or engineer.
                </p>
              )}

              <div className="list-rows">
                {waiting.map((incident) => (
                  <div
                    key={incident._id}
                    className="list-row"
                  >
                    <SeverityBadge
                      severity={incident.severity}
                    />

                    <div className="grow">
                      <Link
                        to={`/incidents/${incident._id}`}
                        className="title"
                      >
                        {incident.title}
                      </Link>

                      <span className="muted small">
                        <span className="ref">
                          {incidentRef(incident._id)}
                        </span>

                        {' - resolved '}

                        {incident.resolvedAt
                          ? timeAgo(incident.resolvedAt)
                          : 'date unavailable'}
                      </span>
                    </div>

                    {/* Admin and Engineer only */}
                    {canCreate ? (
                      <Link
                        to={`/incidents/${incident._id}/postmortem`}
                        className="btn btn-ghost btn-sm"
                      >
                        <Icon
                          name="doc"
                          size={15}
                        />

                        Write postmortem
                      </Link>
                    ) : (
                      <span className="muted small">
                        Awaiting report
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Existing postmortem reports */}
          <section className="panel flush">
            <div className="panel-head">
              <h2>All postmortems</h2>

              <SegmentedControl
                label="Filter by status"
                value={filter}
                options={[
                  'All',
                  ...POSTMORTEM_STATUSES,
                ]}
                onChange={handleFilterChange}
              />
            </div>

            {/* No existing reports */}
            {reports.length === 0 ? (
              <EmptyState
                icon="doc"
                title="No postmortems yet"
                text={
                  canCreate
                    ? 'Resolve an incident, then document its root cause, lessons learned and follow-up actions.'
                    : 'Postmortems will appear here when an administrator or engineer creates a report.'
                }
              >
                {!isLoggingOut && (
                  <Link
                    to="/incidents"
                    className="btn btn-primary"
                  >
                    {canCreate
                      ? 'Go to incidents'
                      : 'View incidents'}
                  </Link>
                )}
              </EmptyState>
            ) : shown.length === 0 ? (

              /* No reports match the selected status */
              <EmptyState
                icon="search"
                title={`No ${filter} postmortems`}
                text="No reports match the selected status."
              >
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFilter('All')}
                >
                  View all postmortems
                </button>
              </EmptyState>
            ) : (

              /* Existing postmortem table */
              <div
                className="table-wrap"
                style={{ marginTop: 12 }}
              >
                <table className="table stack-sm">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Incident</th>
                      <th>Report status</th>
                      <th>Actions done</th>
                      <th>Updated</th>
                    </tr>
                  </thead>

                  <tbody>
                    {shown.map((report) => {
                      const incident = report.incident;

                      const actionItems =
                        Array.isArray(report.actionItems)
                          ? report.actionItems
                          : [];

                      const total = actionItems.length;

                      const done = actionItems.filter(
                        (action) => action.done
                      ).length;

                      const resolveMs =
                        incident.resolvedAt &&
                        incident.createdAt
                          ? new Date(incident.resolvedAt) -
                            new Date(incident.createdAt)
                          : null;

                      const severityClass = String(
                        incident.severity || ''
                      ).toLowerCase();

                      return (
                        <tr
                          key={report._id}
                          className={`sev-rail rail-${severityClass}`}
                        >
                          {/* Incident severity */}
                          <td>
                            <SeverityBadge
                              severity={incident.severity}
                            />
                          </td>

                          {/* Existing report navigation */}
                          <td className="cell-main">
                            {canView ? (
                              <Link
                                to={`/incidents/${incident._id}/postmortem`}
                                className="row-link"
                                title={
                                  canEdit
                                    ? 'Open postmortem'
                                    : 'View postmortem'
                                }
                              >
                                {incident.title}
                              </Link>
                            ) : (
                              <span className="row-link">
                                {incident.title}
                              </span>
                            )}

                            {' '}

                            {report.isDemo && (
                              <DemoTag />
                            )}

                            <div className="row-sub">
                              <span className="ref">
                                {incidentRef(incident._id)}
                              </span>

                              {resolveMs !== null &&
                                Number.isFinite(resolveMs) &&
                                resolveMs >= 0 &&
                                ` - resolved in ${formatDuration(resolveMs)}`}
                            </div>
                          </td>

                          {/* Report status */}
                          <td>
                            <PostmortemBadge
                              status={report.status}
                            />
                          </td>

                          {/* Action-item completion progress */}
                          <td style={{ minWidth: 140 }}>
                            {total === 0 ? (
                              <span className="muted">
                                No actions
                              </span>
                            ) : (
                              <>
                                <div
                                  className="progress"
                                  role="progressbar"
                                  aria-label="Completed action items"
                                  aria-valuemin={0}
                                  aria-valuemax={total}
                                  aria-valuenow={done}
                                >
                                  <span
                                    style={{
                                      width: `${(done / total) * 100}%`,
                                    }}
                                  />
                                </div>

                                <div
                                  className="muted small"
                                  style={{ marginTop: 4 }}
                                >
                                  {done} of {total}
                                </div>
                              </>
                            )}
                          </td>

                          {/* Last updated timestamp */}
                          <td className="muted nowrap">
                            {report.updatedAt
                              ? timeAgo(report.updatedAt)
                              : 'Unavailable'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
