const { SEVERITIES, STATUSES, HEALTH_STATUSES } = require('../config/constants');
const { calculateMttr } = require('./mttr');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// "2026-12-18" for a date. tzOffsetMinutes shifts the day boundary to the user's time zone
// (same meaning as JavaScript's Date#getTimezoneOffset: IST is -330). 0 = UTC.
const dayKey = (date, tzOffsetMinutes = 0) =>
  new Date(new Date(date).getTime() - tzOffsetMinutes * 60 * 1000).toISOString().slice(0, 10);

// Order used when listing services: the ones needing attention come first.
const HEALTH_RANK = { Outage: 0, Degraded: 1, Operational: 2 };

// Builds the numbers shown on the dashboard.
// It is a pure function (no database calls), which makes it easy to test.
//   incidents: plain incident objects (timeline is optional; it feeds the activity feed)
//   services:  plain service objects
//   postmortemCount: number of postmortems stored
//   now: current date (passed in so tests can control it)
//   options.days: length of the trend chart (7, 14 or 30)
//   options.postmortemIncidentIds: ids of incidents that already have a postmortem
//   options.tzOffsetMinutes: the viewer's time zone offset (see dayKey)
const buildStats = (incidents, services, postmortemCount = 0, now = new Date(), options = {}) => {
  const { days = 7, postmortemIncidentIds = [], tzOffsetMinutes = 0 } = options;

  const countBy = (list, field, allowed) =>
    allowed.map((name) => ({
      name,
      count: list.filter((item) => item[field] === name).length,
    }));

  const byStatus = countBy(incidents, 'status', STATUSES);
  const bySeverity = countBy(incidents, 'severity', SEVERITIES);
  const statusCount = (name) => byStatus.find((s) => s.name === name).count;
  const isActive = (inc) => inc.status !== 'Resolved';

  // Day by day: incidents reported, incidents resolved and timeline updates posted.
  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * MS_PER_DAY);
    trend.push({ date: dayKey(d, tzOffsetMinutes), created: 0, resolved: 0, updates: 0 });
  }
  const trendByDate = Object.fromEntries(trend.map((t) => [t.date, t]));
  incidents.forEach((inc) => {
    const created = trendByDate[dayKey(inc.createdAt, tzOffsetMinutes)];
    if (created) created.created += 1;
    if (inc.resolvedAt) {
      const resolved = trendByDate[dayKey(inc.resolvedAt, tzOffsetMinutes)];
      if (resolved) resolved.resolved += 1;
    }
    (inc.timeline || []).forEach((entry) => {
      const day = trendByDate[dayKey(entry.createdAt, tzOffsetMinutes)];
      if (day) day.updates += 1;
    });
  });

  // Which services are linked to the most incidents.
  const serviceCounts = {};
  const activeServiceCounts = {};
  incidents.forEach((inc) =>
    (inc.services || []).forEach((id) => {
      serviceCounts[String(id)] = (serviceCounts[String(id)] || 0) + 1;
      if (isActive(inc)) activeServiceCounts[String(id)] = (activeServiceCounts[String(id)] || 0) + 1;
    })
  );
  const topServices = services
    .map((s) => ({ id: String(s._id), name: s.name, count: serviceCounts[String(s._id)] || 0 }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const serviceHealth = { total: services.length };
  HEALTH_STATUSES.forEach((h) => {
    serviceHealth[h] = services.filter((s) => s.healthStatus === h).length;
  });

  // Every service with its health and number of active incidents (worst first).
  const serviceStatus = services
    .map((s) => ({
      _id: s._id,
      name: s.name,
      healthStatus: s.healthStatus,
      activeIncidents: activeServiceCounts[String(s._id)] || 0,
    }))
    .sort(
      (a, b) =>
        HEALTH_RANK[a.healthStatus] - HEALTH_RANK[b.healthStatus] ||
        b.activeIncidents - a.activeIncidents ||
        a.name.localeCompare(b.name)
    )
    .slice(0, 8);

  const brief = (i) => ({
    _id: i._id,
    title: i.title,
    severity: i.severity,
    status: i.status,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  });

  const recentIncidents = [...incidents]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(brief);

  const recentlyUpdated = [...incidents]
    .filter((i) => i.updatedAt)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 5)
    .map(brief);

  // Newest timeline entries across all incidents ("Recent activity").
  const recentActivity = incidents
    .flatMap((inc) =>
      (inc.timeline || []).map((entry) => ({
        incidentId: inc._id,
        incidentTitle: inc.title,
        severity: inc.severity,
        message: entry.message,
        status: entry.status,
        createdAt: entry.createdAt,
      }))
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  // MTTR for each severity, so the team can see where resolution is slowest.
  const mttrBySeverity = SEVERITIES.map((name) => ({
    name,
    ...calculateMttr(incidents.filter((i) => i.severity === name)),
  }));

  const withPostmortem = new Set(postmortemIncidentIds.map(String));
  const awaitingPostmortem = incidents.filter(
    (i) => i.status === 'Resolved' && !withPostmortem.has(String(i._id))
  ).length;

  return {
    totals: {
      incidents: incidents.length,
      open: statusCount('Open'),
      investigating: statusCount('Investigating'),
      resolved: statusCount('Resolved'),
      active: statusCount('Open') + statusCount('Investigating'),
      critical: incidents.filter((i) => i.severity === 'Critical').length,
      criticalActive: incidents.filter((i) => i.severity === 'Critical' && isActive(i)).length,
      postmortems: postmortemCount,
      awaitingPostmortem,
    },
    days,
    mttr: calculateMttr(incidents),
    mttrBySeverity,
    byStatus,
    bySeverity,
    trend,
    topServices,
    serviceHealth,
    serviceStatus,
    recentIncidents,
    recentlyUpdated,
    recentActivity,
  };
};

module.exports = { buildStats };
