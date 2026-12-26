const crypto = require('crypto');
const mongoose = require('mongoose');
const request = require('supertest');

const User = require('../../models/User');
const Session = require('../../models/Session');

const { AUTH_CONFIG } = require('../../config/auth');

const {
  generateAccessToken,
  verifyAccessToken,
  hashToken,
} = require('../../utils/tokens');

const SAFE_TEST_URI =
  /^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\/incidexa_test(?:\?.*)?$/;

const TEST_PASSWORD = 'Incidexa-Test-Password-2026!';

let passwordHashPromise;

// Ensure authentication fixtures are created only
// inside the isolated local test database.
const assertSafeTestDatabase = () => {
  if (
    !SAFE_TEST_URI.test(process.env.TEST_MONGO_URI || '') ||
    mongoose.connection.readyState !== 1 ||
    mongoose.connection.name !== 'incidexa_test' ||
    !['127.0.0.1', 'localhost'].includes(
      mongoose.connection.host
    )
  ) {
    throw new Error(
      'Authentication fixtures require an isolated local test database.'
    );
  }
};

// Generate a temporary JWT secret for the test suite.
const setupTestAuth = () => {
  const previousSecret = process.env.JWT_SECRET;

  process.env.JWT_SECRET = crypto
    .randomBytes(32)
    .toString('hex');

  // Return a cleanup function to restore the environment.
  return () => {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  };
};

// Create a test user and a valid authentication session.
const createAuthenticatedUser = async (
  role = AUTH_CONFIG.ROLES.ADMIN
) => {
  assertSafeTestDatabase();

  if (!Object.values(AUTH_CONFIG.ROLES).includes(role)) {
    throw new Error('Invalid test user role');
  }

  // Reuse the test password hash to reduce execution time.
  if (!passwordHashPromise) {
    passwordHashPromise = User.hashPassword(
      TEST_PASSWORD
    );
  }

  const passwordHash = await passwordHashPromise;

  const user = await User.create({
    name: `Test ${role}`,
    email: `${role.toLowerCase()}-${crypto.randomUUID()}@example.com`,
    passwordHash,
    role,
    isActive: true,
  });

  const token = generateAccessToken(user._id);
  const payload = verifyAccessToken(token);

  const session = await Session.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(payload.exp * 1000),
    revokedAt: null,
  });

  return {
    user,
    token,
    session,
  };
};

// Attach the Bearer token to authenticated API requests.
const authenticatedRequest = (app, token) => {
  if (typeof token !== 'string' || !token) {
    throw new Error('A test access token is required');
  }

  const client = request(app);

  const withAuth = (method, path) =>
    client[method](path).set(
      'Authorization',
      `Bearer ${token}`
    );

  return {
    get: (path) => withAuth('get', path),
    post: (path) => withAuth('post', path),
    put: (path) => withAuth('put', path),
    patch: (path) => withAuth('patch', path),
    delete: (path) => withAuth('delete', path),
  };
};

module.exports = {
  assertSafeTestDatabase,
  setupTestAuth,
  createAuthenticatedUser,
  authenticatedRequest,
};
