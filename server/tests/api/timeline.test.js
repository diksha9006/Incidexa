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

describeDb('Timeline Edit and Delete API', () => {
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

  const missingId = '64b7f0c2a1b2c3d4e5f60718';

  // Create a test incident.
  const createIncident = async (data = {}) => {
    const res = await api
      .post('/api/incidents')
      .send({
        title: 'Timeline test incident',
        severity: 'High',
        ...data,
      });

    expect(res.status).toBe(201);

    return res.body.data;
  };

  // Add a timeline note.
  const addNote = async (incidentId, data = {}) => {
    const res = await api
      .post(`/api/incidents/${incidentId}/timeline`)
      .send({
        message: 'Checking application logs',
        ...data,
      });

    expect(res.status).toBe(201);

    const incident = res.body.data;

    return {
      incident,
      entry: incident.timeline[incident.timeline.length - 1],
    };
  };

  // Create an incident with an editable note.
  const createEditableEntry = async (data = {}) => {
    const incident = await createIncident(data);

    return addNote(incident._id);
  };

  const entryUrl = (incidentId, entryId) =>
    `/api/incidents/${incidentId}/timeline/${entryId}`;

  describe('timeline creation', () => {
    test('marks ordinary timeline notes as editable', async () => {
      const { entry } = await createEditableEntry();

      expect(entry._id).toBeDefined();
      expect(entry.isSystem).toBe(false);
      expect(entry.editedAt).toBeNull();
      expect(entry.status).toBe('Open');
    });

    test('marks the initial incident entry as protected', async () => {
      const incident = await createIncident();

      expect(incident.timeline[0].isSystem).toBe(true);

      expect(incident.timeline[0].message).toBe(
        'Incident reported'
      );
    });

    test('marks status-changing timeline entries as protected', async () => {
      const incident = await createIncident();

      const result = await addNote(incident._id, {
        message: 'Issue resolved',
        status: 'Resolved',
      });

      expect(result.entry.isSystem).toBe(true);
      expect(result.incident.status).toBe('Resolved');
      expect(result.incident.resolvedAt).not.toBeNull();
    });

    test('allows editing a note that specifies the current status', async () => {
      const incident = await createIncident();

      const { entry } = await addNote(incident._id, {
        message: 'Still investigating the issue',
        status: 'Open',
      });

      expect(entry.isSystem).toBe(false);
    });
  });

  describe('edit timeline entry', () => {
    test('updates an individual timeline message', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const res = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Updated investigation details',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const updated = res.body.data.timeline.find(
        (item) => item._id === entry._id
      );

      expect(updated.message).toBe(
        'Updated investigation details'
      );

      expect(res.body.data.timeline).toHaveLength(2);
    });

    test('trims whitespace from an edited message', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const res = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: '   Updated note   ',
        });

      expect(res.status).toBe(200);

      const updated = res.body.data.timeline.find(
        (item) => item._id === entry._id
      );

      expect(updated.message).toBe('Updated note');
    });

    test('records editedAt and preserves the original timestamp', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const res = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Corrected timeline note',
        });

      expect(res.status).toBe(200);

      const updated = res.body.data.timeline.find(
        (item) => item._id === entry._id
      );

      expect(updated.editedAt).not.toBeNull();

      expect(
        new Date(updated.editedAt).getTime()
      ).not.toBeNaN();

      expect(
        new Date(updated.editedAt).getTime()
      ).toBeGreaterThanOrEqual(
        new Date(entry.createdAt).getTime()
      );

      expect(updated.createdAt).toBe(entry.createdAt);
      expect(updated.status).toBe(entry.status);
      expect(updated.isSystem).toBe(false);
    });

    test('persists edited messages in MongoDB', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const updated = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Persisted timeline update',
        });

      expect(updated.status).toBe(200);

      const res = await api.get(
        `/api/incidents/${incident._id}`
      );

      expect(res.status).toBe(200);

      const saved = res.body.data.timeline.find(
        (item) => item._id === entry._id
      );

      expect(saved.message).toBe(
        'Persisted timeline update'
      );

      expect(saved.editedAt).not.toBeNull();
    });

    test('preserves incident status and resolvedAt after editing', async () => {
      const { incident, entry } =
        await createEditableEntry({
          status: 'Resolved',
        });

      const res = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Updated resolution note',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('Resolved');

      expect(res.body.data.resolvedAt).toBe(
        incident.resolvedAt
      );
    });
  });

  describe('delete timeline entry', () => {
    test('deletes only the selected timeline note', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const second = await addNote(incident._id, {
        message: 'Second investigation note',
      });

      const res = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      expect(res.body.data.timeline).toHaveLength(2);

      const remainingIds = res.body.data.timeline.map(
        (item) => item._id
      );

      expect(remainingIds).not.toContain(entry._id);
      expect(remainingIds).toContain(second.entry._id);

      expect(res.body.data.timeline[0].message).toBe(
        'Incident reported'
      );
    });

    test('persists timeline deletion in MongoDB', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const deleted = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(deleted.status).toBe(200);

      const res = await api.get(
        `/api/incidents/${incident._id}`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.timeline).toHaveLength(1);

      expect(
        res.body.data.timeline.some(
          (item) => item._id === entry._id
        )
      ).toBe(false);
    });

    test('preserves incident status and resolvedAt after deletion', async () => {
      const { incident, entry } =
        await createEditableEntry({
          status: 'Resolved',
        });

      const res = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('Resolved');

      expect(res.body.data.resolvedAt).toBe(
        incident.resolvedAt
      );
    });
  });

  describe('protected timeline history', () => {
    test('rejects editing the initial incident entry', async () => {
      const incident = await createIncident();
      const entry = incident.timeline[0];

      const res = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Modified initial history',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('rejects deleting the initial incident entry', async () => {
      const incident = await createIncident();
      const entry = incident.timeline[0];

      const res = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('protects automatic status change history', async () => {
      const incident = await createIncident();

      const updated = await api
        .put(`/api/incidents/${incident._id}`)
        .send({
          status: 'Investigating',
        });

      expect(updated.status).toBe(200);

      const timeline = updated.body.data.timeline;
      const entry = timeline[timeline.length - 1];

      expect(entry.isSystem).toBe(true);

      const edit = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Changed status history',
        });

      const remove = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(edit.status).toBe(403);
      expect(remove.status).toBe(403);
    });

    test('protects timeline notes that change incident status', async () => {
      const incident = await createIncident();

      const { entry } = await addNote(incident._id, {
        message: 'Fix deployed successfully',
        status: 'Resolved',
      });

      const edit = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Modified resolution history',
        });

      const remove = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(edit.status).toBe(403);
      expect(remove.status).toBe(403);
    });

    test('protects legacy entries without an isSystem field', async () => {
      const { incident, entry } =
        await createEditableEntry();

      assertSafeTestDatabase();

      const stored = await Incident.findById(
        incident._id
      );

      const storedEntry = stored.timeline.id(entry._id);

      // Simulate a legacy entry created before isSystem existed.
      await Incident.collection.updateOne(
        {
          _id: stored._id,
          'timeline._id': storedEntry._id,
        },
        {
          $unset: {
            'timeline.$.isSystem': '',
          },
        }
      );

      const edit = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'Modified legacy entry',
        });

      const remove = await api.delete(
        entryUrl(incident._id, entry._id)
      );

      expect(edit.status).toBe(403);
      expect(remove.status).toBe(403);
    });
  });

  describe('validation and error handling', () => {
    test('rejects invalid incident IDs', async () => {
      const { entry } = await createEditableEntry();

      const edit = await api
        .patch(entryUrl('invalid-id', entry._id))
        .send({
          message: 'Updated note',
        });

      const remove = await api.delete(
        entryUrl('invalid-id', entry._id)
      );

      expect(edit.status).toBe(400);
      expect(remove.status).toBe(400);
    });

    test('rejects invalid timeline entry IDs', async () => {
      const incident = await createIncident();

      const edit = await api
        .patch(entryUrl(incident._id, 'invalid-id'))
        .send({
          message: 'Updated note',
        });

      const remove = await api.delete(
        entryUrl(incident._id, 'invalid-id')
      );

      expect(edit.status).toBe(400);
      expect(remove.status).toBe(400);
    });

    test('returns 404 for a missing incident', async () => {
      const { entry } = await createEditableEntry();

      const edit = await api
        .patch(entryUrl(missingId, entry._id))
        .send({
          message: 'Updated note',
        });

      const remove = await api.delete(
        entryUrl(missingId, entry._id)
      );

      expect(edit.status).toBe(404);
      expect(remove.status).toBe(404);
    });

    test('returns 404 for a missing timeline entry', async () => {
      const incident = await createIncident();

      const edit = await api
        .patch(entryUrl(incident._id, missingId))
        .send({
          message: 'Updated note',
        });

      const remove = await api.delete(
        entryUrl(incident._id, missingId)
      );

      expect(edit.status).toBe(404);
      expect(remove.status).toBe(404);
    });

    test('rejects empty and missing messages', async () => {
      const { incident, entry } =
        await createEditableEntry();

      for (const body of [
        {},
        { message: '' },
        { message: '   ' },
      ]) {
        const res = await api
          .patch(entryUrl(incident._id, entry._id))
          .send(body);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }
    });

    test('rejects non-string messages', async () => {
      const { incident, entry } =
        await createEditableEntry();

      for (const message of [
        123,
        null,
        true,
        {},
        [],
      ]) {
        const res = await api
          .patch(entryUrl(incident._id, entry._id))
          .send({ message });

        expect(res.status).toBe(400);
      }
    });

    test('enforces the 500-character message limit', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const valid = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'x'.repeat(500),
        });

      expect(valid.status).toBe(200);

      const invalid = await api
        .patch(entryUrl(incident._id, entry._id))
        .send({
          message: 'x'.repeat(501),
        });

      expect(invalid.status).toBe(400);
      expect(invalid.body.success).toBe(false);
    });

    test('rejects attempts to modify protected fields', async () => {
      const { incident, entry } =
        await createEditableEntry();

      const protectedFields = [
        { status: 'Resolved' },
        { isSystem: true },
        { createdAt: '2020-01-01' },
        { editedAt: '2020-01-01' },
        { _id: missingId },
        { resolvedAt: '2020-01-01' },
      ];

      for (const fields of protectedFields) {
        const res = await api
          .patch(entryUrl(incident._id, entry._id))
          .send({
            message: 'Attempted field modification',
            ...fields,
          });

        expect(res.status).toBe(400);
      }
    });

    test('rejects access to a timeline entry through another incident', async () => {
      const first = await createEditableEntry();

      const second = await createIncident({
        title: 'Another test incident',
      });

      const edit = await api
        .patch(entryUrl(second._id, first.entry._id))
        .send({
          message: 'Incorrect incident update',
        });

      const remove = await api.delete(
        entryUrl(second._id, first.entry._id)
      );

      expect(edit.status).toBe(404);
      expect(remove.status).toBe(404);

      const original = await api.get(
        `/api/incidents/${first.incident._id}`
      );

      expect(original.status).toBe(200);

      const originalEntry = original.body.data.timeline.find(
        (item) => item._id === first.entry._id
      );

      expect(originalEntry.message).toBe(
        first.entry.message
      );
    });
  });
});
