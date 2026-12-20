const mongoose = require('mongoose');
const { HEALTH_STATUSES } = require('../config/constants');

// A service is something that can break, for example "Payments API".
// Its health status is maintained manually by the team.
const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [60, 'Service name must be at most 60 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description must be at most 300 characters'],
      default: '',
    },
    owner: {
      type: String,
      trim: true,
      maxlength: [60, 'Owner must be at most 60 characters'],
      default: '',
    },
    healthStatus: {
      type: String,
      enum: { values: HEALTH_STATUSES, message: 'Health status must be one of: ' + HEALTH_STATUSES.join(', ') },
      default: 'Operational',
    },
    // true only for records created by "npm run seed". Real records are never demo.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);
