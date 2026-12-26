import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import useFetch from '../hooks/useFetch.js';

import {
  incidentApi,
  serviceApi,
  parseError,
} from '../services/api.js';

import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  DemoTag,
  HealthBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges.jsx';

import Modal from '../components/Modal.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import Icon from '../components/ui/Icon.jsx';

import {
  EmptyState,
  ErrorBox,
  Loading,
  TableSkeleton,
} from '../components/States.jsx';

import { HEALTH_STATUSES } from '../constants.js';

import {
  formatDate,
  incidentRef,
  timeAgo,
} from '../utils/format.js';

// Reset service-specific state when the route changes.
export default function ServiceDetail() {
  const { id } = useParams();

  return (
    <ServiceDetailContent
      key={id}
      id={id}
    />
  );
}

function ServiceDetailContent({ id }) {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    permissions,
    isLoggingOut,
  } = useAuth();

  // Administrator-only service management.
  const canEdit =
    permissions.canUpdateService && !isLoggingOut;

  const canDelete =
    permissions.canDeleteService && !isLoggingOut;

  const canReportIncident =
    permissions.canCreateIncident && !isLoggingOut;

  const canManage = canEdit || canDelete;

  // ========================================
  // FETCH SERVICE DETAILS
  // ========================================

  const {
    data: service,
    loading,
    error,
    reload,
  } = useFetch(
    () => serviceApi.get(id),
    [id]
  );

  // Preserve Feature 1:
  // Fetch all linked incidents across paginated responses.
  const {
    data: incidents,
    loading: loadingIncidents,
    error: incidentsError,
    reload: reloadIncidents,
  } = useFetch(
    () => incidentApi.listAll({ service: id }),
    [id]
  );

  // ========================================
  // LOCAL STATE
  // ========================================

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [savingHealth, setSavingHealth] = useState(false);
  const [savingService, setSavingService] = useState(false);
  const [removingService, setRemovingService] = useState(false);

  const [actionError, setActionError] = useState(null);

  const [filter, setFilter] = useState('All');

  const mutationBusy =
    savingHealth ||
    savingService ||
    removingService;

  const actionsBusy =
    mutationBusy ||
    editing ||
    deleting;

  // Close restricted dialogs when permissions change.
  useEffect(() => {
    if (!canEdit) {
      setEditing(false);
      setActionError(null);
    }

    if (!canDelete) {
      setDeleting(false);
    }
  }, [canEdit, canDelete]);

  // ========================================
  // LOADING AND ERROR STATES
  // ========================================

  if (loading && !service) {
    return (
      <Loading text="Loading service..." />
    );
  }

  if (error) {
    return (
      <>
        <Link
          to="/services"
          className="back-link"
        >
          <Icon name="back" size={16} />

          Back to services
        </Link>

        <ErrorBox
          error={error}
          onRetry={
            error.status === 404
              ? undefined
              : reload
          }
        />
      </>
    );
  }

  if (!service || service._id !== id) {
    return (
      <Loading text="Loading service..." />
    );
  }

  // ========================================
  // PERMISSION-AWARE DIALOG CONTROLS
  // ========================================

  const openEdit = () => {
    if (!canEdit || actionsBusy) {
      return;
    }

    setEditing(true);
  };

  const openDelete = () => {
    if (!canDelete || actionsBusy) {
      return;
    }

    setDeleting(true);
  };

  const closeEdit = () => {
    if (savingService) {
      return;
    }

    setEditing(false);
  };

  const closeDelete = () => {
    if (removingService) {
      return;
    }

    setDeleting(false);
  };

  // ========================================
  // CHANGE SERVICE HEALTH
  // ========================================

  const handleHealth = async (healthStatus) => {
    if (!canEdit || actionsBusy) {
      return;
    }

    if (
      !HEALTH_STATUSES.includes(healthStatus) ||
      healthStatus === service.healthStatus
    ) {
      return;
    }

    setSavingHealth(true);
    setActionError(null);

    try {
      await serviceApi.update(id, {
        healthStatus,
      });

      toast.success(
        `Health set to ${healthStatus}`
      );

      await reload();
    } catch (err) {
      setActionError(parseError(err));
    } finally {
      setSavingHealth(false);
    }
  };

  // ========================================
  // EDIT SERVICE
  // ========================================

  const handleEdit = async (data) => {
    if (!canEdit) {
      throw new Error(
        'Only administrators can edit services.'
      );
    }

    if (!editing || mutationBusy) {
      throw new Error(
        'Another operation is already in progress or the edit form is closed.'
      );
    }

    setSavingService(true);
    setActionError(null);

    try {
      await serviceApi.update(id, data);

      setEditing(false);

      toast.success('Service updated');

      await reload();
    } finally {
      setSavingService(false);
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

    if (!deleting || mutationBusy) {
      throw new Error(
        'Another operation is already in progress or deletion has not been confirmed.'
      );
    }

    setRemovingService(true);

    try {
      await serviceApi.remove(id);

      setDeleting(false);

      toast.success('Service deleted');

      navigate('/services');
    } finally {
      setRemovingService(false);
    }
  };

  // ========================================
  // LINKED INCIDENT FILTERING
  // ========================================

  const linkedIncidents = incidents || [];

  const shown = linkedIncidents.filter(
    (incident) =>
      filter === 'All' ||
      (
        filter === 'Active'
          ? incident.status !== 'Resolved'
          : incident.status === 'Resolved'
      )
  );

  return (
    <>
      {/* Back navigation */}
      <Link
        to="/services"
        className="back-link"
      >
        <Icon name="back" size={16} />

        Back to services
      </Link>

      {/* Service heading */}
      <div className="page-header">
        <div>
          <div className="page-title-line">
            {service.isDemo && <DemoTag />}
          </div>

          <h1>{service.name}</h1>

          <p className="lede">
            {service.description ||
              'No description yet.'}
          </p>

          <div className="badge-row">
            <HealthBadge
              health={service.healthStatus}
            />

            <span className="muted small">
              Owner: {service.owner || 'not set'}
              {' - added '}
              {formatDate(service.createdAt)}
            </span>
          </div>
        </div>

        {/* Administrator-only management actions */}
        {canManage && (
          <div className="header-actions">
            {canEdit && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={openEdit}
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
                onClick={openDelete}
                disabled={actionsBusy}
              >
                <Icon name="trash" size={16} />

                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {/* Role-specific service access notice */}
      {!canManage && !isLoggingOut && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}
          {permissions.isViewer
            ? 'Viewer access — You can review service details, health and linked incidents. Changes are restricted.'
            : 'Engineer access — You can monitor this service and investigate linked incidents. Service configuration and health changes are restricted to administrators.'}
        </div>
      )}

      <ErrorBox error={actionError} />

      <div className="grid-even">

        {/* Service health */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Health</h2>

              <div className="sub">
                {canEdit
                  ? 'Set by administrators and shown on the dashboard'
                  : 'Current service health reported on the dashboard'}
              </div>
            </div>
          </div>

          {/* Administrator can change health */}
          {canEdit ? (
            <SegmentedControl
              label="Service health"
              variant="health"
              value={service.healthStatus}
              options={HEALTH_STATUSES}
              onChange={handleHealth}
              disabled={actionsBusy}
            />
          ) : (
            /* Engineer and Viewer: read-only health */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 10,
              }}
            >
              <HealthBadge
                health={service.healthStatus}
              />

              <p className="muted small">
                {service.healthStatus === 'Operational'
                  ? 'This service is currently reporting normal operation.'
                  : service.healthStatus === 'Degraded'
                  ? 'This service is currently reporting reduced performance.'
                  : service.healthStatus === 'Outage'
                  ? 'This service is currently reporting an outage.'
                  : 'The current service health is displayed above.'}
              </p>
            </div>
          )}
        </section>

        {/* Service statistics */}
        <section
          className="panel stat-strip"
          style={{
            gridTemplateColumns:
              'repeat(2, minmax(0,1fr))',
            marginBottom: 0,
          }}
        >
          <div className="stat">
            <div className="stat-label">
              Active incidents
            </div>

            <div
              className={`stat-value ${
                service.activeIncidents
                  ? 'danger-text'
                  : ''
              }`}
            >
              {service.activeIncidents}
            </div>

            <div className="stat-hint">
              Open or investigating
            </div>
          </div>

          <div className="stat">
            <div className="stat-label">
              All incidents
            </div>

            <div className="stat-value">
              {service.totalIncidents}
            </div>

            <div className="stat-hint">
              Ever linked to this service
            </div>
          </div>
        </section>
      </div>

      {/* Linked incidents available to all roles */}
      <section className="panel flush">
        <div className="panel-head">
          <h2>Linked incidents</h2>

          <SegmentedControl
            label="Filter incidents"
            value={filter}
            options={[
              'All',
              'Active',
              'Resolved',
            ]}
            onChange={setFilter}
          />
        </div>

        {/* Loading state */}
        {loadingIncidents && !incidents ? (
          <TableSkeleton rows={3} />
        ) : incidentsError ? (

          /* Linked incident request error */
          <div style={{ padding: 16 }}>
            <ErrorBox
              error={incidentsError}
              onRetry={reloadIncidents}
            />
          </div>
        ) : !incidents ? (
          <TableSkeleton rows={3} />
        ) : shown.length === 0 ? (

          /* Empty or filtered incident list */
          <EmptyState
            icon="shield"
            title={
              linkedIncidents.length === 0
                ? 'No incidents for this service'
                : `No ${filter.toLowerCase()} incidents`
            }
            text={
              linkedIncidents.length === 0
                ? canReportIncident
                  ? 'Incidents you link to this service will be listed here.'
                  : 'Incidents linked to this service will appear here when reported by an authorized team member.'
                : 'No linked incidents match the selected status filter.'
            }
          >
            {/* Admin and Engineer can report incidents */}
            {linkedIncidents.length === 0 &&
              canReportIncident && (
                <Link
                  to="/incidents?new=1"
                  className="btn btn-primary"
                >
                  <Icon name="plus" size={16} />

                  Report incident
                </Link>
              )}

            {linkedIncidents.length > 0 &&
              filter !== 'All' && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFilter('All')}
                >
                  View all linked incidents
                </button>
              )}
          </EmptyState>
        ) : (

          /* Existing linked incident table */
          <div
            className="table-wrap"
            style={{ marginTop: 12 }}
          >
            <table className="table stack-sm">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Incident</th>
                  <th>Status</th>
                  <th>Reported</th>
                </tr>
              </thead>

              <tbody>
                {shown.map((incident) => (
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
                      </Link>

                      <div className="ref">
                        {incidentRef(incident._id)}
                      </div>
                    </td>

                    <td>
                      <StatusBadge
                        status={incident.status}
                      />
                    </td>

                    <td className="muted nowrap">
                      {timeAgo(incident.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Administrator only: Edit service */}
      {canEdit && editing && (
        <Modal
          title="Edit service"
          onClose={closeEdit}
        >
          <ServiceForm
            initial={service}
            onSubmit={handleEdit}
            onCancel={closeEdit}
          />
        </Modal>
      )}

      {/* Administrator only: Delete service */}
      {canDelete && deleting && (
        <ConfirmDialog
          title="Delete this service?"
          message={`"${service.name}" will be deleted and unlinked from its ${service.totalIncidents} incident${service.totalIncidents === 1 ? '' : 's'}. The incidents themselves are kept.`}
          confirmLabel="Delete service"
          onConfirm={handleDelete}
          onCancel={closeDelete}
        />
      )}
    </>
  );
}
