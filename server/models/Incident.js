const mongoose = require('mongoose');
const { SEVERITIES, STATUSES } = require('../config/constants');

// One entry in the incident timeline ("Investigating database", "Fix deployed"...)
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
    enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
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
      enum: { values: SEVERITIES, message: 'Severity must be one of: ' + SEVERITIES.join(', ') },
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'Open',
    },
    // Affected services (links to the Service collection)
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee must be at most 60 characters'],
      default: '',
    },
    // Short root-cause analysis. The long version lives in the Postmortem.
    rootCause: {
      type: String,
      trim: true,
      maxlength: [2000, 'Root cause must be at most 2000 characters'],
      default: '',
    },
    timeline: [timelineSchema],
    // Set automatically when status becomes "Resolved"; used for MTTR.
    resolvedAt: { type: Date, default: null },
    // true only for records created by "npm run seed". Real records are never demo.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Speeds up the filters and sorting used by the incident list.
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
