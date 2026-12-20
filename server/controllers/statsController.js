const Incident = require('../models/Incident');
const Service = require('../models/Service');
const Postmortem = require('../models/Postmortem');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { buildStats } = require('../utils/stats');

const ALLOWED_DAYS = [7, 14, 30];

// GET /api/stats?days=7&tzOffset=-330
// Everything the dashboard needs in one request.
//   days     length of the trend chart: 7 (default), 14 or 30
//   tzOffset the browser's time zone offset in minutes (new Date().getTimezoneOffset())
const getStats = asyncHandler(async (req, res) => {
  const { days, tzOffset } = req.query;
  if ([days, tzOffset].some((v) => v !== undefined && typeof v !== 'string')) {
    throw new AppError('Query parameters must be single text values', 400);
  }

  const daysNumber = days === undefined ? 7 : Number(days);
  if (!ALLOWED_DAYS.includes(daysNumber)) {
    throw new AppError(`Invalid days. Use one of: ${ALLOWED_DAYS.join(', ')}`, 400);
  }

  const tzOffsetMinutes = tzOffset === undefined ? 0 : Number(tzOffset);
  if (!Number.isInteger(tzOffsetMinutes) || Math.abs(tzOffsetMinutes) > 840) {
    throw new AppError('Invalid tzOffset. Use whole minutes between -840 and 840', 400);
  }

  const [incidents, services, postmortems] = await Promise.all([
    Incident.find().lean(), // the timeline is needed for the activity feed
    Service.find().lean(),
    Postmortem.find().select('incident').lean(),
  ]);

  const stats = buildStats(incidents, services, postmortems.length, new Date(), {
    days: daysNumber,
    tzOffsetMinutes,
    postmortemIncidentIds: postmortems.map((p) => p.incident),
  });
  res.json({ success: true, data: stats });
});

module.exports = { getStats };
