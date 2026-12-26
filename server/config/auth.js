const AUTH_CONFIG = Object.freeze({
  JWT_ALGORITHM: 'HS256',
  JWT_ISSUER: 'incidexa-api',
  JWT_AUDIENCE: 'incidexa-web',

  TOKEN_TTL_SECONDS: 15 * 60,

  BCRYPT_SALT_ROUNDS: 12,
  MIN_PASSWORD_LENGTH: 12,
  MAX_PASSWORD_BYTES: 72,
  MAX_EMAIL_LENGTH: 128,

  LOGIN_WINDOW_MS: 5 * 60 * 1000,
  MAX_EMAIL_ATTEMPTS: 5,
  MAX_IP_ATTEMPTS: 30,

  ROLES: Object.freeze({
    ADMIN: 'Admin',
    ENGINEER: 'Engineer',
    VIEWER: 'Viewer',
  }),
});

// Validate the private JWT secret without exposing its value.
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (
    typeof secret !== 'string' ||
    !/^[a-fA-F0-9]{64}$/.test(secret)
  ) {
    throw new Error(
      'JWT_SECRET must be a valid 64-character hexadecimal secret'
    );
  }

  return Buffer.from(secret, 'hex');
}

// Validate authentication configuration during server startup.
function validateAuthConfig() {
  getJwtSecret();
  return true;
}

module.exports = {
  AUTH_CONFIG,
  getJwtSecret,
  validateAuthConfig,
};
