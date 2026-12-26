
const mongoose = require('mongoose');
const { SEVERITIES, STATUSES } = require('../config/constants');

// One entry in the incident timeline.
const timelineSchema = new mongoose.Schema({
  message: {
    type: String,
    required: [true, 'Timeline message is required'],
    trim: true,
    minlength: [1, 'Timeline message cannot be empty'],
    maxlength: [500, 'Timeline message must be at most 500 characters'],
  },
  status: {
    type: String,
    enum: {
      values: STATUSES,
      message: 'Status must be one of: ' + STATUSES.join(', '),
    },
    required: true,
  },

  // Original creation timestamp.
  createdAt: {
    type: Date,
    default: Date.now,
  },

  // Protect system-generated and unclassified historical entries.
  isSystem: {
    type: Boolean,
    default: true,
  },

  // Records when an editable timeline message was last modified.
  editedAt: {
    type: Date,
    default: null,
  },
});

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description must be at most 2000 characters'],
      default: '',
    },
    severity: {
      type: String,
      enum: {
        values: SEVERITIES,
        message: 'Severity must be one of: ' + SEVERITIES.join(', '),
      },
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be one of: ' + STATUSES.join(', '),
      },
      default: 'Open',
    },

    // Affected services.
    services: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
      },
    ],

    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee must be at most 60 characters'],
      default: '',
    },

    // Short root-cause analysis.
    rootCause: {
      type: String,
      trim: true,
      maxlength: [2000, 'Root cause must be at most 2000 characters'],
      default: '',
    },

    timeline: [timelineSchema],

    // Used for MTTR calculation.
    resolvedAt: {
      type: Date,
      default: null,
    },

    // Identifies demo records.
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Speeds up incident filtering and sorting.
incidentSchema.index({
  status: 1,
  severity: 1,
  createdAt: -1,
});

module.exports = mongoose.model('Incident', incidentSchema);
