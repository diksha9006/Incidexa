import { Link } from 'react-router-dom';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import useFetch from '../hooks/useFetch.js';
import useChartColors from '../hooks/useChartColors.js';
import { statsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

import StatCard from '../components/StatCard.jsx';
import ChartTooltip from '../components/ui/ChartTooltip.jsx';
import Icon from '../components/ui/Icon.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';

import {
  SeverityBadge,
  StatusBadge,
  HealthBadge,
} from '../components/Badges.jsx';

import {
  ErrorBox,
  Loading,
} from '../components/States.jsx';

import {
  formatDuration,
  incidentRef,
  timeAgo,
} from '../utils/format.js';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
];

// Parse as a local date to avoid timezone shifts.
const dayLabel = (key) => {
  const [y, m, d] = key.split('-').map(Number);

  return new Date(y, m - 1, d).toLocaleDateString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
    }
  );
};

const plural = (n, word) =>
  `${n} ${word}${n === 1 ? '' : 's'}`;

// Overall workspace health.
const summarise = ({ totals, serviceHealth }) => {
  const parts = [];

  if (serviceHealth.Outage) {
    parts.push(
      `${plural(serviceHealth.Outage, 'service')} in outage`
    );
  }

  if (serviceHealth.Degraded) {
    parts.push(
      `${serviceHealth.Degraded} degraded`
    );
  }

  if (totals.active) {
    parts.push(
      `${plural(totals.active, 'active incident')}${
        totals.criticalActive
          ? ` (${totals.criticalActive} critical)`
          : ''
      }`
    );
  }

  if (
    serviceHealth.Outage ||
    totals.criticalActive
  ) {
    return {
      level: 'bad',
      icon: 'alert',
      title: 'Service disruption in progress',
      text: parts.join(', '),
    };
  }

  if (
    serviceHealth.Degraded ||
    totals.active
  ) {
    return {
      level: 'warn',
      icon: 'alert',
      title: 'Some systems need attention',
      text: parts.join(', '),
    };
  }

  return {
    level: 'ok',
    icon: 'shield',
    title: serviceHealth.total
      ? 'All systems operational'
      : 'No active incidents',

    text: serviceHealth.total
      ? `No active incidents. ${plural(
          serviceHealth.total,
          'service'
        )} reporting healthy.`
      : 'No services are being tracked yet.',
  };
};

export default function Dashboard() {
  const [days, setDays] = useState('7');

  const { permissions } = useAuth();

  const {
    data: stats,
    loading,
    error,
    reload,
  } = useFetch(
    () => statsApi.get(Number(days)),
    [days]
  );

  const colors = useChartColors();

  if (loading && !stats) {
    return (
      <Loading text="Loading dashboard..." />
    );
  }

  if (error) {
    return (
      <ErrorBox
        error={error}
        onRetry={reload}
      />
    );
  }

  if (!stats) {
    return (
      <Loading text="Loading dashboard..." />
    );
  }

  const {
    totals,
    mttr,
    bySeverity,
    byStatus,
    trend,
    serviceHealth,
    serviceStatus,
    recentIncidents,
    recentlyUpdated,
    recentActivity,
    mttrBySeverity,
  } = stats;

  // Empty workspace with role-aware onboarding.
  if (
    totals.incidents === 0 &&
    serviceHealth.total === 0
  ) {
    return (
      <>
        <div className="page-header">
          <div>
            <h1>Dashboard</h1>

            <p className="lede">
              Live overview of incidents, service
              health and response times.
            </p>
          </div>
        </div>

        <section className="panel onboarding">
          <h2>Welcome to Incidexa</h2>

          <p className="muted">
            Your workspace is empty. Services,
            incidents and response metrics will
            appear here as records are added.
          </p>

          {permissions.isViewer ? (
            <div
              className="callout"
              style={{ marginTop: 18 }}
            >
              <Icon name="shield" size={18} />

              {' '}You have read-only access to this
              workspace. Contact an administrator
              or engineer to add incident data.
            </div>
          ) : (
            <div className="steps">

              <div className="step">
                <b>1</b>

                <h3>Add your services</h3>

                <p>
                  {permissions.canCreateService
                    ? 'List the systems you run, such as an API or a database.'
                    : 'Ask an administrator to register the services you monitor.'}
                </p>
              </div>

              <div className="step">
                <b>2</b>

                <h3>Report an incident</h3>

                <p>
                  Link it to the services it
                  affects and post timeline updates.
                </p>
              </div>

              <div className="step">
                <b>3</b>

                <h3>
                  Resolve and write a postmortem
                </h3>

                <p>
                  MTTR and the charts fill in as
                  incidents are resolved.
                </p>
              </div>

            </div>
          )}

          <div
            className="btn-row"
            style={{ marginTop: 18 }}
          >
            {permissions.canCreateService && (
              <Link
                to="/services?new=1"
                className="btn btn-primary"
              >
                <Icon name="plus" size={16} />
                Add a service
              </Link>
            )}

            {permissions.canCreateIncident && (
              <Link
                to="/incidents?new=1"
                className={
                  permissions.canCreateService
                    ? 'btn btn-ghost'
                    : 'btn btn-primary'
                }
              >
                Report an incident
              </Link>
            )}

            {permissions.isViewer && (
              <>
                <Link
                  to="/incidents"
                  className="btn btn-primary"
                >
                  View incidents
                </Link>

                <Link
                  to="/services"
                  className="btn btn-ghost"
                >
                  View services
                </Link>
              </>
            )}
          </div>
        </section>
      </>
    );
  }

  const banner = summarise(stats);

  const trendData = trend.map((t) => ({
    ...t,
    day: dayLabel(t.date),
  }));

  const hasTrend = trend.some(
    (t) => t.created || t.resolved
  );

  const hasActivity = trend.some(
    (t) => t.updates
  );

  const severityData = bySeverity.filter(
    (s) => s.count > 0
  );

  const maxStatus = Math.max(
    1,
    ...byStatus.map((s) => s.count)
  );

  const maxMttr = Math.max(
    1,
    ...mttrBySeverity.map((s) => s.ms)
  );

  const axis = {
    tickLine: false,
    axisLine: false,
  };

  const healthTotal = Math.max(
    1,
    serviceHealth.total
  );

  return (
    <>

      {/* Overall system status */}
      <section
        className={`status-banner ${banner.level}`}
        aria-live="polite"
      >
        <span className="sb-icon">
          <Icon name={banner.icon} size={22} />
        </span>

        <div className="sb-text">
          <h1>{banner.title}</h1>
          <p>{banner.text}</p>
        </div>
      </section>

      {/* Read-only workspace notice */}
      {permissions.isViewer && (
        <div
          className="callout"
          style={{ marginBottom: 16 }}
        >
          <Icon name="shield" size={17} />

          {' '}Viewer access — You can explore
          incidents, services, analytics and
          postmortems. Changes are restricted.
        </div>
      )}

      {/* Key performance indicators */}
      <section
        className="panel stat-strip"
        aria-label="Key numbers"
      >
        <StatCard
          label="Total incidents"
          value={totals.incidents}
          hint={`${totals.postmortems} postmortem${
            totals.postmortems === 1 ? '' : 's'
          } written`}
          to="/incidents"
        />

        <StatCard
          label="Open"
          value={totals.open}
          hint={`${totals.investigating} investigating`}
          swatch={colors.status.Open}
          to="/incidents?status=Open"
        />

        <StatCard
          label="Critical"
          value={totals.critical}
          hint={`${totals.criticalActive} still active`}
          swatch={colors.severity.Critical}
          to="/incidents?severity=Critical"
        />

        <StatCard
          label="Resolved"
          value={totals.resolved}
          hint={
            totals.awaitingPostmortem
              ? `${totals.awaitingPostmortem} need a postmortem`
              : 'All documented'
          }
          swatch={colors.status.Resolved}
          to="/incidents?status=Resolved"
        />

        <StatCard
          label="Average MTTR"
          value={
            mttr.resolvedCount
              ? formatDuration(mttr.ms)
              : '-'
          }
          hint={
            mttr.resolvedCount
              ? `Across ${plural(
                  mttr.resolvedCount,
                  'resolved incident'
                )}`
              : 'Needs a resolved incident'
          }
        />
      </section>

      {/* Incident trend and severity */}
      <div className="grid-main">

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Incident trend</h2>

              <div className="sub">
                Reported and resolved per day
              </div>
            </div>

            <SegmentedControl
              label="Trend range"
              value={days}
              options={RANGES}
              onChange={setDays}
            />
          </div>

          {hasTrend ? (
            <>
              <div className="chart">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={trendData}
                    margin={{
                      top: 6,
                      right: 6,
                      left: -22,
                      bottom: 0,
                    }}
                    barGap={2}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={colors.line}
                    />

                    <XAxis
                      dataKey="day"
                      {...axis}
                      interval={
                        days === '30' ? 3 : 0
                      }
                      tick={{
                        fill: colors.muted,
                        fontSize: 12,
                      }}
                    />

                    <YAxis
                      allowDecimals={false}
                      {...axis}
                      tick={{
                        fill: colors.muted,
                        fontSize: 12,
                      }}
                    />

                    <Tooltip
                      content={<ChartTooltip />}
                      cursor={{
                        fill: colors.line,
                        opacity: 0.5,
                      }}
                    />

                    <Bar
                      dataKey="created"
                      name="Reported"
                      fill={colors.created}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={22}
                    />

                    <Bar
                      dataKey="resolved"
                      name="Resolved"
                      fill={colors.resolved}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="legend">
                <span>
                  <i
                    style={{
                      background: colors.created,
                    }}
                  />
                  Reported
                </span>

                <span>
                  <i
                    style={{
                      background: colors.resolved,
                    }}
                  />
                  Resolved
                </span>
              </div>
            </>
          ) : (
            <div className="chart-empty">
              No incidents were reported or
              resolved in the last {days} days.
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Severity</h2>
          </div>

          {severityData.length === 0 ? (
            <div className="chart-empty">
              No incidents yet.
            </div>
          ) : (
            <div className="donut-wrap">
              <div className="chart">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={severityData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke={colors.surface}
                      strokeWidth={2}
                    >
                      {severityData.map((s) => (
                        <Cell
                          key={s.name}
                          fill={
                            colors.severity[s.name]
                          }
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      content={<ChartTooltip />}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="donut-legend">
                {bySeverity.map((s) => (
                  <li key={s.name}>
                    <span>
                      <i
                        style={{
                          background:
                            colors.severity[s.name],
                        }}
                      />
                      {s.name}
                    </span>

                    <b>{s.count}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

      </div>

      {/* Incident activity and resolution time */}
      <div className="grid-main">

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Incident activity</h2>

              <div className="sub">
                Timeline updates posted per day
              </div>
            </div>
          </div>

          {hasActivity ? (
            <div className="chart short">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={trendData}
                  margin={{
                    top: 6,
                    right: 6,
                    left: -22,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={colors.line}
                  />

                  <XAxis
                    dataKey="day"
                    {...axis}
                    interval={
                      days === '30' ? 3 : 0
                    }
                    tick={{
                      fill: colors.muted,
                      fontSize: 12,
                    }}
                  />

                  <YAxis
                    allowDecimals={false}
                    {...axis}
                    tick={{
                      fill: colors.muted,
                      fontSize: 12,
                    }}
                  />

                  <Tooltip
                    content={<ChartTooltip />}
                  />

                  <Area
                    type="monotone"
                    dataKey="updates"
                    name="Updates"
                    stroke={colors.activity}
                    fill={colors.activity}
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              No timeline updates in the last
              {' '}{days} days.
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Status</h2>
          </div>

          <div className="bar-list">
            {byStatus.map((s) => (
              <div
                key={s.name}
                className="bar-row"
              >
                <span className="name">
                  <StatusBadge status={s.name} />
                </span>

                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${
                        (s.count / maxStatus) * 100
                      }%`,
                      background:
                        colors.status[s.name],
                    }}
                  />
                </div>

                <span className="num">
                  {s.count}
                </span>
              </div>
            ))}
          </div>

          <hr className="divider" />

          <div
            className="panel-head"
            style={{ marginBottom: 10 }}
          >
            <div>
              <h2>Resolution time</h2>

              <div className="sub">
                Average per severity
              </div>
            </div>
          </div>

          <div className="bar-list">
            {mttrBySeverity.map((s) => (
              <div
                key={s.name}
                className="bar-row"
              >
                <span className="name">
                  {s.name}
                </span>

                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${
                        (s.ms / maxMttr) * 100
                      }%`,
                      background:
                        colors.severity[s.name],
                    }}
                  />
                </div>

                <span className="num small">
                  {s.resolvedCount
                    ? formatDuration(s.ms)
                    : '-'}
                </span>
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* Service health and recent activity */}
      <div className="grid-even">

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Service health</h2>

              <div className="sub">
                {plural(
                  serviceHealth.total,
                  'service'
                )} tracked
              </div>
            </div>

            <Link
              to="/services"
              className="link"
            >
              {permissions.canUpdateService
                ? 'Manage'
                : 'View all'}
            </Link>
          </div>

          {serviceStatus.length === 0 ? (
            <div className="callout">
              No services yet.{' '}

              {permissions.canCreateService ? (
                <>
                  <Link
                    to="/services?new=1"
                    className="link"
                  >
                    Add your first service
                  </Link>
                  {' '}to track its health.
                </>
              ) : (
                'An administrator can register services for this workspace.'
              )}
            </div>
          ) : (
            <>
              <div
                className="progress"
                style={{
                  display: 'flex',
                  marginBottom: 14,
                  height: 8,
                }}
                aria-hidden="true"
              >
                {[
                  'Operational',
                  'Degraded',
                  'Outage',
                ].map((h) => (
                  <span
                    key={h}
                    style={{
                      width: `${
                        (serviceHealth[h] /
                          healthTotal) * 100
                      }%`,
                      background: colors.health[h],
                      borderRadius: 0,
                    }}
                  />
                ))}
              </div>

              <div className="list-rows">
                {serviceStatus.map((s) => (
                  <Link
                    key={s._id}
                    to={`/services/${s._id}`}
                    className="list-row"
                  >
                    <div className="grow">
                      <span className="title">
                        {s.name}
                      </span>

                      <span className="muted small">
                        {s.activeIncidents
                          ? plural(
                              s.activeIncidents,
                              'active incident'
                            )
                          : 'No active incidents'}
                      </span>
                    </div>

                    <HealthBadge
                      health={s.healthStatus}
                    />
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Recent activity</h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="callout">
              Timeline updates from all incidents
              appear here.
            </div>
          ) : (
            <ul>
              {recentActivity.map((a, i) => (
                <li
                  key={`${a.incidentId}-${i}`}
                  className={`activity-item tl-${a.status.toLowerCase()}`}
                >
                  <span className="timeline-dot" />

                  <div>
                    <div className="msg">
                      {a.message}
                    </div>

                    <div className="where">
                      <Link
                        to={`/incidents/${a.incidentId}`}
                      >
                        {a.incidentTitle}
                      </Link>

                      {' - '}
                      {timeAgo(a.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

      </div>

      {/* Recent incidents */}
      <section
        className="panel flush"
        style={{ marginBottom: 16 }}
      >
        <div className="panel-head">
          <h2>Recent incidents</h2>

          <Link
            to="/incidents"
            className="link"
          >
            View all
          </Link>
        </div>

        {recentIncidents.length === 0 ? (
          <div className="state">
            <p>No incidents reported yet.</p>
          </div>
        ) : (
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
                {recentIncidents.map((i) => (
                  <tr
                    key={i._id}
                    className={`sev-rail rail-${i.severity.toLowerCase()}`}
                  >
                    <td>
                      <SeverityBadge
                        severity={i.severity}
                      />
                    </td>

                    <td className="cell-main">
                      <Link
                        to={`/incidents/${i._id}`}
                        className="row-link"
                      >
                        {i.title}
                      </Link>

                      <div className="ref">
                        {incidentRef(i._id)}
                      </div>
                    </td>

                    <td>
                      <StatusBadge
                        status={i.status}
                      />
                    </td>

                    <td className="muted nowrap">
                      {timeAgo(i.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recently updated and role-aware quick actions */}
      <div className="grid-even">

        <section className="panel">
          <div className="panel-head">
            <h2>Recently updated</h2>
          </div>

          {recentlyUpdated.length === 0 ? (
            <div className="callout">
              Recently edited or updated incidents
              appear here.
            </div>
          ) : (
            <div className="list-rows">
              {recentlyUpdated.map((i) => (
                <Link
                  key={i._id}
                  to={`/incidents/${i._id}`}
                  className="list-row"
                >
                  <div className="grow">
                    <span className="title">
                      {i.title}
                    </span>

                    <span className="muted small">
                      Updated {timeAgo(i.updatedAt)}
                    </span>
                  </div>

                  <StatusBadge status={i.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Quick actions</h2>
          </div>

          <div className="quick-actions">

            {/* Admin and Engineer */}
            {permissions.canCreateIncident && (
              <Link
                to="/incidents?new=1"
                className="quick-action"
              >
                <span className="qa-icon">
                  <Icon name="alert" />
                </span>

                <div>
                  <strong>
                    Report an incident
                  </strong>

                  <span className="sub">
                    Start tracking something that broke
                  </span>
                </div>
              </Link>
            )}

            {/* Admin only */}
            {permissions.canCreateService ? (
              <Link
                to="/services?new=1"
                className="quick-action"
              >
                <span className="qa-icon">
                  <Icon name="server" />
                </span>

                <div>
                  <strong>Add a service</strong>

                  <span className="sub">
                    Register a system to link
                    incidents to
                  </span>
                </div>
              </Link>
            ) : (
              <Link
                to="/services"
                className="quick-action"
              >
                <span className="qa-icon">
                  <Icon name="server" />
                </span>

                <div>
                  <strong>View services</strong>

                  <span className="sub">
                    Explore monitored systems
                    and service health
                  </span>
                </div>
              </Link>
            )}

            {/* Role-aware postmortem navigation */}
            <Link
              to="/postmortems"
              className="quick-action"
            >
              <span className="qa-icon">
                <Icon name="doc" />
              </span>

              <div>
                <strong>
                  {permissions.canCreatePostmortem
                    ? 'Write a postmortem'
                    : 'View postmortems'}
                </strong>

                <span className="sub">
                  {permissions.canCreatePostmortem &&
                  totals.awaitingPostmortem
                    ? `${plural(
                        totals.awaitingPostmortem,
                        'resolved incident'
                      )} waiting`
                    : 'Review existing reports'}
                </span>
              </div>
            </Link>

            {/* Available to all authenticated roles */}
            <Link
              to="/incidents?status=Investigating"
              className="quick-action"
            >
              <span className="qa-icon">
                <Icon name="search" />
              </span>

              <div>
                <strong>
                  Incidents being investigated
                </strong>

                <span className="sub">
                  {totals.investigating} right now
                </span>
              </div>
            </Link>

            {/* Additional read-only navigation */}
            {permissions.isViewer && (
              <Link
                to="/incidents"
                className="quick-action"
              >
                <span className="qa-icon">
                  <Icon name="dashboard" />
                </span>

                <div>
                  <strong>Browse all incidents</strong>

                  <span className="sub">
                    Explore incident history
                    and status
                  </span>
                </div>
              </Link>
            )}

          </div>
        </section>

      </div>
    </>
  );
}
