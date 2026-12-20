import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { serviceApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { DemoTag, HealthBadge } from '../components/Badges.jsx';
import Modal from '../components/Modal.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';
import { EmptyState, ErrorBox, TableSkeleton } from '../components/States.jsx';
import { HEALTH_STATUSES } from '../constants.js';

export default function Services() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { data: services, loading, error, reload } = useFetch(() => serviceApi.list(), []);
  const [modal, setModal] = useState(params.get('new') === '1' ? 'new' : null); // null | 'new' | a service being edited
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');
  const [health, setHealth] = useState('');

  // "?new=1" (from the dashboard) opens the form once, then is removed from the address.
  useEffect(() => {
    if (params.get('new') === '1') {
      setModal('new');
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const handleSave = async (data) => {
    if (modal === 'new') {
      await serviceApi.create(data);
      toast.success('Service added');
    } else {
      await serviceApi.update(modal._id, data);
      toast.success('Service updated');
    }
    setModal(null);
    reload();
  };

  const handleDelete = async () => {
    await serviceApi.remove(deleting._id);
    setDeleting(null);
    toast.success('Service deleted');
    reload();
  };

  const q = search.trim().toLowerCase();
  const visible = (services || []).filter(
    (s) =>
      (!health || s.healthStatus === health) &&
      (!q || [s.name, s.description, s.owner].some((field) => (field || '').toLowerCase().includes(q)))
  );
  const filtering = Boolean(q || health);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Services</h1>
          <p className="lede">The systems your team runs. Health is set by the team and shown across the app.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('new')}><Icon name="plus" size={16} />Add service</button>
      </div>

      {services && services.length > 0 && (
        <div className="panel flush" style={{ marginBottom: 16 }}>
          <div className="toolbar" style={{ borderBottom: 0 }}>
            <div className="search grow">
              <Icon name="search" size={16} />
              <input type="search" placeholder="Search by name, description or owner" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search services" />
            </div>
            <select value={health} onChange={(e) => setHealth(e.target.value)} aria-label="Filter by health">
              <option value="">All health states</option>
              {HEALTH_STATUSES.map((h) => <option key={h}>{h}</option>)}
            </select>
            {filtering && <button className="btn btn-quiet" onClick={() => { setSearch(''); setHealth(''); }}>Clear filters</button>}
          </div>
        </div>
      )}

      {loading && !services ? (
        <div className="panel flush"><TableSkeleton rows={3} /></div>
      ) : error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : services.length === 0 ? (
        <div className="panel">
          <EmptyState icon="server" title="No services yet" text="Add the systems you run, then link incidents to them to see which ones fail most.">
            <button className="btn btn-primary" onClick={() => setModal('new')}><Icon name="plus" size={16} />Add service</button>
          </EmptyState>
        </div>
      ) : visible.length === 0 ? (
        <div className="panel"><EmptyState icon="search" title="No services match" text="Try a different search or health filter." /></div>
      ) : (
        <div className="service-grid">
          {visible.map((service) => (
            <article key={service._id} className={`panel service-card ${service.healthStatus}`}>
              <div className="service-top">
                <h3><Link to={`/services/${service._id}`}>{service.name}</Link></h3>
                <HealthBadge health={service.healthStatus} />
              </div>
              <p className="service-desc">{service.description || <span className="muted">No description</span>}</p>
              <div className="service-meta">
                <span>Owner: {service.owner || 'Not set'}</span>
                <span className={service.activeIncidents ? 'danger-text' : ''}>
                  {service.activeIncidents} active incident{service.activeIncidents === 1 ? '' : 's'}
                </span>
              </div>
              <div className="service-actions">
                {service.isDemo && <span style={{ marginRight: 'auto', alignSelf: 'center', paddingLeft: 6 }}><DemoTag /></span>}
                <button className="icon-btn sm" aria-label={`Edit ${service.name}`} title="Edit" onClick={() => setModal(service)}><Icon name="edit" size={16} /></button>
                <button className="icon-btn sm danger" aria-label={`Delete ${service.name}`} title="Delete" onClick={() => setDeleting(service)}><Icon name="trash" size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={modal === 'new' ? 'Add service' : 'Edit service'} onClose={() => setModal(null)}>
          <ServiceForm initial={modal === 'new' ? undefined : modal} onSubmit={handleSave} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this service?"
          message={`"${deleting.name}" will be deleted and unlinked from ${deleting.activeIncidents ? 'its' : 'any'} incidents. The incidents themselves are kept.`}
          confirmLabel="Delete service"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
