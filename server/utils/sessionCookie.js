const {
  AUTH_CONFIG,
} = require('../config/auth');

const COOKIE_NAME = 'incidexa_session';

// Use HTTPS-only cookies in production.
// Local HTTP development remains supported.
const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
});

// Set the authentication session cookie.
const setSessionCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    ...getCookieOptions(),

    maxAge:
      AUTH_CONFIG.TOKEN_TTL_SECONDS * 1000,
  });
};

// Clear the authentication session cookie.
const clearSessionCookie = (res) => {
  res.clearCookie(
    COOKIE_NAME,
    getCookieOptions()
  );
};

// Read the session cookie safely.
const readSessionCookie = (req) => {
  const header = req.headers.cookie;

  if (typeof header !== 'string') {
    return null;
  }

  const matches = header
    .split(';')
    .map((part) => part.trim())
    .filter((part) =>
      part.startsWith(`${COOKIE_NAME}=`)
    );

  // Reject missing or ambiguous session cookies.
  if (matches.length !== 1) {
    return null;
  }

  const token = matches[0].slice(
    COOKIE_NAME.length + 1
  );

  if (
    token.length > 4096 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)
  ) {
    return null;
  }

  return token;
};

module.exports = {
  COOKIE_NAME,
  setSessionCookie,
  clearSessionCookie,
  readSessionCookie,
};
