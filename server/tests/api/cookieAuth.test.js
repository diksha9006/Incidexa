const request = require('supertest');
const mongoose = require('mongoose');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const app = require('../../app');
const User = require('../../models/User');
const Session = require('../../models/Session');

const {
  hashToken,
} = require('../../utils/tokens');

const {
  describeDb,
  connect,
  clearDatabase,
  disconnect,
} = require('../helpers/testDb');

const PASSWORD = 'Incidexa-Cookie-Test-2026!';
const EMAIL = 'cookie-engineer@example.com';
const ADMIN_EMAIL = 'cookie-admin@example.com';

const ORIGIN = 'http://localhost:5173';

const SAFE_TEST_URI =
  /^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/;

describeDb('Cookie Authentication Security', () => {
  let engineer;
  let admin;
  let passwordHash;

  let previousSecret;
  let previousClientUrl;
  let previousNodeEnv;

  // ========================================
  // REQUEST HELPERS
  // ========================================

  const browserHeaders = (req) =>
    req
      .set('Origin', ORIGIN)
      .set('X-Session-Mode', 'cookie')
      .set('X-Incidexa-Request', '1')
      .set('Sec-Fetch-Site', 'same-origin');

  const cookieLogin = async (email = EMAIL) => {
    const res = await browserHeaders(
      request(app).post('/api/auth/login')
    ).send({
      email,
      password: PASSWORD,
    });

    expect(res.status).toBe(200);

    const cookies = res.headers['set-cookie'];

    expect(Array.isArray(cookies)).toBe(true);

    const rawCookie = cookies.find(
      (cookie) =>
        cookie.startsWith('incidexa_session=')
    );

    expect(rawCookie).toBeDefined();

    const cookie = rawCookie.split(';')[0];

    const token = cookie.slice(
      'incidexa_session='.length
    );

    return {
      response: res,
      cookie,
      rawCookie,
      token,
      binding: res.body.data.sessionBinding,
      user: res.body.data.user,
      expiresAt: res.body.data.expiresAt,
    };
  };

  const restore = (session) =>
    browserHeaders(
      request(app).get('/api/auth/me')
    )
      .set('Cookie', session.cookie)
      .set('X-Incidexa-Restore', '1');

  const boundRequest = (req, session) =>
    browserHeaders(req)
      .set('Cookie', session.cookie)
      .set(
        'X-Incidexa-Session',
        session.binding
      );

  const getMe = (session) =>
    boundRequest(
      request(app).get('/api/auth/me'),
      session
    );

  const logout = (session) =>
    boundRequest(
      request(app).post('/api/auth/logout'),
      session
    );

  // ========================================
  // ISOLATED TEST DATABASE
  // ========================================

  beforeAll(async () => {
    previousSecret = process.env.JWT_SECRET;
    previousClientUrl = process.env.CLIENT_URL;
    previousNodeEnv = process.env.NODE_ENV;

    process.env.JWT_SECRET = crypto
      .randomBytes(32)
      .toString('hex');

    process.env.CLIENT_URL = ORIGIN;

    if (
      !SAFE_TEST_URI.test(
        process.env.TEST_MONGO_URI || ''
      )
    ) {
      throw new Error(
        'Cookie authentication tests require an isolated local test database.'
      );
    }

    await connect();

    passwordHash = await User.hashPassword(
      PASSWORD
    );
  });

  beforeEach(async () => {
    engineer = await User.create({
      name: 'Cookie Test Engineer',
      email: EMAIL,
      passwordHash,
      role: 'Engineer',
      isActive: true,
    });

    admin = await User.create({
      name: 'Cookie Test Admin',
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'Admin',
      isActive: true,
    });
  });

  afterEach(async () => {
    process.env.NODE_ENV =
      previousNodeEnv || 'test';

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
      const restoreEnv = (key, value) => {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      };

      restoreEnv('JWT_SECRET', previousSecret);
      restoreEnv('CLIENT_URL', previousClientUrl);
      restoreEnv('NODE_ENV', previousNodeEnv);
    }
  });

  // ========================================
  // COOKIE LOGIN SECURITY
  // ========================================

  describe('Cookie login', () => {
    test('sets an HttpOnly session cookie', async () => {
      const session = await cookieLogin();

      expect(session.rawCookie)
        .toMatch(/;\s*HttpOnly/i);

      expect(session.rawCookie)
        .toMatch(/;\s*SameSite=Strict/i);

      expect(session.rawCookie)
        .toMatch(/;\s*Path=\/api(?:;|$)/i);

      expect(session.rawCookie)
        .toMatch(/;\s*Max-Age=900(?:;|$)/i);

      expect(session.rawCookie)
        .not.toMatch(/;\s*Domain=/i);
    });

    test('does not expose the JWT in JSON', async () => {
      const session = await cookieLogin();

      expect(session.response.body.data.accessToken)
        .toBeUndefined();

      expect(session.response.body.data.tokenType)
        .toBeUndefined();

      expect(
        JSON.stringify(session.response.body)
      ).not.toContain(session.token);

      expect(session.binding)
        .toEqual(expect.any(String));

      expect(session.binding)
        .toBe(jwt.decode(session.token).jti);
    });

    test('stores only the hashed session token', async () => {
      const session = await cookieLogin();

      const stored = await Session.findOne({
        userId: engineer._id,
      }).select('+tokenHash');

      expect(stored).not.toBeNull();

      expect(stored.tokenHash)
        .toBe(hashToken(session.token));

      expect(stored.tokenHash)
        .not.toBe(session.token);
    });

    test('sets Secure cookies in production', async () => {
      process.env.NODE_ENV = 'production';

      const session = await cookieLogin();

      expect(session.rawCookie)
        .toMatch(/;\s*Secure(?:;|$)/i);
    });

    test('rejects cookie login without browser verification', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('X-Session-Mode', 'cookie')
        .send({
          email: EMAIL,
          password: PASSWORD,
        });

      expect(res.status).toBe(403);

      expect(await Session.countDocuments())
        .toBe(0);
    });

    test('rejects cookie login from an untrusted origin', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'https://untrusted.example')
        .set('X-Session-Mode', 'cookie')
        .set('X-Incidexa-Request', '1')
        .send({
          email: EMAIL,
          password: PASSWORD,
        });

      expect(res.status).toBe(403);

      expect(await Session.countDocuments())
        .toBe(0);
    });
  });

  // ========================================
  // SESSION RESTORATION
  // ========================================

  describe('Session restoration', () => {
    test('restores a valid browser session', async () => {
      const session = await cookieLogin();

      const res = await restore(session);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(EMAIL);

      expect(res.body.sessionBinding)
        .toBe(session.binding);

      expect(res.body.expiresAt)
        .toBe(session.expiresAt);
    });

    test('prevents caching of restored sessions', async () => {
      const session = await cookieLogin();

      const res = await restore(session);

      expect(res.status).toBe(200);

      expect(res.headers['cache-control'])
        .toContain('no-store');
    });

    test('rejects restoration without a cookie', async () => {
      const res = await browserHeaders(
        request(app).get('/api/auth/me')
      ).set('X-Incidexa-Restore', '1');

      expect(res.status).toBe(401);
    });

    test('rejects unbound profile requests without restoration header', async () => {
      const session = await cookieLogin();

      const res = await browserHeaders(
        request(app).get('/api/auth/me')
      ).set('Cookie', session.cookie);

      expect(res.status).toBe(401);
    });

    test('rejects restoration without the required browser header', async () => {
      const session = await cookieLogin();

      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', session.cookie)
        .set('X-Session-Mode', 'cookie')
        .set('X-Incidexa-Restore', '1');

      expect(res.status).toBe(401);
    });

    test('rejects restoration when the database session is expired', async () => {
      const session = await cookieLogin();

      await Session.updateOne(
        {
          tokenHash: hashToken(session.token),
        },
        {
          $set: {
            expiresAt: new Date(
              Date.now() - 60000
            ),
          },
        }
      );

      const res = await restore(session);

      expect(res.status).toBe(401);
    });

    test('rejects restoration for a disabled user', async () => {
      const session = await cookieLogin();

      await User.updateOne(
        { _id: engineer._id },
        { $set: { isActive: false } }
      );

      const res = await restore(session);

      expect(res.status).toBe(401);
    });
  });

  // ========================================
  // SESSION BINDING AND TAB ISOLATION
  // ========================================

  describe('Session binding', () => {
    test('accepts a correctly bound protected request', async () => {
      const session = await cookieLogin();

      const res = await getMe(session);

      expect(res.status).toBe(200);

      expect(res.body.sessionBinding)
        .toBe(session.binding);
    });

    test('rejects an incorrect session binding', async () => {
      const session = await cookieLogin();

      const res = await getMe({
        ...session,
        binding: crypto.randomUUID(),
      });

      expect(res.status).toBe(401);

      expect(res.headers['set-cookie'])
        .toBeUndefined();
    });

    test('rejects stale tab requests after another account logs in', async () => {
      const first = await cookieLogin(EMAIL);

      const second = await cookieLogin(
        ADMIN_EMAIL
      );

      const res = await getMe({
        ...second,
        binding: first.binding,
      });

      expect(res.status).toBe(401);

      const valid = await getMe(second);

      expect(valid.status).toBe(200);

      expect(valid.body.data.role)
        .toBe('Admin');
    });

    test('rejects stale bindings even for the same account', async () => {
      const first = await cookieLogin();

      const second = await cookieLogin();

      expect(first.binding)
        .not.toBe(second.binding);

      const res = await getMe({
        ...second,
        binding: first.binding,
      });

      expect(res.status).toBe(401);
    });

    test('rejects restoration with an incorrect supplied binding', async () => {
      const session = await cookieLogin();

      const res = await restore(session)
        .set(
          'X-Incidexa-Session',
          crypto.randomUUID()
        );

      expect(res.status).toBe(401);
    });

    test('does not allow restoration headers to bypass protected routes', async () => {
      const session = await cookieLogin();

      const res = await browserHeaders(
        request(app).get('/api/incidents')
      )
        .set('Cookie', session.cookie)
        .set('X-Incidexa-Restore', '1');

      expect(res.status).toBe(401);
    });

    test('uses the current database role', async () => {
      const session = await cookieLogin();

      await User.updateOne(
        { _id: engineer._id },
        { $set: { role: 'Viewer' } }
      );

      const res = await getMe(session);

      expect(res.status).toBe(200);

      expect(res.body.data.role)
        .toBe('Viewer');
    });

    test('rejects duplicate authentication cookies', async () => {
      const session = await cookieLogin();

      const res = await getMe({
        ...session,
        cookie:
          `${session.cookie}; ${session.cookie}`,
      });

      expect(res.status).toBe(401);
    });
  });

  // ========================================
  // COOKIE LOGOUT SECURITY
  // ========================================

  describe('Cookie logout', () => {
    test('revokes the authenticated session', async () => {
      const session = await cookieLogin();

      const res = await logout(session);

      expect(res.status).toBe(200);

      const stored = await Session.findOne({
        tokenHash: hashToken(session.token),
      });

      expect(stored.revokedAt)
        .toBeInstanceOf(Date);

      expect(res.headers['cache-control'])
        .toContain('no-store');
    });

    test('clears the browser session cookie', async () => {
      const session = await cookieLogin();

      const res = await logout(session);

      expect(res.status).toBe(200);

      const cookies =
        res.headers['set-cookie'] || [];

      expect(
        cookies.some(
          (cookie) =>
            cookie.startsWith(
              'incidexa_session=;'
            )
        )
      ).toBe(true);
    });

    test('rejects restoration after logout', async () => {
      const session = await cookieLogin();

      const signedOut = await logout(session);

      expect(signedOut.status).toBe(200);

      const res = await restore(session);

      expect(res.status).toBe(401);
    });

    test('rejects logout without CSRF verification', async () => {
      const session = await cookieLogin();

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', session.cookie)
        .set(
          'X-Incidexa-Session',
          session.binding
        );

      expect(res.status).toBe(403);

      const valid = await getMe(session);

      expect(valid.status).toBe(200);
    });

    test('rejects logout from an untrusted origin', async () => {
      const session = await cookieLogin();

      const res = await logout(session)
        .set(
          'Origin',
          'https://untrusted.example'
        );

      expect(res.status).toBe(403);

      const valid = await getMe(session);

      expect(valid.status).toBe(200);
    });

    test('rejects logout from a cross-site browser request', async () => {
      const session = await cookieLogin();

      const res = await logout(session)
        .set('Sec-Fetch-Site', 'cross-site');

      expect(res.status).toBe(403);

      const valid = await getMe(session);

      expect(valid.status).toBe(200);
    });

    test('prevents stale tabs from revoking another account session', async () => {
      const first = await cookieLogin(EMAIL);

      const second = await cookieLogin(
        ADMIN_EMAIL
      );

      const res = await logout({
        ...second,
        binding: first.binding,
      });

      expect(res.status).toBe(401);

      expect(res.headers['set-cookie'])
        .toBeUndefined();

      const stored = await Session.findOne({
        tokenHash: hashToken(second.token),
      });

      expect(stored.revokedAt).toBeNull();

      const valid = await getMe(second);

      expect(valid.status).toBe(200);
      expect(valid.body.data.role).toBe('Admin');
    });

    test('does not revoke another active session', async () => {
      const first = await cookieLogin();

      const second = await cookieLogin();

      const res = await logout(first);

      expect(res.status).toBe(200);

      const firstProfile = await getMe(first);
      const secondProfile = await getMe(second);

      expect(firstProfile.status).toBe(401);
      expect(secondProfile.status).toBe(200);
    });
  });

  // ========================================
  // BEARER API COMPATIBILITY
  // ========================================

  describe('Bearer compatibility', () => {
    test('preserves existing Bearer login behavior', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: EMAIL,
          password: PASSWORD,
        });

      expect(res.status).toBe(200);

      expect(res.body.data.accessToken)
        .toEqual(expect.any(String));

      expect(res.body.data.tokenType)
        .toBe('Bearer');

      expect(res.body.data.sessionBinding)
        .toBeUndefined();

      expect(res.headers['set-cookie'])
        .toBeUndefined();
    });

    test('Bearer logout does not clear an unrelated browser cookie', async () => {
      const browser = await cookieLogin(
        ADMIN_EMAIL
      );

      const signedIn = await request(app)
        .post('/api/auth/login')
        .send({
          email: EMAIL,
          password: PASSWORD,
        });

      expect(signedIn.status).toBe(200);

      const res = await request(app)
        .post('/api/auth/logout')
        .set(
          'Authorization',
          `Bearer ${signedIn.body.data.accessToken}`
        )
        .set('Cookie', browser.cookie);

      expect(res.status).toBe(200);

      expect(res.headers['set-cookie'])
        .toBeUndefined();

      const valid = await getMe(browser);

      expect(valid.status).toBe(200);

      expect(valid.body.data.role)
        .toBe('Admin');
    });
  });
});
