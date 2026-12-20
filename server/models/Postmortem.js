const mongoose = require('mongoose');
const { ACTION_TYPES, POSTMORTEM_STATUSES } = require('../config/constants');

// Corrective action = fixes the problem that happened.
// Preventive action = stops it from happening again.
const actionItemSchema = new mongoose.Schema({
  description: {
    type: String,
    required: [true, 'Action description is required'],
    trim: true,
    minlength: [3, 'Action description must be at least 3 characters'],
    maxlength: [300, 'Action description must be at most 300 characters'],
  },
  type: {
    type: String,
    enum: { values: ACTION_TYPES, message: 'Action type must be one of: ' + ACTION_TYPES.join(', ') },
    required: [true, 'Action type is required'],
  },
  owner: { type: String, trim: true, maxlength: 60, default: '' },
  dueDate: { type: Date, default: null },
  done: { type: Boolean, default: false },
});

const longText = (label, required = false) => ({
  type: String,
  trim: true,
  maxlength: [3000, `${label} must be at most 3000 characters`],
  required: required ? [true, `${label} is required`] : false,
  default: '',
});

const postmortemSchema = new mongoose.Schema(
  {
    // One postmortem per incident (unique)
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: [true, 'Incident is required'],
      unique: true,
    },
    // Draft -> In Review -> Published
    status: {
      type: String,
      enum: { values: POSTMORTEM_STATUSES, message: 'Status must be one of: ' + POSTMORTEM_STATUSES.join(', ') },
      default: 'Draft',
    },
    summary: longText('Summary', true),
    impact: longText('Impact'),
    rootCause: longText('Root cause', true),
    contributingFactors: longText('Contributing factors'),
    whatWentWell: longText('What went well'),
    whatWentWrong: longText('What went wrong'),
    lessonsLearned: longText('Lessons learned'),
    actionItems: [actionItemSchema],
    // true only for records created by "npm run seed". Real records are never demo.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Postmortem', postmortemSchema);
