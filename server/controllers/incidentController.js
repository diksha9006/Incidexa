const Incident = require('../models/Incident');
const Service = require('../models/Service');
const Postmortem = require('../models/Postmortem');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { OBJECT_ID } = require('../middleware/validateObjectId');
const { SEVERITIES, STATUSES } = require('../config/constants');

// Allowed values for ?sort=
const SORTS = {
  newest: { createdAt: -1, _id: -1 }, // _id breaks ties so the order is always stable
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickFields = (body) => {
  const fields = {};
  ['title', 'description', 'severity', 'status', 'services', 'assignee', 'rootCause'].forEach((key) => {
    if (body[key] !== undefined) fields[key] = body[key];
  });
  return fields;
};

// Checks that "services" is an array of ids that really exist.
const checkServices = async (services) => {
  if (!Array.isArray(services)) {
    throw new AppError('Services must be an array of service ids', 400);
  }
  if (services.some((id) => !OBJECT_ID.test(String(id)))) {
    throw new AppError('Services contains an invalid id', 400);
  }
  const unique = [...new Set(services.map(String))];
  const found = await Service.countDocuments({ _id: { $in: unique } });
  if (found !== unique.length) {
    throw new AppError('One or more selected services do not exist', 400);
  }
  return unique;
};

// Keeps resolvedAt in sync with the status.
// Resolved  -> remember when. Anything else -> clear it (incident re-opened).
const applyStatus = (incident, newStatus) => {
  incident.status = newStatus;
  if (newStatus === 'Resolved') {
    if (!incident.resolvedAt) incident.resolvedAt = new Date();
  } else {
    incident.resolvedAt = null;
  }
};

// GET /api/incidents?search=&severity=&status=&service=
const getIncidents = asyncHandler(async (req, res) => {
  const { search, severity, status, service, sort } = req.query;
  const filter = {};

  // Query values must be plain strings. "?search=a&search=b" would arrive as an array.
  if ([search, severity, status, service, sort].some((v) => v !== undefined && typeof v !== 'string')) {
    throw new AppError('Query parameters must be single text values', 400);
  }

  if (severity) {
    if (!SEVERITIES.includes(severity)) {
      throw new AppError(`Invalid severity filter. Use one of: ${SEVERITIES.join(', ')}`, 400);
    }
    filter.severity = severity;
  }
  if (status) {
    if (!STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter. Use one of: ${STATUSES.join(', ')}`, 400);
    }
    filter.status = status;
  }
  if (service) {
    if (!OBJECT_ID.test(service)) throw new AppError('Invalid service filter', 400);
    filter.services = service;
  }
  if (sort && !Object.hasOwn(SORTS, sort)) {
    throw new AppError(`Invalid sort. Use one of: ${Object.keys(SORTS).join(', ')}`, 400);
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { assignee: regex }];
  }

  const incidents = await Incident.find(filter)
    .select('-timeline') // the list does not need the timeline
    .populate('services', 'name healthStatus')
    .sort(SORTS[sort] || SORTS.newest)
    .lean();

  res.json({ success: true, count: incidents.length, data: incidents });
});

// GET /api/incidents/:id
const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate('services', 'name healthStatus');
  if (!incident) throw new AppError('Incident not found', 404);
  const postmortem = await Postmortem.findOne({ incident: incident._id }).select('status');
  res.json({
    success: true,
    data: {
      ...incident.toObject(),
      hasPostmortem: Boolean(postmortem),
      postmortemStatus: postmortem ? postmortem.status : null,
    },
  });
});

// POST /api/incidents
const createIncident = asyncHandler(async (req, res) => {
  const fields = pickFields(req.body);
  if (fields.services !== undefined) fields.services = await checkServices(fields.services);

  const incident = new Incident(fields);
  // A new incident can start as Open or Investigating (or even Resolved).
  applyStatus(incident, fields.status || 'Open');
  incident.timeline.push({ message: 'Incident reported', status: incident.status });
  await incident.save();

  await incident.populate('services', 'name healthStatus');
  res.status(201).json({ success: true, data: incident });
});

// PUT /api/incidents/:id
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);

  const fields = pickFields(req.body);
  if (fields.services !== undefined) fields.services = await checkServices(fields.services);

  const { status: newStatus, ...rest } = fields;
  incident.set(rest);

  if (newStatus !== undefined && newStatus !== incident.status) {
    if (!STATUSES.includes(newStatus)) {
      throw new AppError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
    }
    const oldStatus = incident.status;
    applyStatus(incident, newStatus);
    incident.timeline.push({
      message: `Status changed from ${oldStatus} to ${newStatus}`,
      status: newStatus,
    });
  }

  await incident.save();
  await incident.populate('services', 'name healthStatus');
  res.json({ success: true, data: incident });
});

// DELETE /api/incidents/:id
const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);
  await Postmortem.deleteOne({ incident: incident._id }); // remove its postmortem too
  await incident.deleteOne();
  res.json({ success: true, message: 'Incident deleted' });
});

// POST /api/incidents/:id/timeline   body: { message, status? }
const addTimelineEntry = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);

  const { message, status } = req.body;
  if (typeof message !== 'string' || !message.trim()) {
    throw new AppError('Timeline message is required', 400);
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    throw new AppError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
  }

  if (status && status !== incident.status) applyStatus(incident, status);
  incident.timeline.push({ message, status: incident.status });

  await incident.save();
  await incident.populate('services', 'name healthStatus');
  res.status(201).json({ success: true, data: incident });
});

module.exports = {
  getIncidents,
  getIncident,
  createIncident,
  updateIncident,
  deleteIncident,
  addTimelineEntry,
};
