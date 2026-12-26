const AppError = require('../utils/AppError');

const SAFE_METHODS = new Set([
  'GET',
  'HEAD',
  'OPTIONS',
]);

const getAllowedOrigins = () => {
  return new Set(
    (
      process.env.CLIENT_URL ||
      'http://localhost:5173,http://127.0.0.1:5173'
    )
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );
};

const verifyBrowserRequest = (req, res, next) => {
  // Default to unverified.
  req.browserRequestVerified = false;

  // Read-only requests do not require CSRF verification.
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get('Origin');

  const sessionMode =
    req.get('X-Session-Mode');

  const browserHeader =
    req.get('X-Incidexa-Request');

  const fetchSite =
    req.get('Sec-Fetch-Site');

  const allowedOrigins = getAllowedOrigins();

  const validOrigin =
    typeof origin === 'string' &&
    allowedOrigins.has(origin);

  const validBrowserHeader =
    browserHeader === '1';

  const validFetchSite =
    fetchSite === undefined ||
    fetchSite === 'same-origin' ||
    fetchSite === 'same-site';

  req.browserRequestVerified =
    validOrigin &&
    validBrowserHeader &&
    validFetchSite;

  // Reject unverified browser session requests,
  // including cookie-based login.
  if (
    sessionMode === 'cookie' &&
    !req.browserRequestVerified
  ) {
    return next(
      new AppError(
        'Browser request verification failed',
        403
      )
    );
  }

  // Cookie-authenticated protected writes are
  // checked again by authenticate.js.
  //
  // Existing Bearer API clients remain supported.

  next();
};

module.exports = verifyBrowserRequest;
