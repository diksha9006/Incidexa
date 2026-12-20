import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { incidentApi, serviceApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { DemoTag, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import Modal from '../components/Modal.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';
import { EmptyState, ErrorBox, TableSkeleton } from '../components/States.jsx';
import { SEVERITIES, SORT_OPTIONS, STATUSES } from '../constants.js';
import { formatDateTime, incidentRef, timeAgo } from '../utils/format.js';

export default function Incidents() {
  const navigate = useNavigate();
  const toast = useToast();
  // Filters live in the address bar (?severity=High&status=Open) so a refresh keeps them
  // and other pages can link straight to a filtered list.
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const severity = params.get('severity') || '';
  const status = params.get('status') || '';
  const service = params.get('service') || '';
  const sort = params.get('sort') || 'newest';

  const [searchText, setSearchText] = useState(search);
  const [showForm, setShowForm] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const setParam = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('new');
        return next;
      },
      { replace: true }
    );

  // "?new=1" (from the top bar or the dashboard) opens the form once, then is removed.
  useEffect(() => {
    if (params.get('new') === '1') {
      setShowForm(true);
      setParam('new', '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // Keep the box in sync when the top-bar search sends us here, and wait 300ms after typing.
  useEffect(() => setSearchText(search), [search]);
  useEffect(() => {
    if (searchText === search) return undefined;
    const timer = setTimeout(() => setParam('search', searchText.trim()), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const { data: services } = useFetch(() => serviceApi.list(), []);
  const { data: incidents, loading, error, reload } = useFetch(
    () => incidentApi.list({ search, severity, status, service, sort }),
    [search, severity, status, service, sort]
  );

  const hasFilters = Boolean(search || severity || status || service);
  const clearFilters = () => {
    setSearchText('');
    setParams({}, { replace: true });
  };

  const handleCreate = async (data) => {
    const created = await incidentApi.create(data);
    toast.success('Incident reported');
    navigate(`/incidents/${created._id}`);
  };

  const handleEdit = async (data) => {
    await incidentApi.update(editing._id, data);
    setEditing(null);
    toast.success('Incident updated');
    reload();
  };

  const handleDelete = async () => {
    await incidentApi.remove(deleting._id);
    setDeleting(null);
    toast.success('Incident deleted');
    reload();
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="lede">Report, track and resolve production incidents.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Icon name="plus" size={16} />Report incident
        </button>
      </div>

      <section className="panel flush">
        <div className="toolbar">
          <div className="search grow">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search title, description or assignee"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search incidents"
            />
          </div>
          <select value={severity} onChange={(e) => setParam('severity', e.target.value)} aria-label="Filter by severity">
            <option value="">All severities</option>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={status} onChange={(e) => setParam('status', e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={service} onChange={(e) => setParam('service', e.target.value)} aria-label="Filter by service">
            <option value="">All services</option>
            {(services || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'newest' ? '' : e.target.value)} aria-label="Sort incidents">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {hasFilters && <button className="btn btn-quiet" onClick={clearFilters}>Clear filters</button>}
        </div>

        {loading && !incidents ? (
          <TableSkeleton />
        ) : error ? (
          <div style={{ padding: 16 }}><ErrorBox error={error} onRetry={reload} /></div>
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={hasFilters ? 'search' : 'alert'}
            title={hasFilters ? 'No incidents match your filters' : 'No incidents yet'}
            text={hasFilters ? 'Try a different search or clear the filters.' : 'Report your first incident to start tracking response and resolution.'}
          >
            {hasFilters ? (
              <button className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
            ) : (
              <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={16} />Report incident</button>
            )}
          </EmptyState>
        ) : (
          <>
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
                    <th className="actions"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((incident) => (
                    <tr key={incident._id} className={`sev-rail rail-${incident.severity.toLowerCase()}`}>
                      <td><SeverityBadge severity={incident.severity} /></td>
                      <td className="cell-main">
                        <Link to={`/incidents/${incident._id}`} className="row-link">{incident.title}</Link>{' '}
                        {incident.isDemo && <DemoTag />}
                        <div className="row-sub">
                          <span className="ref">{incidentRef(incident._id)}</span>
                          {incident.assignee ? ` - assigned to ${incident.assignee}` : ' - unassigned'}
                        </div>
                      </td>
                      <td><StatusBadge status={incident.status} /></td>
                      <td className="cell-hide-sm">
                        {incident.services.length === 0 ? (
                          <span className="muted">None</span>
                        ) : (
                          <div className="chips">
                            {incident.services.map((s) => (
                              <span key={s._id} className="chip"><span className={`health-dot ${s.healthStatus}`} />{s.name}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="muted nowrap cell-hide-sm" title={formatDateTime(incident.createdAt)}>{timeAgo(incident.createdAt)}</td>
                      <td className="muted nowrap cell-hide-sm" title={formatDateTime(incident.updatedAt)}>{timeAgo(incident.updatedAt)}</td>
                      <td className="actions">
                        <div className="cell-actions">
                          <button className="icon-btn sm" aria-label={`Edit ${incident.title}`} title="Edit" onClick={() => setEditing(incident)}>
                            <Icon name="edit" size={16} />
                          </button>
                          <button className="icon-btn sm danger" aria-label={`Delete ${incident.title}`} title="Delete" onClick={() => setDeleting(incident)}>
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="toolbar" style={{ borderTop: '1px solid var(--line)', borderBottom: 0 }}>
              <span className="muted small">
                Showing {incidents.length} incident{incidents.length === 1 ? '' : 's'}{hasFilters ? ' (filtered)' : ''}
              </span>
            </div>
          </>
        )}
      </section>

      {showForm && (
        <Modal title="Report an incident" onClose={() => setShowForm(false)}>
          <IncidentForm services={services || []} onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
      {editing && (
        <Modal title="Edit incident" onClose={() => setEditing(null)}>
          <IncidentForm initial={editing} services={services || []} onSubmit={handleEdit} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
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
