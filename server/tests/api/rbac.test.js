const request = require('supertest');
const app = require('../../app');

const Incident = require('../../models/Incident');
const Service = require('../../models/Service');
const Postmortem = require('../../models/Postmortem');
const User = require('../../models/User');

const { AUTH_CONFIG } = require('../../config/auth');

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

const {
  ADMIN,
  ENGINEER,
  VIEWER,
} = AUTH_CONFIG.ROLES;

describeDb('Role-Based Access Control API', () => {
  let admin;
  let engineer;
  let viewer;

  let adminApi;
  let engineerApi;
  let viewerApi;

  let incident;
  let service;
  let editableEntry;
  let protectedEntry;
  let restoreAuth;

  const postmortemBody = {
    status: 'Draft',
    summary: 'Test incident summary',
    rootCause: 'Test root cause analysis',
  };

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
    assertSafeTestDatabase();

    admin = await createAuthenticatedUser(ADMIN);
    engineer = await createAuthenticatedUser(ENGINEER);
    viewer = await createAuthenticatedUser(VIEWER);

    adminApi = authenticatedRequest(
      app,
      admin.token
    );

    engineerApi = authenticatedRequest(
      app,
      engineer.token
    );

    viewerApi = authenticatedRequest(
      app,
      viewer.token
    );

    const serviceResponse = await adminApi
      .post('/api/services')
      .send({
        name: 'RBAC Test Service',
        description: 'Service for permission testing',
        healthStatus: 'Operational',
      });

    expect(serviceResponse.status).toBe(201);

    service = serviceResponse.body.data;

    const incidentResponse = await adminApi
      .post('/api/incidents')
      .send({
        title: 'RBAC Test Incident',
        severity: 'High',
        services: [service._id],
      });

    expect(incidentResponse.status).toBe(201);

    incident = incidentResponse.body.data;

    protectedEntry = incident.timeline[0];

    const noteResponse = await adminApi
      .post(`/api/incidents/${incident._id}/timeline`)
      .send({
        message: 'Checking service availability',
      });

    expect(noteResponse.status).toBe(201);

    const timeline = noteResponse.body.data.timeline;

    editableEntry = timeline[timeline.length - 1];

    expect(editableEntry.isSystem).toBe(false);
    expect(protectedEntry.isSystem).toBe(true);

    const postmortemResponse = await adminApi
      .put(`/api/postmortems/incident/${incident._id}`)
      .send(postmortemBody);

    expect([200, 201]).toContain(
      postmortemResponse.status
    );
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

  const incidentUrl = () =>
    `/api/incidents/${incident._id}`;

  const serviceUrl = () =>
    `/api/services/${service._id}`;

  const postmortemUrl = () =>
    `/api/postmortems/incident/${incident._id}`;

  const timelineUrl = () =>
    `${incidentUrl()}/timeline`;

  const editableEntryUrl = () =>
    `${timelineUrl()}/${editableEntry._id}`;

  const protectedEntryUrl = () =>
    `${timelineUrl()}/${protectedEntry._id}`;

  const getRoleApi = (role) => {
    switch (role) {
      case ADMIN:
        return adminApi;

      case ENGINEER:
        return engineerApi;

      case VIEWER:
        return viewerApi;

      default:
        throw new Error('Unknown test role');
    }
  };

  const expectForbidden = (response) => {
    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  };

  // ----------------------------------------
  // Unauthenticated access
  // ----------------------------------------

  describe('unauthenticated access', () => {
    test.each([
      ['get', '/api/incidents'],
      ['post', '/api/incidents'],
      ['get', '/api/services'],
      ['post', '/api/services'],
      ['get', '/api/postmortems'],
      ['get', '/api/stats'],
    ])(
      'rejects unauthenticated %s %s',
      async (method, url) => {
        const res = await request(app)[method](url);

        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    );

    test.each([
      ['get', incidentUrl],
      ['put', incidentUrl],
      ['delete', incidentUrl],
      ['get', serviceUrl],
      ['put', serviceUrl],
      ['delete', serviceUrl],
      ['get', postmortemUrl],
      ['put', postmortemUrl],
      ['delete', postmortemUrl],
      ['post', timelineUrl],
      ['patch', editableEntryUrl],
      ['delete', editableEntryUrl],
    ])(
      'rejects unauthenticated %s on a protected resource',
      async (method, getUrl) => {
        const res = await request(app)[method](
          getUrl()
        );

        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    );

    test('keeps the health endpoint public', async () => {
      const res = await request(app)
        .get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ----------------------------------------
  // Read permissions for all roles
  // ----------------------------------------

  describe.each([
    ADMIN,
    ENGINEER,
    VIEWER,
  ])('%s read permissions', (role) => {
    test('can view dashboard statistics', async () => {
      const res = await getRoleApi(role)
        .get('/api/stats');

      expect(res.status).toBe(200);
    });

    test('can view the incident list', async () => {
      const res = await getRoleApi(role)
        .get('/api/incidents');

      expect(res.status).toBe(200);
    });

    test('can view incident details and timeline', async () => {
      const res = await getRoleApi(role)
        .get(incidentUrl());

      expect(res.status).toBe(200);

      expect(
        res.body.data.timeline.length
      ).toBeGreaterThan(0);
    });

    test('can view the service list', async () => {
      const res = await getRoleApi(role)
        .get('/api/services');

      expect(res.status).toBe(200);
    });

    test('can view service details', async () => {
      const res = await getRoleApi(role)
        .get(serviceUrl());

      expect(res.status).toBe(200);
    });

    test('can view the postmortem list', async () => {
      const res = await getRoleApi(role)
        .get('/api/postmortems');

      expect(res.status).toBe(200);
    });

    test('can view an incident postmortem', async () => {
      const res = await getRoleApi(role)
        .get(postmortemUrl());

      expect(res.status).toBe(200);
    });
  });

  // ----------------------------------------
  // Admin and Engineer write permissions
  // ----------------------------------------

  describe.each([
    ADMIN,
    ENGINEER,
  ])('%s shared write permissions', (role) => {
    test('can create an incident', async () => {
      const res = await getRoleApi(role)
        .post('/api/incidents')
        .send({
          title: 'Authorized new incident',
          severity: 'Medium',
        });

      expect(res.status).toBe(201);
    });

    test('can update an incident', async () => {
      const res = await getRoleApi(role)
        .put(incidentUrl())
        .send({
          title: 'Authorized incident update',
        });

      expect(res.status).toBe(200);

      expect(res.body.data.title).toBe(
        'Authorized incident update'
      );
    });

    test('can add a timeline note', async () => {
      const res = await getRoleApi(role)
        .post(timelineUrl())
        .send({
          message: 'Authorized investigation note',
        });

      expect(res.status).toBe(201);
    });

    test('can edit an ordinary timeline note', async () => {
      const res = await getRoleApi(role)
        .patch(editableEntryUrl())
        .send({
          message: 'Authorized timeline update',
        });

      expect(res.status).toBe(200);

      const entry = res.body.data.timeline.find(
        (item) => item._id === editableEntry._id
      );

      expect(entry.message).toBe(
        'Authorized timeline update'
      );
    });

    test('can delete an ordinary timeline note', async () => {
      const res = await getRoleApi(role)
        .delete(editableEntryUrl());

      expect(res.status).toBe(200);

      expect(
        res.body.data.timeline.some(
          (item) => item._id === editableEntry._id
        )
      ).toBe(false);
    });

    test('can update a postmortem', async () => {
      const res = await getRoleApi(role)
        .put(postmortemUrl())
        .send({
          ...postmortemBody,
          summary: 'Authorized postmortem update',
        });

      expect([200, 201]).toContain(res.status);

      const saved = await Postmortem.findOne({
        incident: incident._id,
      });

      expect(saved.summary).toBe(
        'Authorized postmortem update'
      );
    });

    test('can create a postmortem', async () => {
      const api = getRoleApi(role);

      const created = await api
        .post('/api/incidents')
        .send({
          title: 'Incident for new postmortem',
          severity: 'Medium',
          status: 'Resolved',
        });

      expect(created.status).toBe(201);

      const newIncidentId = created.body.data._id;

      const res = await api
        .put(
          `/api/postmortems/incident/${newIncidentId}`
        )
        .send(postmortemBody);

      expect([200, 201]).toContain(res.status);

      expect(
        await Postmortem.findOne({
          incident: newIncidentId,
        })
      ).not.toBeNull();
    });
  });

  // ----------------------------------------
  // Admin-only permissions
  // ----------------------------------------

  describe('Admin-only permissions', () => {
    test('Admin can create a service', async () => {
      const res = await adminApi
        .post('/api/services')
        .send({
          name: 'Admin Created Service',
        });

      expect(res.status).toBe(201);
    });

    test('Admin can update a service', async () => {
      const res = await adminApi
        .put(serviceUrl())
        .send({
          name: 'Admin Updated Service',
        });

      expect(res.status).toBe(200);

      expect(res.body.data.name).toBe(
        'Admin Updated Service'
      );
    });

    test('Admin can delete an unused service', async () => {
      const created = await adminApi
        .post('/api/services')
        .send({
          name: 'Unused Service',
        });

      expect(created.status).toBe(201);

      const id = created.body.data._id;

      const res = await adminApi
        .delete(`/api/services/${id}`);

      expect(res.status).toBe(200);

      expect(
        await Service.findById(id)
      ).toBeNull();
    });

    test('Admin can delete a postmortem', async () => {
      const res = await adminApi
        .delete(postmortemUrl());

      expect(res.status).toBe(200);

      expect(
        await Postmortem.findOne({
          incident: incident._id,
        })
      ).toBeNull();
    });

    test('Admin can delete an incident', async () => {
      const res = await adminApi
        .delete(incidentUrl());

      expect(res.status).toBe(200);

      expect(
        await Incident.findById(incident._id)
      ).toBeNull();
    });
  });

  // ----------------------------------------
  // Engineer and Viewer restrictions
  // ----------------------------------------

  describe.each([
    ENGINEER,
    VIEWER,
  ])('%s administrative restrictions', (role) => {
    test('cannot create a service', async () => {
      const res = await getRoleApi(role)
        .post('/api/services')
        .send({
          name: 'Forbidden Service',
        });

      expectForbidden(res);

      expect(
        await Service.findOne({
          name: 'Forbidden Service',
        })
      ).toBeNull();
    });

    test('cannot update a service', async () => {
      const res = await getRoleApi(role)
        .put(serviceUrl())
        .send({
          name: 'Forbidden Update',
        });

      expectForbidden(res);

      const saved = await Service.findById(
        service._id
      );

      expect(saved.name).toBe(service.name);
    });

    test('cannot delete a service', async () => {
      const created = await adminApi
        .post('/api/services')
        .send({
          name: 'Protected Unused Service',
        });

      expect(created.status).toBe(201);

      const id = created.body.data._id;

      const res = await getRoleApi(role)
        .delete(`/api/services/${id}`);

      expectForbidden(res);

      expect(
        await Service.findById(id)
      ).not.toBeNull();
    });

    test('cannot delete an incident', async () => {
      const res = await getRoleApi(role)
        .delete(incidentUrl());

      expectForbidden(res);

      expect(
        await Incident.findById(incident._id)
      ).not.toBeNull();
    });

    test('cannot delete a postmortem', async () => {
      const res = await getRoleApi(role)
        .delete(postmortemUrl());

      expectForbidden(res);

      expect(
        await Postmortem.findOne({
          incident: incident._id,
        })
      ).not.toBeNull();
    });
  });

  // ----------------------------------------
  // Viewer read-only restrictions
  // ----------------------------------------

  describe('Viewer read-only restrictions', () => {
    test('cannot create an incident', async () => {
      const res = await viewerApi
        .post('/api/incidents')
        .send({
          title: 'Forbidden Viewer Incident',
          severity: 'High',
        });

      expectForbidden(res);

      expect(
        await Incident.findOne({
          title: 'Forbidden Viewer Incident',
        })
      ).toBeNull();
    });

    test('cannot update an incident', async () => {
      const res = await viewerApi
        .put(incidentUrl())
        .send({
          title: 'Forbidden Viewer Update',
        });

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(saved.title).toBe(incident.title);
    });

    test('cannot add a timeline note', async () => {
      const res = await viewerApi
        .post(timelineUrl())
        .send({
          message: 'Forbidden Viewer Note',
        });

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(
        saved.timeline.some(
          (item) =>
            item.message === 'Forbidden Viewer Note'
        )
      ).toBe(false);
    });

    test('cannot edit an ordinary timeline note', async () => {
      const res = await viewerApi
        .patch(editableEntryUrl())
        .send({
          message: 'Forbidden Timeline Update',
        });

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(
        saved.timeline.id(editableEntry._id).message
      ).toBe(editableEntry.message);
    });

    test('cannot delete an ordinary timeline note', async () => {
      const res = await viewerApi
        .delete(editableEntryUrl());

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(
        saved.timeline.id(editableEntry._id)
      ).not.toBeNull();
    });

    test('cannot update a postmortem', async () => {
      const res = await viewerApi
        .put(postmortemUrl())
        .send({
          ...postmortemBody,
          summary: 'Forbidden Viewer Postmortem',
        });

      expectForbidden(res);

      const saved = await Postmortem.findOne({
        incident: incident._id,
      });

      expect(saved.summary).toBe(
        postmortemBody.summary
      );
    });

    test('cannot create a postmortem', async () => {
      const created = await adminApi
        .post('/api/incidents')
        .send({
          title: 'Viewer Postmortem Restriction',
          severity: 'High',
        });

      expect(created.status).toBe(201);

      const id = created.body.data._id;

      const res = await viewerApi
        .put(`/api/postmortems/incident/${id}`)
        .send(postmortemBody);

      expectForbidden(res);

      expect(
        await Postmortem.findOne({
          incident: id,
        })
      ).toBeNull();
    });
  });

  // ----------------------------------------
  // Protected timeline history
  // ----------------------------------------

  describe.each([
    ADMIN,
    ENGINEER,
    VIEWER,
  ])('%s protected timeline restrictions', (role) => {
    test('cannot edit protected timeline history', async () => {
      const res = await getRoleApi(role)
        .patch(protectedEntryUrl())
        .send({
          message: 'Attempted history modification',
        });

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(
        saved.timeline.id(protectedEntry._id).message
      ).toBe(protectedEntry.message);
    });

    test('cannot delete protected timeline history', async () => {
      const res = await getRoleApi(role)
        .delete(protectedEntryUrl());

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(
        saved.timeline.id(protectedEntry._id)
      ).not.toBeNull();
    });
  });

  // ----------------------------------------
  // Privilege escalation protection
  // ----------------------------------------

  describe('privilege escalation protection', () => {
    test('ignores a forged Admin role header', async () => {
      const res = await viewerApi
        .delete(incidentUrl())
        .set('X-Role', ADMIN);

      expectForbidden(res);
    });

    test('ignores a forged role in the request body', async () => {
      const res = await viewerApi
        .post('/api/incidents')
        .send({
          title: 'Privilege Escalation Attempt',
          severity: 'High',
          role: ADMIN,
        });

      expectForbidden(res);

      expect(
        await Incident.findOne({
          title: 'Privilege Escalation Attempt',
        })
      ).toBeNull();
    });

    test('ignores a forged role in query parameters', async () => {
      const res = await viewerApi
        .delete(`${incidentUrl()}?role=Admin`);

      expectForbidden(res);
    });

    test('uses the current database role after a downgrade', async () => {
      await User.updateOne(
        { _id: engineer.user._id },
        {
          $set: {
            role: VIEWER,
          },
        }
      );

      const res = await engineerApi
        .put(incidentUrl())
        .send({
          title: 'Downgraded Engineer Update',
        });

      expectForbidden(res);

      const saved = await Incident.findById(
        incident._id
      );

      expect(saved.title).toBe(incident.title);
    });

    test('uses the current database role after an upgrade', async () => {
      await User.updateOne(
        { _id: viewer.user._id },
        {
          $set: {
            role: ENGINEER,
          },
        }
      );

      const res = await viewerApi
        .put(incidentUrl())
        .send({
          title: 'Upgraded Engineer Update',
        });

      expect(res.status).toBe(200);

      expect(res.body.data.title).toBe(
        'Upgraded Engineer Update'
      );
    });

    test('rejects an existing token after account deactivation', async () => {
      await User.updateOne(
        { _id: engineer.user._id },
        {
          $set: {
            isActive: false,
          },
        }
      );

      const res = await engineerApi
        .get('/api/incidents');

      expect(res.status).toBe(401);
    });

    test('rejects protected API access after logout', async () => {
      const logout = await engineerApi
        .post('/api/auth/logout');

      expect(logout.status).toBe(200);

      const res = await engineerApi
        .get('/api/incidents');

      expect(res.status).toBe(401);
    });

    test('checks permissions before validating resource IDs', async () => {
      const res = await viewerApi
        .delete('/api/incidents/invalid-id');

      expectForbidden(res);
    });
  });
});
