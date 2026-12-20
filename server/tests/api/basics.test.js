
// API tests that do NOT need a database: they are rejected before any query runs.
const request = require('supertest');
const app = require('../../app');

describe('Basic API behaviour', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, status: 'ok' });
  });

  test('unknown route returns a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/);
  });

  test('malformed JSON body returns 400', async () => {
    const res = await request(app)
      .post('/api/services')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Request body is not valid JSON');
  });

  test.each([
    ['/api/incidents/not-an-id'],
    ['/api/services/123'],
    ['/api/postmortems/incident/xyz'],
  ])('invalid id in %s returns 400', async (url) => {
    const res = await request(app).get(url);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Invalid/);
  });

  test('repeated or object query parameters return 400, not a server error', async () => {
    const repeated = await request(app).get('/api/incidents?search=a&search=b');
    expect(repeated.status).toBe(400);
    const object = await request(app).get('/api/incidents?status[$ne]=Open');
    expect(object.status).toBe(400);
  });

  // Validation runs before anything is written, so these need no database.
  test('creating an incident without required fields returns field errors', async () => {
    const res = await request(app).post('/api/incidents').send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['title', 'severity']));
  });

  test('creating an incident with an invalid severity returns 400', async () => {
    const res = await request(app).post('/api/incidents').send({ title: 'Valid title', severity: 'Urgent' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('severity');
  });

  test('creating a service without a name returns 400', async () => {
    const res = await request(app).post('/api/services').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('name');
  });

  test('CORS allows the frontend origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('invalid filters on the incident list return 400', async () => {
    const severity = await request(app).get('/api/incidents?severity=Urgent');
    expect(severity.status).toBe(400);
    const status = await request(app).get('/api/incidents?status=Closed');
    expect(status.status).toBe(400);
    const service = await request(app).get('/api/incidents?service=abc');
    expect(service.status).toBe(400);
  });

  test('health check reports the database state', async () => {
    const res = await request(app).get('/api/health');
    expect(['connected', 'disconnected', 'connecting', 'disconnecting']).toContain(res.body.database);
  });

  test('sends basic security headers and hides X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test.each([
    ['/api/stats?days=5', /Invalid days/],
    ['/api/stats?tzOffset=abc', /Invalid tzOffset/],
    ['/api/incidents?sort=constructor', /Invalid sort/],
    ['/api/postmortems?status=Nope', /Invalid status/],
  ])('rejects bad query %s with 400 before touching the database', async (url, message) => {
    const res = await request(app).get(url);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(message);
  });

  // Oversized request body protection
  test('rejects oversized request bodies with 413', async () => {
    const bigBody = 'a'.repeat(101 * 1024);

    const res = await request(app)
      .post('/api/services')
      .set('Content-Type', 'application/json')
      .send({ name: bigBody });

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe(
      'Request body exceeds the 100 KB limit'
    );
  });

  // Verify that unapproved origins receive no CORS permission
  test('CORS does not allow unauthorized origins', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://unauthorized.example');

    expect(res.headers['access-control-allow-origin'])
      .toBeUndefined();
  });
});
