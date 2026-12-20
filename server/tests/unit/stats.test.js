const { buildStats } = require('../../utils/stats');

const now = new Date('2026-12-18T12:00:00Z');
const hoursAgo = (h) => new Date(now.getTime() - h * 60 * 60 * 1000);

const services = [
  { _id: 's1', name: 'Payments API', healthStatus: 'Degraded' },
  { _id: 's2', name: 'Auth Service', healthStatus: 'Operational' },
  { _id: 's3', name: 'Unused', healthStatus: 'Outage' },
];

const incidents = [
  { _id: 'i1', title: 'A', severity: 'Critical', status: 'Open', services: ['s1'], createdAt: hoursAgo(1), resolvedAt: null },
  { _id: 'i2', title: 'B', severity: 'High', status: 'Investigating', services: ['s1', 's2'], createdAt: hoursAgo(5), resolvedAt: null },
  { _id: 'i3', title: 'C', severity: 'Low', status: 'Resolved', services: ['s2'], createdAt: hoursAgo(30), resolvedAt: hoursAgo(28) },
];

describe('buildStats', () => {
  const stats = buildStats(incidents, services, 2, now);

  test('counts totals and statuses', () => {
    expect(stats.totals).toEqual({
      incidents: 3, open: 1, investigating: 1, resolved: 1, active: 2,
      critical: 1, criticalActive: 1, postmortems: 2, awaitingPostmortem: 1,
    });
  });

  test('counts every severity, including zero counts', () => {
    expect(stats.bySeverity).toEqual([
      { name: 'Critical', count: 1 },
      { name: 'High', count: 1 },
      { name: 'Medium', count: 0 },
      { name: 'Low', count: 1 },
    ]);
  });

  test('calculates MTTR from resolved incidents only', () => {
    expect(stats.mttr.resolvedCount).toBe(1);
    expect(stats.mttr.hours).toBe(2);
  });

  test('builds a 7 day trend ending today', () => {
    expect(stats.trend).toHaveLength(7);
    expect(stats.trend[6].date).toBe('2026-12-18');
    expect(stats.trend[6].created).toBe(2); // i1 and i2 were created today
    const yesterday = stats.trend[5];
    expect(yesterday.date).toBe('2026-12-17');
    expect(yesterday.created).toBe(1); // i3
    expect(yesterday.resolved).toBe(1);
  });

  test('ranks top services and hides services with no incidents', () => {
    expect(stats.topServices).toEqual([
      { id: 's1', name: 'Payments API', count: 2 },
      { id: 's2', name: 'Auth Service', count: 2 },
    ]);
  });

  test('summarises service health', () => {
    expect(stats.serviceHealth).toEqual({ total: 3, Operational: 1, Degraded: 1, Outage: 1 });
  });

  test('lists recent incidents newest first', () => {
    expect(stats.recentIncidents.map((i) => i._id)).toEqual(['i1', 'i2', 'i3']);
  });

  test('handles empty data', () => {
    const empty = buildStats([], [], 0, now);
    expect(empty.totals.incidents).toBe(0);
    expect(empty.mttr.resolvedCount).toBe(0);
    expect(empty.topServices).toEqual([]);
  });

  test('counts resolved incidents that still need a postmortem', () => {
    const done = buildStats(incidents, services, 1, now, { postmortemIncidentIds: ['i3'] });
    expect(done.totals.awaitingPostmortem).toBe(0);
  });

  test('supports 14 and 30 day trends', () => {
    expect(buildStats(incidents, services, 0, now, { days: 30 }).trend).toHaveLength(30);
    expect(buildStats(incidents, services, 0, now, { days: 14 }).trend).toHaveLength(14);
  });

  test('uses the viewer time zone for day boundaries', () => {
    // 20:00 UTC on the 17th is already the 18th in India (UTC+5:30, offset -330).
    const late = [{ _id: 'x', title: 'Late', severity: 'Low', status: 'Open', services: [], createdAt: new Date('2026-12-17T20:00:00Z'), resolvedAt: null }];
    const utc = buildStats(late, [], 0, now);
    const india = buildStats(late, [], 0, now, { tzOffsetMinutes: -330 });
    expect(utc.trend.find((t) => t.date === '2026-12-17').created).toBe(1);
    expect(india.trend.find((t) => t.date === '2026-12-18').created).toBe(1);
  });

  test('builds the activity feed from timeline entries, newest first', () => {
    const withTimeline = [
      { _id: 'a', title: 'A', severity: 'High', status: 'Open', services: [], createdAt: hoursAgo(3), updatedAt: hoursAgo(1),
        timeline: [{ message: 'first', status: 'Open', createdAt: hoursAgo(3) }, { message: 'second', status: 'Open', createdAt: hoursAgo(1) }] },
      { _id: 'b', title: 'B', severity: 'Low', status: 'Open', services: [], createdAt: hoursAgo(2), updatedAt: hoursAgo(2),
        timeline: [{ message: 'third', status: 'Open', createdAt: hoursAgo(2) }] },
    ];
    const result = buildStats(withTimeline, [], 0, now);
    expect(result.recentActivity.map((a) => a.message)).toEqual(['second', 'third', 'first']);
    expect(result.recentlyUpdated.map((i) => i._id)).toEqual(['a', 'b']);
    expect(result.trend[6].updates).toBe(3);
  });

  test('lists services needing attention first', () => {
    expect(stats.serviceStatus.map((s) => s.name)).toEqual(['Unused', 'Payments API', 'Auth Service']);
    expect(stats.serviceStatus.find((s) => s.name === 'Payments API').activeIncidents).toBe(2);
  });

  test('calculates MTTR per severity', () => {
    const low = stats.mttrBySeverity.find((m) => m.name === 'Low');
    expect(low.resolvedCount).toBe(1);
    expect(low.hours).toBe(2);
    expect(stats.mttrBySeverity.find((m) => m.name === 'Critical').resolvedCount).toBe(0);
  });
});
