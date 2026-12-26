const mongoose = require('mongoose');

const loginAttemptSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      maxlength: 80,
    },

    scope: {
      type: String,
      enum: ['email', 'ip'],
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },

    windowStartedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically remove expired login-attempt records.
loginAttemptSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
  'LoginAttempt',
  loginAttemptSchema
);
