const request = require('supertest');
const mongoose = require('mongoose');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const app = require('../../app');
const User = require('../../models/User');
const Session = require('../../models/Session');

const {
  AUTH_CONFIG,
  getJwtSecret,
} = require('../../config/auth');

const {
  generateAccessToken,
  hashToken,
} = require('../../utils/tokens');

const {
  describeDb,
  connect,
  clearDatabase,
  disconnect,
} = require('../helpers/testDb');

const PASSWORD = 'Incidexa-Test-Password-2026!';
const EMAIL = 'engineer@example.com';

const SAFE_TEST_URI =
  /^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/;

describeDb('Authentication API', () => {
  let user;
  let passwordHash;
  let previousSecret;

  const login = (email = EMAIL, password = PASSWORD) =>
    request(app)
      .post('/api/auth/login')
      .send({ email, password });

  const getMe = (token) =>
    request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

  const logout = (token) =>
    request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

  const createSession = async (token, expiresAt) => {
    return Session.create({
      userId: user._id,
      tokenHash: hashToken(token),
      expiresAt:
        expiresAt || new Date(Date.now() + 900000),
      revokedAt: null,
    });
  };

  const signCustomToken = (options = {}) =>
    jwt.sign({}, getJwtSecret(), {
      algorithm: 'HS256',
      issuer: AUTH_CONFIG.JWT_ISSUER,
      audience: AUTH_CONFIG.JWT_AUDIENCE,
      subject: String(user._id),
      jwtid: crypto.randomUUID(),
      expiresIn: 900,
      ...options,
    });

  beforeAll(async () => {
    previousSecret = process.env.JWT_SECRET;

    process.env.JWT_SECRET = crypto
      .randomBytes(32)
      .toString('hex');

    // Safety: never connect these tests to Atlas
    // or another non-test database.
    if (!SAFE_TEST_URI.test(process.env.TEST_MONGO_URI || '')) {
      throw new Error(
        'Authentication tests require an isolated local test database.'
      );
    }

    await connect();

    passwordHash = await User.hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    user = await User.create({
      name: 'Test Engineer',
      email: EMAIL,
      passwordHash,
      role: 'Engineer',
      isActive: true,
    });
  });

  afterEach(async () => {
    // Only clear the isolated test database.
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

  describe('POST /api/auth/login', () => {
    test('logs in with valid credentials', async () => {
      const res = await login();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toEqual(
        expect.any(String)
      );
      expect(res.body.data.tokenType).toBe('Bearer');
      expect(res.body.data.expiresIn).toBe(900);
      expect(res.body.data.user.email).toBe(EMAIL);
      expect(res.body.data.user.role).toBe('Engineer');
    });

    test('normalizes email before authentication', async () => {
      const res = await login(
        '  ENGINEER@EXAMPLE.COM  '
      );

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe(EMAIL);
    });

    test('does not expose the password hash', async () => {
      const res = await login();

      expect(res.status).toBe(200);
      expect(res.body.data.user.passwordHash)
        .toBeUndefined();

      expect(JSON.stringify(res.body))
        .not.toContain(passwordHash);

      expect(JSON.stringify(res.body))
        .not.toContain(process.env.JWT_SECRET);
    });

    test('stores a hashed token instead of the raw token', async () => {
      const res = await login();

      expect(res.status).toBe(200);

      const token = res.body.data.accessToken;

      const session = await Session.findOne({
        userId: user._id,
      }).select('+tokenHash');

      expect(session).not.toBeNull();
      expect(session.tokenHash).toBe(hashToken(token));
      expect(session.tokenHash).not.toBe(token);
      expect(session.tokenHash).toMatch(/^[a-f0-9]{64}$/);
      expect(session.revokedAt).toBeNull();
    });

    test('matches session expiration with JWT expiration', async () => {
      const res = await login();

      expect(res.status).toBe(200);

      const payload = jwt.decode(
        res.body.data.accessToken
      );

      const session = await Session.findOne({
        userId: user._id,
      });

      expect(payload.exp - payload.iat).toBe(900);
      expect(session.expiresAt.getTime())
        .toBe(payload.exp * 1000);
    });

    test('rejects an incorrect password', async () => {
      const res = await login(
        EMAIL,
        'Incorrect-Password-2026!'
      );

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message)
        .toBe('Invalid email or password');

      expect(await Session.countDocuments()).toBe(0);
    });

    test('rejects an unknown email with a generic error', async () => {
      const res = await login(
        'unknown@example.com'
      );

      expect(res.status).toBe(401);
      expect(res.body.message)
        .toBe('Invalid email or password');
    });

    test('rejects disabled accounts', async () => {
      await User.updateOne(
        { _id: user._id },
        { $set: { isActive: false } }
      );

      const res = await login();

      expect(res.status).toBe(401);
      expect(res.body.message)
        .toBe('Invalid email or password');
      expect(await Session.countDocuments()).toBe(0);
    });

    test.each([
      ['missing email', { password: PASSWORD }],
      ['missing password', { email: EMAIL }],
      ['invalid email', {
        email: 'invalid-email',
        password: PASSWORD,
      }],
      ['non-string email', {
        email: 123,
        password: PASSWORD,
      }],
      ['non-string password', {
        email: EMAIL,
        password: 123,
      }],
      ['blank password', {
        email: EMAIL,
        password: '   ',
      }],
      ['oversized password', {
        email: EMAIL,
        password: 'a'.repeat(73),
      }],
      ['oversized UTF-8 password', {
        email: EMAIL,
        password: 'é'.repeat(37),
      }],
      ['array request body', []],
    ])('rejects %s', async (_, body) => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(await Session.countDocuments()).toBe(0);
    });

    test('creates different tokens for separate logins', async () => {
      const first = await login();
      const second = await login();

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);

      expect(first.body.data.accessToken)
        .not.toBe(second.body.data.accessToken);

      expect(await Session.countDocuments({
        userId: user._id,
      })).toBe(2);
    });

    test('blocks the sixth login attempt', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await login(
          EMAIL,
          'Incorrect-Password-2026!'
        );

        expect(res.status).toBe(401);
      }

      const blocked = await login();

      expect(blocked.status).toBe(429);
      expect(blocked.body.success).toBe(false);

      const retryAfter = Number(
        blocked.headers['retry-after']
      );

      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(300);
    });

    test('prevents caching of login responses', async () => {
      const res = await login();

      expect(res.status).toBe(200);
      expect(res.headers['cache-control'])
        .toContain('no-store');
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns the authenticated user profile', async () => {
      const signedIn = await login();

      expect(signedIn.status).toBe(200);

      const res = await getMe(
        signedIn.body.data.accessToken
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(EMAIL);
      expect(res.body.data.role).toBe('Engineer');
      expect(res.body.data.passwordHash).toBeUndefined();
    });

    test('rejects missing authorization', async () => {
      const res = await request(app)
        .get('/api/auth/me');

      expect(res.status).toBe(401);
    });

    test('rejects malformed authorization headers', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Basic invalid');

      expect(res.status).toBe(401);
    });

    test('rejects an invalid token', async () => {
      const res = await getMe('invalid.token.value');

      expect(res.status).toBe(401);
    });

    test('rejects a tampered token', async () => {
      const token = generateAccessToken(user._id);
      await createSession(token);

      const parts = token.split('.');

      parts[2] =
        (parts[2][0] === 'A' ? 'B' : 'A') +
        parts[2].slice(1);

      const res = await getMe(parts.join('.'));

      expect(res.status).toBe(401);
    });

    test('rejects a token with the wrong signing secret', async () => {
      const token = jwt.sign(
        {},
        crypto.randomBytes(32),
        {
          algorithm: 'HS256',
          issuer: AUTH_CONFIG.JWT_ISSUER,
          audience: AUTH_CONFIG.JWT_AUDIENCE,
          subject: String(user._id),
          jwtid: crypto.randomUUID(),
          expiresIn: 900,
        }
      );

      await createSession(token);

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test.each([
      ['wrong issuer', { issuer: 'untrusted-api' }],
      ['wrong audience', { audience: 'untrusted-client' }],
      ['wrong algorithm', { algorithm: 'HS384' }],
      ['expired token', { expiresIn: -60 }],
    ])('rejects %s', async (_, options) => {
      const token = signCustomToken(options);

      await createSession(token);

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('rejects tokens without an expiration claim', async () => {
      const token = jwt.sign({}, getJwtSecret(), {
        algorithm: 'HS256',
        issuer: AUTH_CONFIG.JWT_ISSUER,
        audience: AUTH_CONFIG.JWT_AUDIENCE,
        subject: String(user._id),
        jwtid: crypto.randomUUID(),
      });

      await createSession(token);

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('rejects a valid token without a database session', async () => {
      const token = generateAccessToken(user._id);

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('rejects an expired database session', async () => {
      const token = generateAccessToken(user._id);

      await createSession(
        token,
        new Date(Date.now() - 60000)
      );

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('rejects a revoked database session', async () => {
      const token = generateAccessToken(user._id);

      const session = await createSession(token);

      await Session.updateOne(
        { _id: session._id },
        { $set: { revokedAt: new Date() } }
      );

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('uses the current role from the database', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      await User.updateOne(
        { _id: user._id },
        { $set: { role: 'Viewer' } }
      );

      const res = await getMe(token);

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('Viewer');
    });

    test('rejects a user disabled after login', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      await User.updateOne(
        { _id: user._id },
        { $set: { isActive: false } }
      );

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('rejects a deleted user', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      await User.deleteOne({ _id: user._id });

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('prevents caching of user profile responses', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      const res = await getMe(token);

      expect(res.status).toBe(200);
      expect(res.headers['cache-control'])
        .toContain('no-store');
    });
  });

  describe('POST /api/auth/logout', () => {
    test('revokes the current session', async () => {
      const signedIn = await login();

      expect(signedIn.status).toBe(200);

      const token = signedIn.body.data.accessToken;

      const res = await logout(token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const session = await Session.findOne({
        tokenHash: hashToken(token),
      });

      expect(session.revokedAt).toBeInstanceOf(Date);
    });

    test('rejects token reuse after logout', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      const signedOut = await logout(token);

      expect(signedOut.status).toBe(200);

      const res = await getMe(token);

      expect(res.status).toBe(401);
    });

    test('does not revoke other active sessions', async () => {
      const firstToken = generateAccessToken(user._id);
      const secondToken = generateAccessToken(user._id);

      await createSession(firstToken);
      await createSession(secondToken);

      const signedOut = await logout(firstToken);

      expect(signedOut.status).toBe(200);

      const firstProfile = await getMe(firstToken);
      const secondProfile = await getMe(secondToken);

      expect(firstProfile.status).toBe(401);
      expect(secondProfile.status).toBe(200);
    });

    test('rejects unauthenticated logout', async () => {
      const res = await request(app)
        .post('/api/auth/logout');

      expect(res.status).toBe(401);
    });

    test('rejects repeated logout with a revoked token', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      const first = await logout(token);
      const second = await logout(token);

      expect(first.status).toBe(200);
      expect(second.status).toBe(401);
    });

    test('prevents caching of logout responses', async () => {
      const token = generateAccessToken(user._id);

      await createSession(token);

      const res = await logout(token);

      expect(res.status).toBe(200);
      expect(res.headers['cache-control'])
        .toContain('no-store');
    });
  });
});
