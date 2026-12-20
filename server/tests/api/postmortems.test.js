const request = require('supertest');
const app = require('../../app');
const { describeDb, connect, clearDatabase, disconnect } = require('../helpers/testDb');

describeDb('Postmortems API', () => {
  beforeAll(connect);
  afterEach(clearDatabase);
  afterAll(disconnect);

  let incidentId;
  beforeEach(async () => {
    const res = await request(app).post('/api/incidents').send({ title: 'Checkout outage', severity: 'Critical' });
    incidentId = res.body.data._id;
  });

  const validBody = {
    summary: 'Checkout was down for 30 minutes.',
    impact: 'Around 200 failed orders.',
    rootCause: 'A bad configuration was deployed.',
    whatWentWell: 'Quick rollback.',
    whatWentWrong: 'No config validation.',
    actionItems: [
      { description: 'Restore the previous config', type: 'Corrective', owner: 'Aarav', done: true },
      { description: 'Add config validation in CI', type: 'Preventive', owner: 'Meera' },
    ],
  };

  test('returns 404 before a postmortem exists', async () => {
    const res = await request(app).get(`/api/postmortems/incident/${incidentId}`);
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/No postmortem/);
  });

  test('creates a postmortem with corrective and preventive actions', async () => {
    const res = await request(app).put(`/api/postmortems/incident/${incidentId}`).send(validBody);
    expect(res.status).toBe(201);
    expect(res.body.data.actionItems).toHaveLength(2);
    expect(res.body.data.actionItems[0]).toMatchObject({ type: 'Corrective', done: true });
    expect(res.body.data.actionItems[1]).toMatchObject({ type: 'Preventive', done: false });
  });

  test('updates the same postmortem on the second save (200, not a duplicate)', async () => {
    await request(app).put(`/api/postmortems/incident/${incidentId}`).send(validBody);
    const res = await request(app)
      .put(`/api/postmortems/incident/${incidentId}`)
      .send({ summary: 'Updated summary' });
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toBe('Updated summary');
    expect(res.body.data.rootCause).toBe(validBody.rootCause); // unchanged
  });

  test('can be read back', async () => {
    await request(app).put(`/api/postmortems/incident/${incidentId}`).send(validBody);
    const res = await request(app).get(`/api/postmortems/incident/${incidentId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toBe(validBody.summary);
  });

  test('marks the incident as having a postmortem', async () => {
    await request(app).put(`/api/postmortems/incident/${incidentId}`).send(validBody);
    const res = await request(app).get(`/api/incidents/${incidentId}`);
    expect(res.body.data.hasPostmortem).toBe(true);
  });

  test('requires summary and root cause', async () => {
    const res = await request(app).put(`/api/postmortems/incident/${incidentId}`).send({});
    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['summary', 'rootCause']));
  });

  test('rejects an invalid action type', async () => {
    const res = await request(app)
      .put(`/api/postmortems/incident/${incidentId}`)
      .send({ ...validBody, actionItems: [{ description: 'Something to do', type: 'Random' }] });
    expect(res.status).toBe(400);
  });

  test('returns 404 for an incident that does not exist', async () => {
    const res = await request(app)
      .put('/api/postmortems/incident/64b7f0c2a1b2c3d4e5f60718')
      .send(validBody);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Incident not found');
  });

  test('deletes a postmortem, then returns 404 when deleting again', async () => {
    await request(app).put(`/api/postmortems/incident/${incidentId}`).send(validBody);
    const first = await request(app).delete(`/api/postmortems/incident/${incidentId}`);
    expect(first.status).toBe(200);
    const second = await request(app).delete(`/api/postmortems/incident/${incidentId}`);
    expect(second.status).toBe(404);
  });

  test('saves status, contributing factors and lessons learned', async () => {
    const res = await request(app)
      .put(`/api/postmortems/incident/${incidentId}`)
      .send({ ...validBody, status: 'In Review', contributingFactors: 'No staging parity', lessonsLearned: 'Validate configs' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'In Review', contributingFactors: 'No staging parity', lessonsLearned: 'Validate configs' });
  });

  test('rejects an invalid postmortem status', async () => {
    const res = await request(app).put(`/api/postmortems/incident/${incidentId}`).send({ ...validBody, status: 'Archived' });
    expect(res.status).toBe(400);
  });

  test('lists postmortems with their incident and filters by status', async () => {
    await request(app).put(`/api/postmortems/incident/${incidentId}`).send({ ...validBody, status: 'Published' });
    const all = await request(app).get('/api/postmortems');
    expect(all.status).toBe(200);
    expect(all.body.count).toBe(1);
    expect(all.body.data[0].incident.title).toBe('Checkout outage');

    const drafts = await request(app).get('/api/postmortems?status=Draft');
    expect(drafts.body.count).toBe(0);
  });
});
