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

describeDb('Incidents API', () => {
  let api;
  let restoreAuth;

  beforeAll(async () => {
    restoreAuth = setupTestAuth();

    const safeUri =
      /^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/;

    if (!safeUri.test(process.env.TEST_MONGO_URI || '')) {
      throw new Error('An isolated local test database is required');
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

  const createIncident = (data = {}) =>
    api.post('/api/incidents').send({
      title: 'Database is slow',
      severity: 'High',
      ...data,
    });

  const createService = async (name = 'Orders DB') =>
    (await api.post('/api/services').send({ name })).body.data;

  describe('create', () => {
    test('creates an Open incident with a first timeline entry', async () => {
      const res = await createIncident();

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('Open');
      expect(res.body.data.resolvedAt).toBeNull();
      expect(res.body.data.timeline).toHaveLength(1);
      expect(res.body.data.timeline[0].message).toBe('Incident reported');
    });

    test('links the incident to existing services', async () => {
      const service = await createService();

      const res = await createIncident({
        services: [service._id],
      });

      expect(res.status).toBe(201);
      expect(res.body.data.services[0].name).toBe('Orders DB');
    });

    test('rejects a missing title and severity with field errors', async () => {
      const res = await api.post('/api/incidents').send({});

      expect(res.status).toBe(400);

      const fields = res.body.errors.map((e) => e.field);

      expect(fields).toEqual(
        expect.arrayContaining(['title', 'severity'])
      );
    });

    test('rejects an invalid severity', async () => {
      const res = await createIncident({
        severity: 'Urgent',
      });

      expect(res.status).toBe(400);
    });

    test('rejects services that do not exist', async () => {
      const res = await createIncident({
        services: ['64b7f0c2a1b2c3d4e5f60718'],
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/do not exist/);
    });

    test('rejects services that are not valid ids', async () => {
      const res = await createIncident({
        services: ['abc'],
      });

      expect(res.status).toBe(400);
    });

    test('ignores fields that should not be set by the client', async () => {
      const res = await createIncident({
        resolvedAt: '2020-01-01',
        timeline: [
          {
            message: 'fake',
            status: 'Resolved',
          },
        ],
      });

      expect(res.body.data.resolvedAt).toBeNull();
      expect(res.body.data.timeline[0].message).toBe('Incident reported');
    });
  });

  describe('read', () => {
    test('lists incidents newest first without the timeline', async () => {
      await createIncident({
        title: 'First incident',
      });

      await createIncident({
        title: 'Second incident',
      });

      const res = await api.get('/api/incidents');

      expect(res.status).toBe(200);
      expect(res.body.count).toBe(2);
      expect(res.body.data[0].title).toBe('Second incident');
      expect(res.body.data[0].timeline).toBeUndefined();
    });

    test('gets one incident with details', async () => {
      const created = (await createIncident()).body.data;

      const res = await api.get(
        `/api/incidents/${created._id}`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.timeline).toHaveLength(1);
      expect(res.body.data.hasPostmortem).toBe(false);
    });

    test('returns 404 for an incident that does not exist', async () => {
      const res = await api.get(
        '/api/incidents/64b7f0c2a1b2c3d4e5f60718'
      );

      expect(res.status).toBe(404);
    });
  });

  describe('search and filters', () => {
    beforeEach(async () => {
      const service = await createService('Payments API');

      await createIncident({
        title: 'Payment timeouts',
        severity: 'Critical',
        services: [service._id],
      });

      await createIncident({
        title: 'Slow search',
        severity: 'Low',
        description: 'Elasticsearch lag',
        assignee: 'Meera',
      });

      await createIncident({
        title: 'Login errors',
        severity: 'High',
        status: 'Resolved',
      });
    });

    test('filters by severity', async () => {
      const res = await api.get(
        '/api/incidents?severity=Critical'
      );

      expect(
        res.body.data.map((i) => i.title)
      ).toEqual(['Payment timeouts']);
    });

    test('filters by status', async () => {
      const res = await api.get(
        '/api/incidents?status=Resolved'
      );

      expect(
        res.body.data.map((i) => i.title)
      ).toEqual(['Login errors']);
    });

    test('filters by service', async () => {
      const service = (
        await api.get('/api/services')
      ).body.data[0];

      const res = await api.get(
        `/api/incidents?service=${service._id}`
      );

      expect(
        res.body.data.map((i) => i.title)
      ).toEqual(['Payment timeouts']);
    });

    test('searches title, description and assignee (case-insensitive)', async () => {
      expect(
        (await api.get('/api/incidents?search=PAYMENT')).body.count
      ).toBe(1);

      expect(
        (await api.get('/api/incidents?search=elasticsearch')).body.count
      ).toBe(1);

      expect(
        (await api.get('/api/incidents?search=meera')).body.count
      ).toBe(1);
    });

    test('treats special characters in search as plain text', async () => {
      const res = await api.get(
        '/api/incidents?search=' + encodeURIComponent('(.*)')
      );

      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0);
    });

    test('combines filters', async () => {
      const res = await api.get(
        '/api/incidents?severity=High&status=Resolved'
      );

      expect(res.body.count).toBe(1);
    });
  });

  describe('pagination', () => {
    beforeEach(async () => {
      const service = await createService(
        'Pagination Test API'
      );

      await Incident.insertMany(
        Array.from({ length: 55 }, (_, index) => ({
          title: `Pagination incident ${index + 1}`,
          severity: index < 25 ? 'High' : 'Low',
          status: 'Open',
          services: [service._id],
          createdAt: new Date(
            Date.UTC(2026, 0, 1, 0, index)
          ),
        }))
      );
    });

    test('defaults to page 1 with 10 incidents', async () => {
      const res = await api.get('/api/incidents');

      expect(res.status).toBe(200);

      expect(res.body).toMatchObject({
        success: true,
        count: 55,
        total: 55,
        page: 1,
        limit: 10,
        totalPages: 6,
      });

      expect(res.body.data).toHaveLength(10);
      expect(res.body.data[0].timeline).toBeUndefined();
    });

    test.each([10, 20, 50])(
      'supports a page size of %i',
      async (limit) => {
        const res = await api.get(
          `/api/incidents?page=1&limit=${limit}`
        );

        expect(res.status).toBe(200);
        expect(res.body.limit).toBe(limit);
        expect(res.body.total).toBe(55);

        expect(res.body.totalPages).toBe(
          Math.ceil(55 / limit)
        );

        expect(res.body.data).toHaveLength(limit);
      }
    );

    test('returns different incidents on consecutive pages', async () => {
      const first = await api.get(
        '/api/incidents?page=1&limit=10'
      );

      const second = await api.get(
        '/api/incidents?page=2&limit=10'
      );

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body.page).toBe(2);
      expect(second.body.data).toHaveLength(10);

      const firstIds = first.body.data.map(
        (item) => item._id
      );

      const secondIds = second.body.data.map(
        (item) => item._id
      );

      expect(
        secondIds.some((id) => firstIds.includes(id))
      ).toBe(false);
    });

    test('returns remaining incidents on the last page', async () => {
      const res = await api.get(
        '/api/incidents?page=6&limit=10'
      );

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(6);
      expect(res.body.data).toHaveLength(5);
    });

    test('combines pagination with search, filters and sorting', async () => {
      const service = (
        await api.get('/api/services')
      ).body.data[0];

      const res = await api
        .get('/api/incidents')
        .query({
          page: 2,
          limit: 10,
          severity: 'High',
          status: 'Open',
          search: 'Pagination incident',
          service: service._id,
          sort: 'oldest',
        });

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(25);
      expect(res.body.count).toBe(25);
      expect(res.body.totalPages).toBe(3);
      expect(res.body.page).toBe(2);
      expect(res.body.data).toHaveLength(10);

      expect(res.body.data[0].title).toBe(
        'Pagination incident 11'
      );

      expect(res.body.data[9].title).toBe(
        'Pagination incident 20'
      );

      expect(
        res.body.data.every(
          (item) => item.severity === 'High'
        )
      ).toBe(true);
    });

    test('returns empty data for a valid out-of-range page', async () => {
      const res = await api.get(
        '/api/incidents?page=10&limit=10'
      );

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(10);
      expect(res.body.total).toBe(55);
      expect(res.body.totalPages).toBe(6);
      expect(res.body.data).toEqual([]);
    });

    test('returns zero total pages when no records match', async () => {
      const res = await api.get(
        '/api/incidents?search=NoMatchingIncident'
      );

      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0);
      expect(res.body.total).toBe(0);
      expect(res.body.totalPages).toBe(0);
      expect(res.body.data).toEqual([]);
    });

    test.each([
      '0',
      '-1',
      '1.5',
      'abc',
      '1e2',
      '',
      '01',
      '9007199254740992',
    ])('rejects invalid page value "%s"', async (page) => {
      const res = await api
        .get('/api/incidents')
        .query({ page });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test.each([
      '0',
      '-10',
      '15',
      '100',
      'abc',
      '10.5',
      '1e1',
      '',
    ])('rejects invalid limit value "%s"', async (limit) => {
      const res = await api
        .get('/api/incidents')
        .query({ limit });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test.each([
      'page=1&page=2',
      'limit=10&limit=20',
      'page%5Bvalue%5D=1',
      'limit%5Bvalue%5D=10',
    ])('rejects non-string parameters: %s', async (query) => {
      const res = await api.get(
        `/api/incidents?${query}`
      );

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test('rejects pagination offsets above 10000', async () => {
      const res = await api.get(
        '/api/incidents?page=1002&limit=10'
      );

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/offset/i);
    });

    test('accepts the maximum allowed pagination offset', async () => {
      const res = await api.get(
        '/api/incidents?page=1001&limit=10'
      );

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.total).toBe(55);
    });
  });

  describe('update and status rules', () => {
    test('updates normal fields', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          title: 'Updated title',
          severity: 'Low',
          assignee: 'Rohan',
        });

      expect(res.status).toBe(200);

      expect(res.body.data).toMatchObject({
        title: 'Updated title',
        severity: 'Low',
        assignee: 'Rohan',
      });
    });

    test('resolving sets resolvedAt and adds a timeline entry', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          status: 'Resolved',
        });

      expect(res.body.data.status).toBe('Resolved');
      expect(res.body.data.resolvedAt).not.toBeNull();

      const last =
        res.body.data.timeline[
          res.body.data.timeline.length - 1
        ];

      expect(last.message).toBe(
        'Status changed from Open to Resolved'
      );
    });

    test('re-opening clears resolvedAt', async () => {
      const created = (await createIncident()).body.data;

      await api
        .put(`/api/incidents/${created._id}`)
        .send({
          status: 'Resolved',
        });

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          status: 'Investigating',
        });

      expect(res.body.data.resolvedAt).toBeNull();
    });

    test('rejects an invalid status', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          status: 'Closed',
        });

      expect(res.status).toBe(400);
    });

    test('rejects an invalid severity on update', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          severity: 'Urgent',
        });

      expect(res.status).toBe(400);
    });

    test('returns 404 when updating a missing incident', async () => {
      const res = await api
        .put('/api/incidents/64b7f0c2a1b2c3d4e5f60718')
        .send({
          title: 'Nope nope',
        });

      expect(res.status).toBe(404);
    });

    test('can add root-cause analysis', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .put(`/api/incidents/${created._id}`)
        .send({
          rootCause: 'Missing index on orders',
        });

      expect(res.body.data.rootCause).toBe(
        'Missing index on orders'
      );
    });
  });

  describe('timeline', () => {
    test('adds an update with a timestamp', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .post(`/api/incidents/${created._id}/timeline`)
        .send({
          message: 'Looking at the logs',
        });

      expect(res.status).toBe(201);

      const last = res.body.data.timeline[1];

      expect(last.message).toBe('Looking at the logs');
      expect(last.status).toBe('Open');

      expect(
        new Date(last.createdAt).getTime()
      ).not.toBeNaN();
    });

    test('an update can also change the status', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .post(`/api/incidents/${created._id}/timeline`)
        .send({
          message: 'Fix deployed',
          status: 'Resolved',
        });

      expect(res.body.data.status).toBe('Resolved');
      expect(res.body.data.resolvedAt).not.toBeNull();
    });

    test('rejects an empty message', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .post(`/api/incidents/${created._id}/timeline`)
        .send({
          message: '   ',
        });

      expect(res.status).toBe(400);
    });

    test('rejects an invalid status', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .post(`/api/incidents/${created._id}/timeline`)
        .send({
          message: 'Hello',
          status: 'Done',
        });

      expect(res.status).toBe(400);
    });

    test('rejects a message that is too long', async () => {
      const created = (await createIncident()).body.data;

      const res = await api
        .post(`/api/incidents/${created._id}/timeline`)
        .send({
          message: 'x'.repeat(501),
        });

      expect(res.status).toBe(400);
    });
  });

  describe('delete', () => {
    test('deletes an incident and its postmortem', async () => {
      const created = (await createIncident()).body.data;

      await api
        .put(`/api/postmortems/incident/${created._id}`)
        .send({
          summary: 'Summary text',
          rootCause: 'Root cause text',
        });

      const res = await api.delete(
        `/api/incidents/${created._id}`
      );

      expect(res.status).toBe(200);
      expect(await Incident.countDocuments()).toBe(0);

      const Postmortem = require('../../models/Postmortem');

      expect(await Postmortem.countDocuments()).toBe(0);
    });

    test('returns 404 when deleting a missing incident', async () => {
      const res = await api.delete(
        '/api/incidents/64b7f0c2a1b2c3d4e5f60718'
      );

      expect(res.status).toBe(404);
    });
  });

  test('sorts the list oldest first when asked', async () => {
    await api.post('/api/incidents').send({
      title: 'First one',
      severity: 'Low',
    });

    await api.post('/api/incidents').send({
      title: 'Second one',
      severity: 'Low',
    });

    const res = await api.get(
      '/api/incidents?sort=oldest'
    );

    expect(
      res.body.data.map((i) => i.title)
    ).toEqual(['First one', 'Second one']);
  });
});
