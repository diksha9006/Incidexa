const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const User = require('../models/User');
const Session = require('../models/Session');

const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const {
  AUTH_CONFIG,
} = require('../config/auth');

const {
  generateAccessToken,
  verifyAccessToken,
  hashToken,
} = require('../utils/tokens');

const {
  setSessionCookie,
  clearSessionCookie,
} = require('../utils/sessionCookie');

// Dummy hash reduces timing differences for unknown accounts.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString('hex'),
  AUTH_CONFIG.BCRYPT_SALT_ROUNDS
);

// Return only safe user information.
function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

// ========================================
// POST /api/auth/login
// ========================================

const login = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const body = req.body;

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    throw new AppError(
      'Invalid login request',
      400
    );
  }

  const { email, password } = body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    throw new AppError(
      'Email and password are required',
      400
    );
  }

  const normalizedEmail = email
    .trim()
    .toLowerCase();

  if (
    !normalizedEmail ||
    normalizedEmail.length >
      AUTH_CONFIG.MAX_EMAIL_LENGTH ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      normalizedEmail
    )
  ) {
    throw new AppError(
      'Enter a valid email address',
      400
    );
  }

  if (
    !password.trim() ||
    Buffer.byteLength(password, 'utf8') >
      AUTH_CONFIG.MAX_PASSWORD_BYTES
  ) {
    throw new AppError(
      'Invalid password format',
      400
    );
  }

  const user = await User.findOne({
    email: normalizedEmail,
  }).select('+passwordHash');

  const passwordHash =
    user?.passwordHash || DUMMY_PASSWORD_HASH;

  const passwordMatches = await bcrypt.compare(
    password,
    passwordHash
  );

  // Generic error prevents account enumeration.
  if (
    !user ||
    !user.isActive ||
    !passwordMatches
  ) {
    throw new AppError(
      'Invalid email or password',
      401
    );
  }

  // Create a unique signed access token.
  const accessToken = generateAccessToken(
    user._id
  );

  const payload = verifyAccessToken(
    accessToken
  );

  const expiresAt = new Date(
    payload.exp * 1000
  );

  // Store only the token hash in MongoDB.
  await Session.create({
    userId: user._id,
    tokenHash: hashToken(accessToken),
    expiresAt,
    revokedAt: null,
  });

  // Browser clients explicitly request
  // cookie authentication.
  const useCookie =
    req.get('X-Session-Mode') === 'cookie';

  const data = {
    user: publicUser(user),
    expiresIn: AUTH_CONFIG.TOKEN_TTL_SECONDS,
    expiresAt,
  };

  if (useCookie) {
    // Return a non-secret session identifier
    // for browser tab isolation.
    //
    // The identifier alone cannot authenticate
    // a request without the valid session cookie.
    data.sessionBinding = payload.jti;

    // Never expose the browser session JWT in JSON.
    setSessionCookie(res, accessToken);

  } else {
    // Preserve Bearer authentication for API clients.
    data.accessToken = accessToken;
    data.tokenType = 'Bearer';
  }

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data,
  });
});

// ========================================
// GET /api/auth/me
// ========================================

const getMe = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const response = {
    success: true,

    // Preserve the existing user response format.
    data: publicUser(req.user),

    // Allow the browser to restore session expiration.
    expiresAt: req.auth.expiresAt,
  };

  // Return the session binding only for
  // cookie-authenticated browser sessions.
  if (req.auth.mode === 'cookie') {
    response.sessionBinding =
      req.auth.sessionBinding;
  }

  res.status(200).json(response);
});

// ========================================
// POST /api/auth/logout
// ========================================

const logout = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');

  // Revoke only the currently authenticated session.
  await Session.updateOne(
    {
      _id: req.auth.sessionId,
      userId: req.user._id,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );

  // Clear the browser cookie only when logout
  // was performed using cookie authentication.
  //
  // Bearer API logout must not clear an
  // unrelated browser authentication cookie.
  if (req.auth.mode === 'cookie') {
    clearSessionCookie(res);
  }

  res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
});

// ========================================
// EXPORT CONTROLLER FUNCTIONS
// ========================================

module.exports = {
  login,
  getMe,
  logout,
};
