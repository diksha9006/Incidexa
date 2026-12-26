import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import useFetch from '../hooks/useFetch.js';
import { serviceApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  HealthBadge,
} from '../components/Badges.jsx';

import Modal from '../components/Modal.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Icon from '../components/ui/Icon.jsx';

import {
  EmptyState,
  ErrorBox,
  TableSkeleton,
} from '../components/States.jsx';

import { HEALTH_STATUSES } from '../constants.js';

export default function Services() {
  const toast = useToast();

  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  // Only administrators can manage services.
  const canCreate =
    permissions.canCreateService && !isLoggingOut;

  const canEdit =
    permissions.canUpdateService && !isLoggingOut;

  const canDelete =
    permissions.canDeleteService && !isLoggingOut;

  const canManage =
    canCreate || canEdit || canDelete;

  const [params, setParams] = useSearchParams();

  const {
    data: services,
    loading,
    error,
    reload,
  } = useFetch(() => serviceApi.list(), []);

  // null | 'new' | an existing service.
  const [modal, setModal] = useState(
    canCreate && params.get('new') === '1'
      ? 'new'
      : null
  );

  const [deleting, setDeleting] = useState(null);

  const [search, setSearch] = useState('');
  const [health, setHealth] = useState('');

  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const mutationBusy = saving || removing;

  const actionsBusy =
    mutationBusy ||
    Boolean(modal) ||
    Boolean(deleting);

  // Handle the dashboard creation shortcut.
  // Unauthorized users cannot open the form.
  useEffect(() => {
    if (params.get('new') !== '1') {
      return;
    }

    if (canCreate && !actionsBusy) {
      setModal('new');
    }

    const next = new URLSearchParams(params);

    next.delete('new');

    setParams(next, { replace: true });
  }, [
    params,
    canCreate,
    actionsBusy,
    setParams,
  ]);

  // Close restricted dialogs when permissions change.
  useEffect(() => {
    if (modal === 'new' && !canCreate) {
      setModal(null);
    }

    if (
      modal &&
      modal !== 'new' &&
      !canEdit
    ) {
      setModal(null);
    }

    if (!canDelete) {
      setDeleting(null);
    }
  }, [
    modal,
    canCreate,
    canEdit,
    canDelete,
  ]);

  // ========================================
  // PERMISSION-AWARE SERVICE ACTIONS
  // ========================================

  const openCreate = () => {
    if (!canCreate || actionsBusy) {
      return;
    }

    setModal('new');
  };

  const openEdit = (service) => {
    if (
      !canEdit ||
      actionsBusy ||
      !service?._id
    ) {
      return;
    }

    setModal(service);
  };

  const openDelete = (service) => {
    if (
      !canDelete ||
      actionsBusy ||
      !service?._id
    ) {
      return;
    }

    setDeleting(service);
  };

  const closeModal = () => {
    if (saving) return;

    setModal(null);
  };

  const closeDelete = () => {
    if (removing) return;

    setDeleting(null);
  };

  // ========================================
  // CREATE AND UPDATE SERVICE
  // ========================================

  const handleSave = async (data) => {
    if (mutationBusy) {
      throw new Error(
        'Another operation is already in progress.'
      );
    }

    if (!modal) {
      throw new Error(
        'No service form is currently open.'
      );
    }

    if (modal === 'new' && !canCreate) {
      throw new Error(
        'Only administrators can create services.'
      );
    }

    if (modal !== 'new' && !canEdit) {
      throw new Error(
        'Only administrators can edit services.'
      );
    }

    if (modal !== 'new' && !modal._id) {
      throw new Error(
        'No valid service is selected.'
      );
    }

    setSaving(true);

    try {
      if (modal === 'new') {
        await serviceApi.create(data);

        toast.success('Service added');
      } else {
        await serviceApi.update(
          modal._id,
          data
        );

        toast.success('Service updated');
      }

      setModal(null);

      await reload();
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE SERVICE
  // ========================================

  const handleDelete = async () => {
    if (!canDelete) {
      throw new Error(
        'Only administrators can delete services.'
      );
    }

    if (mutationBusy) {
      throw new Error(
        'Another operation is already in progress.'
      );
    }

    if (!deleting?._id) {
      throw new Error(
        'No service selected for deletion.'
      );
    }

    setRemoving(true);

    try {
      await serviceApi.remove(deleting._id);

      setDeleting(null);

      toast.success('Service deleted');

      await reload();
    } finally {
      setRemoving(false);
    }
  };

  // ========================================
  // SEARCH AND HEALTH FILTERING
  // ========================================

  const q = search.trim().toLowerCase();

  const visible = (services || []).filter(
    (service) =>
      (!health ||
        service.healthStatus === health) &&
      (!q ||
        [
          service.name,
          service.description,
          service.owner,
        ].some((field) =>
          (field || '')
            .toLowerCase()
            .includes(q)
        ))
  );

  const filtering = Boolean(q || health);

  const clearFilters = () => {
    setSearch('');
    setHealth('');
  };

  return (
    <>
      {/* Page heading */}
      <div className="page-header">
        <div>
          <h1>Services</h1>

          <p className="lede">
            {canManage
              ? 'The systems your team runs. Health is set by the team and shown across the app.'
              : 'Monitor your team’s systems, service health and associated incidents.'}
          </p>
        </div>

        {/* Administrator only */}
        {canCreate && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
            disabled={actionsBusy}
          >
            <Icon name="plus" size={16} />

            Add service
          </button>
        )}
      </div>

      {/* Read-only service access notice */}
      {!canManage && !isLoggingOut && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}
          {permissions.isViewer
            ? 'Viewer access — You can monitor services and view their details. Service management is restricted to administrators.'
            : 'Engineer access — You can monitor service health and investigate linked incidents. Only administrators can manage service records.'}
        </div>
      )}

      {/* Search and filtering available to all roles */}
      {services && services.length > 0 && (
        <div
          className="panel flush"
          style={{ marginBottom: 16 }}
        >
          <div
            className="toolbar"
            style={{ borderBottom: 0 }}
          >
            <div className="search grow">
              <Icon name="search" size={16} />

              <input
                type="search"
                placeholder="Search by name, description or owner"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                aria-label="Search services"
              />
            </div>

            <select
              value={health}
              onChange={(e) =>
                setHealth(e.target.value)
              }
              aria-label="Filter by health"
            >
              <option value="">
                All health states
              </option>

              {HEALTH_STATUSES.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>

            {filtering && (
              <button
                type="button"
                className="btn btn-quiet"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading and error states */}
      {loading && !services ? (
        <div className="panel flush">
          <TableSkeleton rows={3} />
        </div>
      ) : error ? (
        <ErrorBox
          error={error}
          onRetry={reload}
        />
      ) : !services ? (
        <div className="panel flush">
          <TableSkeleton rows={3} />
        </div>
      ) : services.length === 0 ? (

        /* Empty workspace */
        <div className="panel">
          <EmptyState
            icon="server"
            title="No services yet"
            text={
              canCreate
                ? 'Add the systems you run, then link incidents to them to see which ones fail most.'
                : 'Services will appear here when an administrator registers them.'
            }
          >
            {canCreate && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreate}
                disabled={actionsBusy}
              >
                <Icon name="plus" size={16} />

                Add service
              </button>
            )}
          </EmptyState>
        </div>
      ) : visible.length === 0 ? (

        /* No matching services */
        <div className="panel">
          <EmptyState
            icon="search"
            title="No services match"
            text="Try a different search or health filter."
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </EmptyState>
        </div>
      ) : (

        /* Service monitoring cards */
        <div className="service-grid">
          {visible.map((service) => (
            <article
              key={service._id}
              className={`panel service-card ${service.healthStatus}`}
            >
              <div className="service-top">
                <h3>
                  <Link
                    to={`/services/${service._id}`}
                  >
                    {service.name}
                  </Link>
                </h3>

                <HealthBadge
                  health={service.healthStatus}
                />
              </div>

              <p className="service-desc">
                {service.description || (
                  <span className="muted">
                    No description
                  </span>
                )}
              </p>

              <div className="service-meta">
                <span>
                  Owner: {service.owner || 'Not set'}
                </span>

                <span
                  className={
                    service.activeIncidents
                      ? 'danger-text'
                      : ''
                  }
                >
                  {service.activeIncidents} active
                  incident
                  {service.activeIncidents === 1
                    ? ''
                    : 's'}
                </span>
              </div>

              {/* Demo indicator and role-aware actions */}
              {(service.isDemo ||
                canEdit ||
                canDelete) && (
                <div className="service-actions">
                  {service.isDemo && (
                    <span
                      style={{
                        marginRight: 'auto',
                        alignSelf: 'center',
                        paddingLeft: 6,
                      }}
                    >
                      <DemoTag />
                    </span>
                  )}

                  {/* Administrator only: Edit */}
                  {canEdit && (
                    <button
                      type="button"
                      className="icon-btn sm"
                      aria-label={`Edit ${service.name}`}
                      title="Edit"
                      onClick={() =>
                        openEdit(service)
                      }
                      disabled={actionsBusy}
                    >
                      <Icon
                        name="edit"
                        size={16}
                      />
                    </button>
                  )}

                  {/* Administrator only: Delete */}
                  {canDelete && (
                    <button
                      type="button"
                      className="icon-btn sm danger"
                      aria-label={`Delete ${service.name}`}
                      title="Delete"
                      onClick={() =>
                        openDelete(service)
                      }
                      disabled={actionsBusy}
                    >
                      <Icon
                        name="trash"
                        size={16}
                      />
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Administrator: Create or edit service */}
      {modal &&
        (
          modal === 'new'
            ? canCreate
            : canEdit
        ) && (
          <Modal
            title={
              modal === 'new'
                ? 'Add service'
                : 'Edit service'
            }
            onClose={closeModal}
          >
            <ServiceForm
              key={
                modal === 'new'
                  ? 'new-service'
                  : modal._id
              }
              initial={
                modal === 'new'
                  ? undefined
                  : modal
              }
              onSubmit={handleSave}
              onCancel={closeModal}
            />
          </Modal>
        )}

      {/* Administrator only: Delete confirmation */}
      {canDelete && deleting && (
        <ConfirmDialog
          title="Delete this service?"
          message={`"${deleting.name}" will be deleted and unlinked from ${deleting.activeIncidents ? 'its' : 'any'} incidents. The incidents themselves are kept.`}
          confirmLabel="Delete service"
          onConfirm={handleDelete}
          onCancel={closeDelete}
        />
      )}
    </>
  );
}
