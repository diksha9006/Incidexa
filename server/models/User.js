const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['Admin', 'Engineer', 'Viewer'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [128, 'Email cannot exceed 128 characters'],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please enter a valid email address',
      ],
    },

    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
      validate: {
        validator: function (value) {
          return /^\$2[aby]\$12\$[./A-Za-z0-9]{53}$/.test(value);
        },
        message: 'Invalid password hash',
      },
    },

    role: {
      type: String,
      enum: ROLES,
      default: 'Viewer',
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,

    toJSON: {
      transform: function (doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },

    toObject: {
      transform: function (doc, ret) {
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

// Hash a validated password before creating a user.
userSchema.statics.hashPassword = async function (password) {
  if (typeof password !== 'string') {
    throw new Error('Password must be a string');
  }

  if (password.trim().length === 0) {
    throw new Error('Password cannot be empty');
  }

  if (password.length < 12) {
    throw new Error('Password must be at least 12 characters');
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password cannot exceed 72 bytes');
  }

  return bcrypt.hash(password, 12);
};

// Verify a password against the stored bcrypt hash.
userSchema.methods.comparePassword = async function (password) {
  if (
    typeof password !== 'string' ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    !this.passwordHash
  ) {
    return false;
  }

  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
