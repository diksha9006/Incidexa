const app = require('../../app');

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

describeDb('Services API', () => {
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

  const createService = (data = {}) =>
    api.post('/api/services').send({
      name: 'Payments API',
      owner: 'Aarav',
      ...data,
    });

  test('creates a service with default Operational health', async () => {
    const res = await createService();

    expect(res.status).toBe(201);

    expect(res.body.data).toMatchObject({
      name: 'Payments API',
      healthStatus: 'Operational',
    });
  });

  test('rejects a service without a name', async () => {
    const res = await api
      .post('/api/services')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('name');
  });

  test('rejects an invalid health status', async () => {
    const res = await createService({
      healthStatus: 'Broken',
    });

    expect(res.status).toBe(400);
  });

  test('rejects a duplicate service name with 409', async () => {
    await createService();

    const res = await createService();

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  test('lists services sorted by name', async () => {
    await createService({
      name: 'Zeta',
    });

    await createService({
      name: 'Alpha',
    });

    const res = await api.get('/api/services');

    expect(res.status).toBe(200);

    expect(
      res.body.data.map((s) => s.name)
    ).toEqual(['Alpha', 'Zeta']);
  });

  test('updates the manual health status', async () => {
    const created = await createService();

    const res = await api
      .put(`/api/services/${created.body.data._id}`)
      .send({
        healthStatus: 'Outage',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.healthStatus).toBe('Outage');
  });

  test('returns 404 for a missing service', async () => {
    const res = await api.get(
      '/api/services/64b7f0c2a1b2c3d4e5f60718'
    );

    expect(res.status).toBe(404);
  });

  test('deleting a service removes it from linked incidents', async () => {
    const service = (await createService()).body.data;

    const incident = (
      await api
        .post('/api/incidents')
        .send({
          title: 'Payments down',
          severity: 'High',
          services: [service._id],
        })
    ).body.data;

    const del = await api.delete(
      `/api/services/${service._id}`
    );

    expect(del.status).toBe(200);

    const after = await api.get(
      `/api/incidents/${incident._id}`
    );

    expect(after.body.data.services).toEqual([]);
  });

  test('shows the number of active incidents per service', async () => {
    const service = (await createService()).body.data;

    await api
      .post('/api/incidents')
      .send({
        title: 'Active one',
        severity: 'Low',
        services: [service._id],
      });

    await api
      .post('/api/incidents')
      .send({
        title: 'Resolved one',
        severity: 'Low',
        status: 'Resolved',
        services: [service._id],
      });

    const res = await api.get('/api/services');

    expect(res.body.data[0].activeIncidents).toBe(1);
  });

  test('GET /api/services/:id includes linked incident counts', async () => {
    const svc = await api
      .post('/api/services')
      .send({
        name: 'Search API',
      });

    const id = svc.body.data._id;

    await api
      .post('/api/incidents')
      .send({
        title: 'Search is slow',
        severity: 'High',
        services: [id],
      });

    const res = await api.get(
      `/api/services/${id}`
    );

    expect(res.status).toBe(200);

    expect(res.body.data).toMatchObject({
      totalIncidents: 1,
      activeIncidents: 1,
    });
  });
});
