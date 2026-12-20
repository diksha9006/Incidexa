import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { incidentApi, serviceApi, parseError } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { DemoTag, HealthBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import Modal from '../components/Modal.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import Icon from '../components/ui/Icon.jsx';
import { EmptyState, ErrorBox, Loading, TableSkeleton } from '../components/States.jsx';
import { HEALTH_STATUSES } from '../constants.js';
import { formatDate, incidentRef, timeAgo } from '../utils/format.js';

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: service, loading, error, reload } = useFetch(() => serviceApi.get(id), [id]);
  const { data: incidents, loading: loadingIncidents, error: incidentsError, reload: reloadIncidents } = useFetch(
    () => incidentApi.list({ service: id }),
    [id]
  );

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingHealth, setSavingHealth] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [filter, setFilter] = useState('All');

  if (loading && !service) return <Loading text="Loading service..." />;
  if (error) {
    return (
      <>
        <Link to="/services" className="back-link"><Icon name="back" size={16} />Back to services</Link>
        <ErrorBox error={error} onRetry={error.status === 404 ? undefined : reload} />
      </>
    );
  }

  const handleHealth = async (healthStatus) => {
    setSavingHealth(true);
    setActionError(null);
    try {
      await serviceApi.update(id, { healthStatus });
      toast.success(`Health set to ${healthStatus}`);
      await reload();
    } catch (err) {
      setActionError(parseError(err));
    } finally {
      setSavingHealth(false);
    }
  };

  const handleEdit = async (data) => {
    await serviceApi.update(id, data);
    setEditing(false);
    toast.success('Service updated');
    reload();
  };

  const handleDelete = async () => {
    await serviceApi.remove(id);
    toast.success('Service deleted');
    navigate('/services');
  };

  const shown = (incidents || []).filter(
    (i) => filter === 'All' || (filter === 'Active' ? i.status !== 'Resolved' : i.status === 'Resolved')
  );

  return (
    <>
      <Link to="/services" className="back-link"><Icon name="back" size={16} />Back to services</Link>

      <div className="page-header">
        <div>
          <div className="page-title-line">{service.isDemo && <DemoTag />}</div>
          <h1>{service.name}</h1>
          <p className="lede">{service.description || 'No description yet.'}</p>
          <div className="badge-row">
            <HealthBadge health={service.healthStatus} />
            <span className="muted small">Owner: {service.owner || 'not set'} - added {formatDate(service.createdAt)}</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={() => setEditing(true)}><Icon name="edit" size={16} />Edit</button>
          <button className="btn btn-ghost" onClick={() => setDeleting(true)}><Icon name="trash" size={16} />Delete</button>
        </div>
      </div>

      <ErrorBox error={actionError} />

      <div className="grid-even">
        <section className="panel">
          <div className="panel-head">
            <div><h2>Health</h2><div className="sub">Set by the team and shown on the dashboard</div></div>
          </div>
          <SegmentedControl label="Service health" variant="health" value={service.healthStatus} options={HEALTH_STATUSES} onChange={handleHealth} disabled={savingHealth} />
        </section>
        <section className="panel stat-strip" style={{ gridTemplateColumns: 'repeat(2, minmax(0,1fr))', marginBottom: 0 }}>
          <div className="stat"><div className="stat-label">Active incidents</div><div className={`stat-value ${service.activeIncidents ? 'danger-text' : ''}`}>{service.activeIncidents}</div><div className="stat-hint">Open or investigating</div></div>
          <div className="stat"><div className="stat-label">All incidents</div><div className="stat-value">{service.totalIncidents}</div><div className="stat-hint">Ever linked to this service</div></div>
        </section>
      </div>

      <section className="panel flush">
        <div className="panel-head">
          <h2>Linked incidents</h2>
          <SegmentedControl label="Filter incidents" value={filter} options={['All', 'Active', 'Resolved']} onChange={setFilter} />
        </div>
        {loadingIncidents && !incidents ? (
          <TableSkeleton rows={3} />
        ) : incidentsError ? (
          <div style={{ padding: 16 }}><ErrorBox error={incidentsError} onRetry={reloadIncidents} /></div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon="shield"
            title={incidents.length === 0 ? 'No incidents for this service' : `No ${filter.toLowerCase()} incidents`}
            text={incidents.length === 0 ? 'Incidents you link to this service will be listed here.' : undefined}
          >
            {incidents.length === 0 && <Link to="/incidents?new=1" className="btn btn-primary"><Icon name="plus" size={16} />Report incident</Link>}
          </EmptyState>
        ) : (
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="table stack-sm">
              <thead><tr><th>Severity</th><th>Incident</th><th>Status</th><th>Reported</th></tr></thead>
              <tbody>
                {shown.map((i) => (
                  <tr key={i._id} className={`sev-rail rail-${i.severity.toLowerCase()}`}>
                    <td><SeverityBadge severity={i.severity} /></td>
                    <td className="cell-main">
                      <Link to={`/incidents/${i._id}`} className="row-link">{i.title}</Link>
                      <div className="ref">{incidentRef(i._id)}</div>
                    </td>
                    <td><StatusBadge status={i.status} /></td>
                    <td className="muted nowrap">{timeAgo(i.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <Modal title="Edit service" onClose={() => setEditing(false)}>
          <ServiceForm initial={service} onSubmit={handleEdit} onCancel={() => setEditing(false)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this service?"
          message={`"${service.name}" will be deleted and unlinked from its ${service.totalIncidents} incident${service.totalIncidents === 1 ? '' : 's'}. The incidents themselves are kept.`}
          confirmLabel="Delete service"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
    </>
  );
}
