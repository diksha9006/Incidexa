const crypto = require('crypto');

const LoginAttempt = require('../models/LoginAttempt');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const {
  AUTH_CONFIG,
  getJwtSecret,
} = require('../config/auth');

// Protect email addresses and IP addresses in the database.
function createAttemptKey(scope, identifier) {
  return `${scope}:${crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${scope}:${identifier}`, 'utf8')
    .digest('hex')}`;
}

// Atomically consume one attempt in a fixed time window.
async function consumeAttempt(scope, identifier, limit) {
  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + AUTH_CONFIG.LOGIN_WINDOW_MS
  );

  const key = createAttemptKey(scope, identifier);

  const update = [
    {
      $set: {
        key,
        scope,

        attempts: {
          $cond: [
            {
              $lte: [
                { $ifNull: ['$expiresAt', now] },
                now,
              ],
            },
            1,
            {
              $min: [
                {
                  $add: [
                    { $ifNull: ['$attempts', 0] },
                    1,
                  ],
                },
                limit + 1,
              ],
            },
          ],
        },

        windowStartedAt: {
          $cond: [
            {
              $lte: [
                { $ifNull: ['$expiresAt', now] },
                now,
              ],
            },
            now,
            '$windowStartedAt',
          ],
        },

        expiresAt: {
          $cond: [
            {
              $lte: [
                { $ifNull: ['$expiresAt', now] },
                now,
              ],
            },
            expiresAt,
            '$expiresAt',
          ],
        },

        createdAt: {
          $ifNull: ['$createdAt', now],
        },

        updatedAt: now,
      },
    },
  ];

  let record;

  try {
    record = await LoginAttempt.findOneAndUpdate(
      { key },
      update,
      {
        upsert: true,
        returnDocument: 'after',
        updatePipeline: true,
        timestamps: false,
      }
    );
  } catch (error) {
    // Handle simultaneous requests creating the same key.
    if (error.code !== 11000) {
      throw error;
    }

    record = await LoginAttempt.findOneAndUpdate(
      { key },
      update,
      {
        upsert: true,
        returnDocument: 'after',
        updatePipeline: true,
        timestamps: false,
      }
    );
  }

  if (!record) {
    throw new AppError(
      'Unable to process login request',
      503
    );
  }

  return {
    allowed: record.attempts <= limit,

    retryAfter: Math.max(
      1,
      Math.ceil(
        (record.expiresAt.getTime() - Date.now()) / 1000
      )
    ),
  };
}

// Apply login-specific IP and email rate limits.
const loginRateLimiter = asyncHandler(
  async (req, res, next) => {
    const ip =
      req.ip ||
      req.socket.remoteAddress ||
      'unknown';

    // Check IP first, including malformed login requests.
    const ipResult = await consumeAttempt(
      'ip',
      ip,
      AUTH_CONFIG.MAX_IP_ATTEMPTS
    );

    if (!ipResult.allowed) {
      res.set(
        'Retry-After',
        String(ipResult.retryAfter)
      );

      throw new AppError(
        'Too many login attempts. Please try again later.',
        429
      );
    }

    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';

    // Invalid email input will be rejected by the controller.
    if (
      !email ||
      email.length > AUTH_CONFIG.MAX_EMAIL_LENGTH ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return next();
    }

    const emailResult = await consumeAttempt(
      'email',
      email,
      AUTH_CONFIG.MAX_EMAIL_ATTEMPTS
    );

    if (!emailResult.allowed) {
      res.set(
        'Retry-After',
        String(emailResult.retryAfter)
      );

      throw new AppError(
        'Too many login attempts. Please try again later.',
        429
      );
    }

    next();
  }
);

module.exports = loginRateLimiter;
