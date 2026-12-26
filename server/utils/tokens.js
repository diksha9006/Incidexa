const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
  AUTH_CONFIG,
  getJwtSecret,
} = require('../config/auth');

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

// Generate a unique access token for an authenticated user.
function generateAccessToken(userId) {
  const subject = String(userId);

  if (!OBJECT_ID_PATTERN.test(subject)) {
    throw new Error('Invalid user identifier');
  }

  return jwt.sign(
    {},
    getJwtSecret(),
    {
      algorithm: AUTH_CONFIG.JWT_ALGORITHM,
      issuer: AUTH_CONFIG.JWT_ISSUER,
      audience: AUTH_CONFIG.JWT_AUDIENCE,
      subject,
      jwtid: crypto.randomUUID(),
      expiresIn: AUTH_CONFIG.TOKEN_TTL_SECONDS,
    }
  );
}

// Verify the signature, algorithm, issuer and audience.
function verifyAccessToken(token) {
  if (
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > 4096
  ) {
    throw new Error('Invalid access token');
  }

  const payload = jwt.verify(
    token,
    getJwtSecret(),
    {
      algorithms: [AUTH_CONFIG.JWT_ALGORITHM],
      issuer: AUTH_CONFIG.JWT_ISSUER,
      audience: AUTH_CONFIG.JWT_AUDIENCE,
      maxAge: AUTH_CONFIG.TOKEN_TTL_SECONDS,
    }
  );

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !OBJECT_ID_PATTERN.test(payload.sub) ||
    typeof payload.jti !== 'string' ||
    payload.jti.length === 0 ||
    !Number.isSafeInteger(payload.iat) ||
    !Number.isSafeInteger(payload.exp) ||
    payload.exp <= payload.iat ||
    payload.exp - payload.iat >
      AUTH_CONFIG.TOKEN_TTL_SECONDS ||
    payload.iat > Math.floor(Date.now() / 1000)
  ) {
    throw new Error('Invalid access token payload');
  }

  return payload;
}

// Store a SHA-256 hash instead of the raw JWT.
function hashToken(token) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('Invalid token for hashing');
  }

  return crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex');
}

module.exports = {
  generateAccessToken,
  verifyAccessToken,
  hashToken,
};
