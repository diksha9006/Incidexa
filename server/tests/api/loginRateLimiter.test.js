const express = require('express');
const request = require('supertest');
const crypto = require('crypto');
const mongoose = require('mongoose');

const LoginAttempt = require('../../models/LoginAttempt');
const loginRateLimiter = require('../../middleware/loginRateLimiter');
const errorHandler = require('../../middleware/errorHandler');

const {
  describeDb,
  connect,
  clearDatabase,
  disconnect,
} = require('../helpers/testDb');

const {
  AUTH_CONFIG,
} = require('../../config/auth');

// Isolated Express application for middleware testing.
const app = express();

app.set('trust proxy', false);
app.use(express.json());

app.post('/login', loginRateLimiter, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Login request allowed',
  });
});

app.use(errorHandler);

const TEST_EMAIL = 'engineer@example.com';

function login(email = TEST_EMAIL) {
  return request(app)
    .post('/login')
    .send({
      email,
      password: 'TemporaryTestPassword123!',
    });
}

describeDb('Login rate-limiting middleware', () => {
  let previousSecret;

  beforeAll(async () => {
    previousSecret = process.env.JWT_SECRET;

    process.env.JWT_SECRET = crypto
      .randomBytes(32)
      .toString('hex');

    // Refuse external or production database connections.
    const uri = process.env.TEST_MONGO_URI || '';

    if (
      !/^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/.test(uri)
    ) {
      throw new Error(
        'Rate limiter tests require the isolated local incidexa_test database'
      );
    }

    await connect();

    await LoginAttempt.init();
  });

  afterEach(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === 'incidexa_test' &&
      ['127.0.0.1', 'localhost'].includes(
        mongoose.connection.host
      )
    ) {
      await clearDatabase();
    }
  });

  afterAll(async () => {
    try {
      await disconnect();
    } finally {
      if (previousSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousSecret;
      }
    }
  });

  test('allows the first five email login attempts', async () => {
    for (
      let i = 0;
      i < AUTH_CONFIG.MAX_EMAIL_ATTEMPTS;
      i++
    ) {
      const res = await login();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    }
  });

  test('rejects the sixth email attempt with HTTP 429', async () => {
    for (let i = 0; i < 5; i++) {
      await login().expect(200);
    }

    const res = await login();

    expect(res.status).toBe(429);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe(
      'Too many login attempts. Please try again later.'
    );
  });

  test('normalizes email case and whitespace', async () => {
    await login(' ENGINEER@example.com ').expect(200);
    await login('Engineer@Example.com').expect(200);
    await login('engineer@example.com').expect(200);
    await login('ENGINEER@EXAMPLE.COM').expect(200);
    await login(' engineer@example.com ').expect(200);

    await login(TEST_EMAIL).expect(429);

    const records = await LoginAttempt.find({
      scope: 'email',
    });

    expect(records).toHaveLength(1);
    expect(records[0].attempts).toBe(6);
  });

  test('maintains separate counters for different emails', async () => {
    for (let i = 0; i < 5; i++) {
      await login(TEST_EMAIL).expect(200);
    }

    await login(TEST_EMAIL).expect(429);

    await login('viewer@example.com').expect(200);

    expect(
      await LoginAttempt.countDocuments({
        scope: 'email',
      })
    ).toBe(2);
  });

  test('allows the first thirty attempts from one IP', async () => {
    for (
      let i = 0;
      i < AUTH_CONFIG.MAX_IP_ATTEMPTS;
      i++
    ) {
      await login(
        `user${i}@example.com`
      ).expect(200);
    }

    const record = await LoginAttempt.findOne({
      scope: 'ip',
    });

    expect(record.attempts).toBe(30);
  });

  test('rejects the thirty-first attempt from one IP', async () => {
    for (let i = 0; i < 30; i++) {
      await login(
        `user${i}@example.com`
      ).expect(200);
    }

    await login(
      'another-user@example.com'
    ).expect(429);
  });

  test('resets expired rate-limit windows', async () => {
    for (let i = 0; i < 5; i++) {
      await login().expect(200);
    }

    await login().expect(429);

    const expiredAt = new Date(
      Date.now() - 1000
    );

    await LoginAttempt.updateMany(
      {},
      {
        $set: {
          expiresAt: expiredAt,
        },
      }
    );

    await login().expect(200);

    const records = await LoginAttempt.find({});

    expect(records).toHaveLength(2);

    for (const record of records) {
      expect(record.attempts).toBe(1);

      expect(
        record.expiresAt.getTime()
      ).toBeGreaterThan(Date.now());
    }
  });

  test('concurrent requests cannot bypass the email limit', async () => {
    const responses = await Promise.all(
      Array.from(
        { length: 10 },
        () => login()
      )
    );

    const allowed = responses.filter(
      (res) => res.status === 200
    );

    const blocked = responses.filter(
      (res) => res.status === 429
    );

    expect(allowed).toHaveLength(5);
    expect(blocked).toHaveLength(5);

    expect(
      await LoginAttempt.countDocuments({
        scope: 'email',
      })
    ).toBe(1);
  });

  test('returns a valid Retry-After header', async () => {
    for (let i = 0; i < 5; i++) {
      await login().expect(200);
    }

    const res = await login();

    expect(res.status).toBe(429);

    const retryAfter = Number(
      res.headers['retry-after']
    );

    expect(
      Number.isInteger(retryAfter)
    ).toBe(true);

    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(300);
  });

  test('stores hashed email and IP identifiers', async () => {
    await login().expect(200);

    const records = await LoginAttempt.find({});

    expect(records).toHaveLength(2);

    for (const record of records) {
      expect(record.key).toMatch(
        /^(email|ip):[a-f0-9]{64}$/
      );

      expect(record.key).not.toContain(TEST_EMAIL);
      expect(record.key).not.toContain('127.0.0.1');
    }

    const expectedEmailKey =
      'email:' +
      crypto
        .createHmac(
          'sha256',
          Buffer.from(process.env.JWT_SECRET, 'hex')
        )
        .update(`email:${TEST_EMAIL}`, 'utf8')
        .digest('hex');

    const emailRecord = records.find(
      (record) => record.scope === 'email'
    );

    expect(emailRecord.key).toBe(expectedEmailKey);
  });

  test('malformed email requests count toward IP limits', async () => {
    for (let i = 0; i < 30; i++) {
      await login('invalid-email').expect(200);
    }

    expect(
      await LoginAttempt.countDocuments({
        scope: 'email',
      })
    ).toBe(0);

    await login('invalid-email').expect(429);
  });

  test('untrusted forwarded IP headers cannot bypass limits', async () => {
    for (let i = 0; i < 30; i++) {
      await request(app)
        .post('/login')
        .set(
          'X-Forwarded-For',
          `192.0.2.${i + 1}`
        )
        .send({
          email: `user${i}@example.com`,
          password: 'TemporaryTestPassword123!',
        })
        .expect(200);
    }

    await request(app)
      .post('/login')
      .set('X-Forwarded-For', '198.51.100.10')
      .send({
        email: 'new-user@example.com',
        password: 'TemporaryTestPassword123!',
      })
      .expect(429);

    expect(
      await LoginAttempt.countDocuments({
        scope: 'ip',
      })
    ).toBe(1);
  });
});
