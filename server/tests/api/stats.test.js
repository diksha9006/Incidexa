const app = require('../../app');
const Incident = require('../../models/Incident');

const {
  describeDb,
  connect,
  clearDatabase,
  disconnect,
} = require('../helpers/testDb');

const {
  assertSafeTestDatabase,
  setupTestAuth,
  createAuthenticatedUser,
  authenticatedRequest,
} = require('../helpers/testAuth');

const { seedDatabase } = require('../../seed');

describeDb('Stats API', () => {
  let api;
  let restoreAuth;

  beforeAll(async () => {
    restoreAuth = setupTestAuth();

    const safeUri =
      /^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/;

    if (!safeUri.test(process.env.TEST_MONGO_URI || '')) {
      throw new Error(
        'An isolated local test database is required'
      );
    }

    await connect();
    assertSafeTestDatabase();
  });

  beforeEach(async () => {
    const { token } = await createAuthenticatedUser();

    api = authenticatedRequest(app, token);
  });

  afterEach(async () => {
    assertSafeTestDatabase();
    await clearDatabase();
  });

  afterAll(async () => {
    try {
      await disconnect();
    } finally {
      if (restoreAuth) {
        restoreAuth();
      }
    }
  });

  test('returns zeros for an empty database', async () => {
    const res = await api.get('/api/stats');

    expect(res.status).toBe(200);
    expect(res.body.data.totals.incidents).toBe(0);
    expect(res.body.data.mttr.resolvedCount).toBe(0);
  });

  test('calculates MTTR from stored resolved incidents', async () => {
    const hour = 60 * 60 * 1000;
    const base = new Date(Date.now() - 24 * hour);

    await Incident.create([
      {
        title: 'Resolved one',
        severity: 'Low',
        status: 'Resolved',
        createdAt: base,
        resolvedAt: new Date(
          base.getTime() + 2 * hour
        ),
      },
      {
        title: 'Resolved two',
        severity: 'Low',
        status: 'Resolved',
        createdAt: base,
        resolvedAt: new Date(
          base.getTime() + 4 * hour
        ),
      },
      {
        title: 'Still open',
        severity: 'High',
        status: 'Open',
      },
    ]);

    const res = await api.get('/api/stats');

    expect(res.status).toBe(200);

    expect(res.body.data.mttr).toMatchObject({
      resolvedCount: 2,
      hours: 3,
    });

    expect(res.body.data.totals).toMatchObject({
      incidents: 3,
      open: 1,
      resolved: 2,
    });
  });

  test('works with the expanded demo data from the seed script', async () => {
    assertSafeTestDatabase();

    const counts = await seedDatabase();

    expect(counts).toEqual({
      services: 8,
      incidents: 30,
      postmortems: 15,
    });

    const res = await api.get('/api/stats');

    expect(res.status).toBe(200);

    expect(res.body.data.totals).toMatchObject({
      incidents: 30,
      active: 9,
      resolved: 21,
      postmortems: 15,
    });

    expect(res.body.data.trend).toHaveLength(7);

    expect(
      res.body.data.topServices.length
    ).toBeGreaterThan(0);
  });

  test('seed script only touches demo data and keeps real records', async () => {
    assertSafeTestDatabase();

    const { clearDemoData } = require('../../seed');

    const real = await Incident.create({
      title: 'My real incident',
      severity: 'Low',
    });

    await seedDatabase();

    expect(
      await Incident.countDocuments({
        isDemo: true,
      })
    ).toBe(30);

    assertSafeTestDatabase();

    await clearDemoData();

    expect(
      await Incident.countDocuments({
        isDemo: true,
      })
    ).toBe(0);

    expect(
      await Incident.findById(real._id)
    ).not.toBeNull();
  });

  test('supports a 30 day trend and includes the activity feed', async () => {
    assertSafeTestDatabase();

    await seedDatabase();

    const res = await api.get(
      '/api/stats?days=30'
    );

    expect(res.status).toBe(200);

    expect(
      res.body.data.trend
    ).toHaveLength(30);

    expect(
      res.body.data.recentActivity.length
    ).toBeGreaterThan(0);
  });
});
