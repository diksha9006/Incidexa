const User = require('../models/User');
const Session = require('../models/Session');

const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const {
  verifyAccessToken,
  hashToken,
} = require('../utils/tokens');

const {
  validateAuthConfig,
} = require('../config/auth');

const {
  readSessionCookie,
} = require('../utils/sessionCookie');

const SAFE_METHODS = new Set([
  'GET',
  'HEAD',
  'OPTIONS',
]);

const authenticate = asyncHandler(
  async (req, res, next) => {
    // Prevent authenticated responses from being cached.
    res.set('Cache-Control', 'no-store');

    const authorization = req.get('Authorization');

    let token;
    let authMode;

    // Explicit Bearer authentication takes precedence.
    if (authorization !== undefined) {
      if (typeof authorization !== 'string') {
        throw new AppError(
          'Invalid authorization header',
          401
        );
      }

      const match = authorization.match(
        /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i
      );

      if (!match || match[1].length > 4096) {
        throw new AppError(
          'Invalid authorization header',
          401
        );
      }

      token = match[1];
      authMode = 'bearer';

    } else {
      // Read authentication from the HttpOnly cookie.
      token = readSessionCookie(req);
      authMode = 'cookie';

      if (!token) {
        throw new AppError(
          'Authentication required',
          401
        );
      }

      // Cookie-authenticated writes must pass
      // browser request security verification.
      if (
        !SAFE_METHODS.has(req.method) &&
        req.browserRequestVerified !== true
      ) {
        throw new AppError(
          'Browser request verification failed',
          403
        );
      }
    }

    // Configuration errors must not be treated
    // as invalid user credentials.
    validateAuthConfig();

    let payload;

    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(
        'Invalid or expired access token',
        401
      );
    }

    // ========================================
    // COOKIE SESSION BINDING VERIFICATION
    // ========================================

    if (authMode === 'cookie') {
      const sessionBinding =
        req.get('X-Incidexa-Session');

      // Only the dedicated session restoration
      // request may discover the current binding.
      const isRestoreRequest =
        req.method === 'GET' &&
        req.baseUrl === '/api/auth' &&
        req.path === '/me' &&
        req.get('X-Incidexa-Restore') === '1' &&
        req.get('X-Incidexa-Request') === '1' &&
        req.get('X-Session-Mode') === 'cookie' &&
        sessionBinding === undefined;

      if (!isRestoreRequest) {
        if (
          typeof sessionBinding !== 'string' ||
          sessionBinding !== payload.jti
        ) {
          throw new AppError(
            'Your browser session has changed. Please sign in again.',
            401
          );
        }
      }
    }

    // ========================================
    // SERVER-SIDE SESSION VERIFICATION
    // ========================================

    const session = await Session.findOne({
      tokenHash: hashToken(token),
      userId: payload.sub,
      revokedAt: null,
      expiresAt: {
        $gt: new Date(),
      },
    })
      .select('_id userId expiresAt')
      .lean();

    if (!session) {
      throw new AppError(
        'Session expired or revoked. Please log in again.',
        401
      );
    }

    // Retrieve current permissions from MongoDB.
    const user = await User.findOne({
      _id: payload.sub,
      isActive: true,
    })
      .select('_id name email role isActive')
      .lean();

    if (!user) {
      throw new AppError(
        'Invalid or inactive user session',
        401
      );
    }

    // ========================================
    // ATTACH AUTHENTICATED SESSION
    // ========================================

    req.user = user;

    req.auth = {
      sessionId: session._id,
      expiresAt: session.expiresAt,
      mode: authMode,
      sessionBinding: payload.jti,
    };

    next();
  }
);

module.exports = authenticate;
