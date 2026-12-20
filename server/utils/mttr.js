// MTTR = Mean Time To Resolve.
// For every RESOLVED incident: time to resolve = resolvedAt - createdAt.
// MTTR is the average of those times.

const MS_PER_MINUTE = 60 * 1000;

const calculateMttr = (incidents) => {
  const resolved = incidents.filter(
    (i) => i.status === 'Resolved' && i.resolvedAt && i.createdAt
  );

  if (resolved.length === 0) {
    return { ms: 0, minutes: 0, hours: 0, resolvedCount: 0 };
  }

  const totalMs = resolved.reduce((sum, i) => {
    const diff = new Date(i.resolvedAt) - new Date(i.createdAt);
    return sum + Math.max(diff, 0); // never count a negative time
  }, 0);

  const ms = totalMs / resolved.length;
  return {
    ms: Math.round(ms),
    minutes: Math.round((ms / MS_PER_MINUTE) * 10) / 10,
    hours: Math.round((ms / (60 * MS_PER_MINUTE)) * 100) / 100,
    resolvedCount: resolved.length,
  };
};

module.exports = { calculateMttr };
