
const Incident = require('../models/Incident');
const Service = require('../models/Service');
const Postmortem = require('../models/Postmortem');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { OBJECT_ID } = require('../middleware/validateObjectId');
const { SEVERITIES, STATUSES } = require('../config/constants');

// Allowed values for ?sort=
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

// Pagination configuration
const ALLOWED_PAGE_SIZES = ['10', '20', '50'];
const MAX_PAGINATION_OFFSET = 10000;

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickFields = (body) => {
  const fields = {};

  [
    'title',
    'description',
    'severity',
    'status',
    'services',
    'assignee',
    'rootCause',
  ].forEach((key) => {
    if (body[key] !== undefined) {
      fields[key] = body[key];
    }
  });

  return fields;
};

// Checks that "services" is an array of ids that really exist.
const checkServices = async (services) => {
  if (!Array.isArray(services)) {
    throw new AppError(
      'Services must be an array of service ids',
      400
    );
  }

  if (services.some((id) => !OBJECT_ID.test(String(id)))) {
    throw new AppError(
      'Services contains an invalid id',
      400
    );
  }

  const unique = [...new Set(services.map(String))];

  const found = await Service.countDocuments({
    _id: { $in: unique },
  });

  if (found !== unique.length) {
    throw new AppError(
      'One or more selected services do not exist',
      400
    );
  }

  return unique;
};

// Keeps resolvedAt in sync with the status.
const applyStatus = (incident, newStatus) => {
  incident.status = newStatus;

  if (newStatus === 'Resolved') {
    if (!incident.resolvedAt) {
      incident.resolvedAt = new Date();
    }
  } else {
    incident.resolvedAt = null;
  }
};

// Validate and normalize timeline messages.
const validateTimelineMessage = (message) => {
  if (typeof message !== 'string' || !message.trim()) {
    throw new AppError(
      'Timeline message is required',
      400
    );
  }

  const trimmedMessage = message.trim();

  if (trimmedMessage.length > 500) {
    throw new AppError(
      'Timeline message must be at most 500 characters',
      400
    );
  }

  return trimmedMessage;
};

// GET /api/incidents?search=&severity=&status=&service=&sort=&page=1&limit=10
const getIncidents = asyncHandler(async (req, res) => {
  const {
    search,
    severity,
    status,
    service,
    sort,
    page = '1',
    limit = '10',
  } = req.query;

  const filter = {};

  // Reject repeated or non-string query parameters.
  if (
    [search, severity, status, service, sort, page, limit].some(
      (v) => v !== undefined && typeof v !== 'string'
    )
  ) {
    throw new AppError(
      'Query parameters must be single text values',
      400
    );
  }

  // Validate page number.
  const pageNum = Number(page);

  if (
    !/^[1-9]\d*$/.test(page) ||
    !Number.isSafeInteger(pageNum)
  ) {
    throw new AppError(
      'Page must be a positive integer',
      400
    );
  }

  // Validate page size.
  if (!ALLOWED_PAGE_SIZES.includes(limit)) {
    throw new AppError(
      'Limit must be one of 10, 20 or 50',
      400
    );
  }

  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  // Reject excessive offsets before querying MongoDB.
  if (
    !Number.isSafeInteger(skip) ||
    skip > MAX_PAGINATION_OFFSET
  ) {
    throw new AppError(
      `Pagination offset must not exceed ${MAX_PAGINATION_OFFSET}`,
      400
    );
  }

  // Severity filtering.
  if (severity) {
    if (!SEVERITIES.includes(severity)) {
      throw new AppError(
        `Invalid severity filter. Use one of: ${SEVERITIES.join(', ')}`,
        400
      );
    }

    filter.severity = severity;
  }

  // Status filtering.
  if (status) {
    if (!STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Use one of: ${STATUSES.join(', ')}`,
        400
      );
    }

    filter.status = status;
  }

  // Service filtering.
  if (service) {
    if (!OBJECT_ID.test(service)) {
      throw new AppError(
        'Invalid service filter',
        400
      );
    }

    filter.services = service;
  }

  // Sorting validation.
  if (sort && !Object.hasOwn(SORTS, sort)) {
    throw new AppError(
      `Invalid sort. Use one of: ${Object.keys(SORTS).join(', ')}`,
      400
    );
  }

  // Search across title, description and assignee.
  if (search && search.trim()) {
    const regex = new RegExp(
      escapeRegex(search.trim()),
      'i'
    );

    filter.$or = [
      { title: regex },
      { description: regex },
      { assignee: regex },
    ];
  }

  // Count all matching records before pagination.
  const total = await Incident.countDocuments(filter);
  const totalPages = Math.ceil(total / limitNum);

  // Retrieve only the requested page.
  const incidents = await Incident.find(filter)
    .select('-timeline')
    .populate('services', 'name healthStatus')
    .sort(SORTS[sort] || SORTS.newest)
    .skip(skip)
    .limit(limitNum)
    .lean();

  // Return incidents and pagination metadata.
  // The legacy count field remains the total matching records.
  res.json({
    success: true,
    count: total,
    total,
    page: pageNum,
    limit: limitNum,
    totalPages,
    data: incidents,
  });
});

// GET /api/incidents/:id
const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('services', 'name healthStatus');

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  const postmortem = await Postmortem.findOne({
    incident: incident._id,
  }).select('status');

  res.json({
    success: true,
    data: {
      ...incident.toObject(),
      hasPostmortem: Boolean(postmortem),
      postmortemStatus: postmortem
        ? postmortem.status
        : null,
    },
  });
});

// POST /api/incidents
const createIncident = asyncHandler(async (req, res) => {
  const fields = pickFields(req.body);

  if (fields.services !== undefined) {
    fields.services = await checkServices(fields.services);
  }

  const incident = new Incident(fields);

  // A new incident can start as Open, Investigating or Resolved.
  applyStatus(incident, fields.status || 'Open');

  // The initial incident history is protected.
  incident.timeline.push({
    message: 'Incident reported',
    status: incident.status,
    isSystem: true,
    editedAt: null,
  });

  await incident.save();

  await incident.populate(
    'services',
    'name healthStatus'
  );

  res.status(201).json({
    success: true,
    data: incident,
  });
});

// PUT /api/incidents/:id
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  const fields = pickFields(req.body);

  if (fields.services !== undefined) {
    fields.services = await checkServices(fields.services);
  }

  const { status: newStatus, ...rest } = fields;

  incident.set(rest);

  if (
    newStatus !== undefined &&
    newStatus !== incident.status
  ) {
    if (!STATUSES.includes(newStatus)) {
      throw new AppError(
        `Status must be one of: ${STATUSES.join(', ')}`,
        400
      );
    }

    const oldStatus = incident.status;

    applyStatus(incident, newStatus);

    // Protect automatically generated status history.
    incident.timeline.push({
      message: `Status changed from ${oldStatus} to ${newStatus}`,
      status: newStatus,
      isSystem: true,
      editedAt: null,
    });
  }

  await incident.save();

  await incident.populate(
    'services',
    'name healthStatus'
  );

  res.json({
    success: true,
    data: incident,
  });
});

// DELETE /api/incidents/:id
const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  // Remove its associated postmortem.
  await Postmortem.deleteOne({
    incident: incident._id,
  });

  await incident.deleteOne();

  res.json({
    success: true,
    message: 'Incident deleted',
  });
});

// POST /api/incidents/:id/timeline
// Body: { message, status? }
const addTimelineEntry = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  const { message, status } = req.body || {};

  const trimmedMessage = validateTimelineMessage(message);

  // Validate optional status.
  if (
    status !== undefined &&
    !STATUSES.includes(status)
  ) {
    throw new AppError(
      `Status must be one of: ${STATUSES.join(', ')}`,
      400
    );
  }

  // Determine whether this entry changes incident status.
  const statusChanged =
    status !== undefined &&
    status !== incident.status;

  if (statusChanged) {
    applyStatus(incident, status);
  }

  // Ordinary notes are editable.
  // Entries that change status are protected.
  incident.timeline.push({
    message: trimmedMessage,
    status: incident.status,
    isSystem: statusChanged,
    editedAt: null,
  });

  await incident.save();

  await incident.populate(
    'services',
    'name healthStatus'
  );

  res.status(201).json({
    success: true,
    data: incident,
  });
});

// PATCH /api/incidents/:id/timeline/:entryId
// Body: { message }
const updateTimelineEntry = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  // Find the individual timeline entry.
  const entry = incident.timeline.id(req.params.entryId);

  if (!entry) {
    throw new AppError(
      'Timeline entry not found',
      404
    );
  }

  // Prevent editing system-generated and historical entries.
  if (entry.isSystem !== false) {
    throw new AppError(
      'Protected timeline entries cannot be edited',
      403
    );
  }

  const body = req.body || {};

  if (
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    throw new AppError(
      'Invalid timeline update body',
      400
    );
  }

  // Only the message is allowed to change.
  if (
    Object.keys(body).some(
      (key) => key !== 'message'
    )
  ) {
    throw new AppError(
      'Only the timeline message can be edited',
      400
    );
  }

  const trimmedMessage = validateTimelineMessage(
    body.message
  );

  // Preserve original status and creation timestamp.
  entry.message = trimmedMessage;
  entry.editedAt = new Date();

  await incident.save();

  await incident.populate(
    'services',
    'name healthStatus'
  );

  res.json({
    success: true,
    data: incident,
  });
});

// DELETE /api/incidents/:id/timeline/:entryId
const deleteTimelineEntry = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError(
      'Incident not found',
      404
    );
  }

  // Find the individual timeline entry.
  const entry = incident.timeline.id(req.params.entryId);

  if (!entry) {
    throw new AppError(
      'Timeline entry not found',
      404
    );
  }

  // Prevent deletion of protected timeline history.
  if (entry.isSystem !== false) {
    throw new AppError(
      'Protected timeline entries cannot be deleted',
      403
    );
  }

  // Remove only the selected timeline entry.
  entry.deleteOne();

  await incident.save();

  await incident.populate(
    'services',
    'name healthStatus'
  );

  res.json({
    success: true,
    message: 'Timeline entry deleted',
    data: incident,
  });
});

module.exports = {
  getIncidents,
  getIncident,
  createIncident,
  updateIncident,
  deleteIncident,
  addTimelineEntry,
  updateTimelineEntry,
  deleteTimelineEntry,
};
