import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import useFetch from '../hooks/useFetch.js';
import { incidentApi, serviceApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges.jsx';

import Modal from '../components/Modal.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';

import {
  EmptyState,
  ErrorBox,
  TableSkeleton,
} from '../components/States.jsx';

import {
  SEVERITIES,
  SORT_OPTIONS,
  STATUSES,
} from '../constants.js';

import {
  formatDateTime,
  incidentRef,
  timeAgo,
} from '../utils/format.js';

const PAGE_SIZES = [10, 20, 50];
const MAX_OFFSET = 10000;

export default function Incidents() {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  const canCreate =
    permissions.canCreateIncident && !isLoggingOut;

  const canEdit =
    permissions.canUpdateIncident && !isLoggingOut;

  const canDelete =
    permissions.canDeleteIncident && !isLoggingOut;

  const hasActions = canEdit || canDelete;

  // Keep filters and pagination in the URL.
  const [params, setParams] = useSearchParams();

  const search = params.get('search') || '';
  const severity = params.get('severity') || '';
  const status = params.get('status') || '';
  const service = params.get('service') || '';
  const sort = params.get('sort') || 'newest';

  const rawLimit = params.get('limit') || '10';

  const limit = ['10', '20', '50'].includes(rawLimit)
    ? Number(rawLimit)
    : 10;

  const rawPage = params.get('page') || '1';
  const requestedPage = Number(rawPage);
  const maxPage = Math.floor(MAX_OFFSET / limit) + 1;

  const page =
    /^[1-9]\d*$/.test(rawPage) &&
    Number.isSafeInteger(requestedPage) &&
    requestedPage <= maxPage
      ? requestedPage
      : 1;

  const [searchText, setSearchText] = useState(search);

  const [showForm, setShowForm] = useState(
    canCreate && params.get('new') === '1'
  );

  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const setParam = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        if (value) {
          next.set(key, String(value));
        } else {
          next.delete(key);
        }

        // Reset pagination when filters or page size change.
        if (key !== 'page' && key !== 'new') {
          next.delete('page');
        }

        next.delete('new');

        return next;
      },
      { replace: true }
    );

  const changePage = (nextPage) => {
    if (
      !Number.isSafeInteger(nextPage) ||
      nextPage < 1 ||
      nextPage > maxPage
    ) {
      return;
    }

    setParam(
      'page',
      nextPage === 1 ? '' : nextPage
    );
  };

  // Handle report shortcuts without allowing unauthorized forms.
  useEffect(() => {
    if (params.get('new') !== '1') {
      return;
    }

    if (canCreate) {
      setShowForm(true);
    }

    const next = new URLSearchParams(params);
    next.delete('new');

    setParams(next, { replace: true });
  }, [params, canCreate, setParams]);

  // Close restricted dialogs if permissions change.
  useEffect(() => {
    if (!canCreate) {
      setShowForm(false);
    }

    if (!canEdit) {
      setEditing(null);
    }

    if (!canDelete) {
      setDeleting(null);
    }
  }, [canCreate, canEdit, canDelete]);

  // Keep search synchronized with the address bar.
  useEffect(() => {
    setSearchText(search);
  }, [search]);

  // Debounce search requests while preserving current filters.
  useEffect(() => {
    const nextSearch = searchText.trim();

    if (nextSearch === search) {
      return undefined;
    }

    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);

      if (nextSearch) {
        next.set('search', nextSearch);
      } else {
        next.delete('search');
      }

      next.delete('page');
      next.delete('new');

      setParams(next, { replace: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchText, search, params, setParams]);

  const { data: services } = useFetch(
    () => serviceApi.list(),
    []
  );

  // Identify the current query to avoid stale results.
  const queryKey = JSON.stringify([
    search,
    severity,
    status,
    service,
    sort,
    page,
    limit,
  ]);

  const {
    data: pageResult,
    loading,
    error,
    reload,
  } = useFetch(
    async () => {
      const response = await incidentApi.listPage({
        search,
        severity,
        status,
        service,
        sort,
        page,
        limit,
      });

      if (
        !Array.isArray(response.data) ||
        !Number.isSafeInteger(response.total) ||
        !Number.isSafeInteger(response.totalPages) ||
        response.total < 0 ||
        response.totalPages < 0 ||
        response.page !== page ||
        response.limit !== limit
      ) {
        throw new Error(
          'Invalid pagination response. Check that the updated backend is running.'
        );
      }

      return {
        ...response,
        queryKey,
      };
    },
    [queryKey]
  );

  const currentResult =
    pageResult?.queryKey === queryKey
      ? pageResult
      : null;

  const incidents = currentResult?.data || [];
  const total = currentResult?.total ?? 0;
  const totalPages = currentResult?.totalPages ?? 0;

  const accessiblePages = Math.min(
    Math.max(1, totalPages),
    maxPage
  );

  const hasFilters = Boolean(
    search || severity || status || service
  );

  const needsPageCorrection =
    Boolean(currentResult) &&
    !loading &&
    !error &&
    page > accessiblePages;

  // Return to the last available page after deletion.
  useEffect(() => {
    if (needsPageCorrection) {
      changePage(accessiblePages);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsPageCorrection, accessiblePages]);

  const firstRecord =
    incidents.length > 0
      ? (page - 1) * limit + 1
      : 0;

  const lastRecord =
    incidents.length > 0
      ? (page - 1) * limit + incidents.length
      : 0;

  const clearFilters = () => {
    setSearchText('');

    setParams(
      limit === 10
        ? {}
        : { limit: String(limit) },
      { replace: true }
    );
  };

  // Permission-aware dialog controls.
  const openCreate = () => {
    if (!canCreate) return;

    setShowForm(true);
  };

  const openEdit = (incident) => {
    if (!canEdit || !incident?._id) return;

    setEditing(incident);
  };

  const openDelete = (incident) => {
    if (!canDelete || !incident?._id) return;

    setDeleting(incident);
  };

  // Mutation handlers also enforce frontend permissions.
  // The backend remains the authoritative security boundary.

  const handleCreate = async (data) => {
    if (!canCreate) {
      throw new Error(
        'You do not have permission to create incidents.'
      );
    }

    const created = await incidentApi.create(data);

    setShowForm(false);

    toast.success('Incident reported');

    navigate(`/incidents/${created._id}`);
  };

  const handleEdit = async (data) => {
    if (!canEdit) {
      throw new Error(
        'You do not have permission to edit incidents.'
      );
    }

    if (!editing?._id) {
      throw new Error('No incident selected.');
    }

    await incidentApi.update(editing._id, data);

    setEditing(null);

    toast.success('Incident updated');

    reload();
  };

  const handleDelete = async () => {
    if (!canDelete) {
      throw new Error(
        'Only administrators can delete incidents.'
      );
    }

    if (!deleting?._id) {
      throw new Error('No incident selected.');
    }

    await incidentApi.remove(deleting._id);

    setDeleting(null);

    toast.success('Incident deleted');

    reload();
  };

  return (
    <>
      {/* Page heading */}
      <div className="page-header">
        <div>
          <h1>Incidents</h1>

          <p className="lede">
            {permissions.isViewer
              ? 'Browse and monitor production incidents.'
              : 'Report, track and resolve production incidents.'}
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
          >
            <Icon name="plus" size={16} />
            Report incident
          </button>
        )}
      </div>

      {/* Viewer access information */}
      {permissions.isViewer && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Viewer access — You can browse,
          search and filter incidents. Creating,
          editing and deleting incidents is restricted.
        </div>
      )}

      <section className="panel flush">

        {/* Search, filtering and sorting */}
        <div className="toolbar">
          <div className="search grow">
            <Icon name="search" size={16} />

            <input
              type="search"
              placeholder="Search title, description or assignee"
              value={searchText}
              onChange={(e) =>
                setSearchText(e.target.value)
              }
              aria-label="Search incidents"
            />
          </div>

          <select
            value={severity}
            onChange={(e) =>
              setParam('severity', e.target.value)
            }
            aria-label="Filter by severity"
          >
            <option value="">
              All severities
            </option>

            {SEVERITIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) =>
              setParam('status', e.target.value)
            }
            aria-label="Filter by status"
          >
            <option value="">
              All statuses
            </option>

            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>

          <select
            value={service}
            onChange={(e) =>
              setParam('service', e.target.value)
            }
            aria-label="Filter by service"
          >
            <option value="">
              All services
            </option>

            {(services || []).map((s) => (
              <option
                key={s._id}
                value={s._id}
              >
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) =>
              setParam(
                'sort',
                e.target.value === 'newest'
                  ? ''
                  : e.target.value
              )
            }
            aria-label="Sort incidents"
          >
            {SORT_OPTIONS.map((o) => (
              <option
                key={o.value}
                value={o.value}
              >
                {o.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-quiet"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Loading, error and empty states */}
        {error && !loading ? (
          <div style={{ padding: 16 }}>
            <ErrorBox
              error={error}
              onRetry={reload}
            />
          </div>
        ) : loading ||
          !currentResult ||
          needsPageCorrection ? (
          <TableSkeleton />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={hasFilters ? 'search' : 'alert'}
            title={
              hasFilters
                ? 'No incidents match your filters'
                : 'No incidents yet'
            }
            text={
              hasFilters
                ? 'Try a different search or clear the filters.'
                : canCreate
                ? 'Report your first incident to start tracking response and resolution.'
                : 'Incidents will appear here when an authorized team member reports them.'
            }
          >
            {hasFilters ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            ) : canCreate ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreate}
              >
                <Icon name="plus" size={16} />
                Report incident
              </button>
            ) : null}
          </EmptyState>
        ) : (

          /* Incident table */
          <div className="table-wrap">
            <table className="table stack-sm">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Incident</th>
                  <th>Status</th>
                  <th>Services</th>
                  <th>Reported</th>
                  <th>Updated</th>

                  {hasActions && (
                    <th className="actions">
                      <span className="sr-only">
                        Actions
                      </span>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {incidents.map((incident) => (
                  <tr
                    key={incident._id}
                    className={`sev-rail rail-${incident.severity.toLowerCase()}`}
                  >
                    <td>
                      <SeverityBadge
                        severity={incident.severity}
                      />
                    </td>

                    <td className="cell-main">
                      <Link
                        to={`/incidents/${incident._id}`}
                        className="row-link"
                      >
                        {incident.title}
                      </Link>{' '}

                      {incident.isDemo && <DemoTag />}

                      <div className="row-sub">
                        <span className="ref">
                          {incidentRef(incident._id)}
                        </span>

                        {incident.assignee
                          ? ` - assigned to ${incident.assignee}`
                          : ' - unassigned'}
                      </div>
                    </td>

                    <td>
                      <StatusBadge
                        status={incident.status}
                      />
                    </td>

                    <td className="cell-hide-sm">
                      {incident.services.length === 0 ? (
                        <span className="muted">
                          None
                        </span>
                      ) : (
                        <div className="chips">
                          {incident.services.map((s) => (
                            <span
                              key={s._id}
                              className="chip"
                            >
                              <span
                                className={`health-dot ${s.healthStatus}`}
                              />

                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td
                      className="muted nowrap cell-hide-sm"
                      title={formatDateTime(
                        incident.createdAt
                      )}
                    >
                      {timeAgo(incident.createdAt)}
                    </td>

                    <td
                      className="muted nowrap cell-hide-sm"
                      title={formatDateTime(
                        incident.updatedAt
                      )}
                    >
                      {timeAgo(incident.updatedAt)}
                    </td>

                    {/* Admin and Engineer actions */}
                    {hasActions && (
                      <td className="actions">
                        <div className="cell-actions">

                          {canEdit && (
                            <button
                              type="button"
                              className="icon-btn sm"
                              aria-label={`Edit ${incident.title}`}
                              title="Edit"
                              onClick={() =>
                                openEdit(incident)
                              }
                            >
                              <Icon
                                name="edit"
                                size={16}
                              />
                            </button>
                          )}

                          {/* Admin-only deletion */}
                          {canDelete && (
                            <button
                              type="button"
                              className="icon-btn sm danger"
                              aria-label={`Delete ${incident.title}`}
                              title="Delete"
                              onClick={() =>
                                openDelete(incident)
                              }
                            >
                              <Icon
                                name="trash"
                                size={16}
                              />
                            </button>
                          )}

                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Server-side pagination controls */}
        <div
          className="toolbar"
          style={{
            borderTop: '1px solid var(--line)',
            borderBottom: 0,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span
            className="muted small"
            aria-live="polite"
          >
            {loading || needsPageCorrection ? (
              'Loading incidents...'
            ) : error || !currentResult ? (
              'Incident count unavailable'
            ) : (
              <>
                Showing {firstRecord}–{lastRecord} of {total}{' '}
                incident{total === 1 ? '' : 's'}
                {hasFilters ? ' (filtered)' : ''}
              </>
            )}
          </span>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <label
              htmlFor="incident-page-size"
              className="muted small"
            >
              Rows per page:
            </label>

            <select
              id="incident-page-size"
              value={limit}
              onChange={(e) =>
                setParam(
                  'limit',
                  e.target.value === '10'
                    ? ''
                    : e.target.value
                )
              }
              aria-label="Rows per page"
            >
              {PAGE_SIZES.map((size) => (
                <option
                  key={size}
                  value={size}
                >
                  {size}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={
                loading ||
                Boolean(error) ||
                !currentResult ||
                needsPageCorrection ||
                page <= 1
              }
              onClick={() =>
                changePage(page - 1)
              }
              aria-label="Previous page"
            >
              Previous
            </button>

            <span
              className="muted small nowrap"
              aria-live="polite"
            >
              {currentResult && !loading && !error
                ? `Page ${totalPages === 0 ? 0 : page} of ${totalPages}`
                : `Page ${page}`}
            </span>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={
                loading ||
                Boolean(error) ||
                !currentResult ||
                needsPageCorrection ||
                page >= accessiblePages
              }
              onClick={() =>
                changePage(page + 1)
              }
              aria-label="Next page"
            >
              Next
            </button>
          </div>

          {currentResult &&
            !loading &&
            !error &&
            totalPages > maxPage && (
              <span className="muted small">
                Refine your filters to access additional
                incidents beyond the pagination limit.
              </span>
            )}
        </div>
      </section>

      {/* Admin and Engineer: Create incident */}
      {canCreate && showForm && (
        <Modal
          title="Report an incident"
          onClose={() => setShowForm(false)}
        >
          <IncidentForm
            services={services || []}
            onSubmit={handleCreate}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {/* Admin and Engineer: Edit incident */}
      {canEdit && editing && (
        <Modal
          title="Edit incident"
          onClose={() => setEditing(null)}
        >
          <IncidentForm
            initial={editing}
            services={services || []}
            onSubmit={handleEdit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* Admin only: Delete incident */}
      {canDelete && deleting && (
        <ConfirmDialog
          title="Delete this incident?"
          message={`"${deleting.title}" will be permanently deleted, together with its timeline and postmortem. This cannot be undone.`}
          confirmLabel="Delete incident"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
