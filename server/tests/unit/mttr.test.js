const { calculateMttr } = require('../../utils/mttr');

const hour = 60 * 60 * 1000;
const start = new Date('2026-01-01T00:00:00Z');
const after = (hours) => new Date(start.getTime() + hours * hour);

describe('calculateMttr', () => {
  test('returns zeros when there are no incidents', () => {
    expect(calculateMttr([])).toEqual({ ms: 0, minutes: 0, hours: 0, resolvedCount: 0 });
  });

  test('ignores incidents that are not resolved', () => {
    const result = calculateMttr([
      { status: 'Open', createdAt: start, resolvedAt: null },
      { status: 'Investigating', createdAt: start, resolvedAt: null },
    ]);
    expect(result.resolvedCount).toBe(0);
    expect(result.ms).toBe(0);
  });

  test('averages the time to resolve of resolved incidents', () => {
    const result = calculateMttr([
      { status: 'Resolved', createdAt: start, resolvedAt: after(2) },
      { status: 'Resolved', createdAt: start, resolvedAt: after(4) },
      { status: 'Open', createdAt: start, resolvedAt: null }, // ignored
    ]);
    expect(result.resolvedCount).toBe(2);
    expect(result.hours).toBe(3);
    expect(result.minutes).toBe(180);
    expect(result.ms).toBe(3 * hour);
  });

  test('never produces a negative time', () => {
    const result = calculateMttr([{ status: 'Resolved', createdAt: after(5), resolvedAt: start }]);
    expect(result.ms).toBe(0);
  });
});
