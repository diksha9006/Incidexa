const Postmortem = require('../models/Postmortem');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { POSTMORTEM_STATUSES } = require('../config/constants');

const pickFields = (body) => {
  const fields = {};
  [
    'status', 'summary', 'impact', 'rootCause', 'contributingFactors',
    'whatWentWell', 'whatWentWrong', 'lessonsLearned', 'actionItems',
  ].forEach((key) => {
    if (body[key] !== undefined) fields[key] = body[key];
  });
  return fields;
};

const requireIncident = async (incidentId) => {
  const incident = await Incident.findById(incidentId).select('title status severity');
  if (!incident) throw new AppError('Incident not found', 404);
  return incident;
};

// GET /api/postmortems?status=Draft
// Lists every postmortem together with the basics of its incident.
const listPostmortems = asyncHandler(async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && typeof status !== 'string') {
    throw new AppError('Query parameters must be single text values', 400);
  }
  const filter = {};
  if (status) {
    if (!POSTMORTEM_STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter. Use one of: ${POSTMORTEM_STATUSES.join(', ')}`, 400);
    }
    filter.status = status;
  }

  const postmortems = await Postmortem.find(filter)
    .select('-whatWentWell -whatWentWrong -contributingFactors -lessonsLearned -impact')
    .populate({ path: 'incident', select: 'title severity status createdAt resolvedAt', populate: { path: 'services', select: 'name' } })
    .sort({ updatedAt: -1, _id: -1 })
    .lean();

  // An incident could have been removed outside the API; never send an orphan to the UI.
  const data = postmortems.filter((p) => p.incident);
  res.json({ success: true, count: data.length, data });
});

// GET /api/postmortems/incident/:incidentId
const getPostmortem = asyncHandler(async (req, res) => {
  await requireIncident(req.params.incidentId);
  const postmortem = await Postmortem.findOne({ incident: req.params.incidentId });
  if (!postmortem) throw new AppError('No postmortem has been written for this incident yet', 404);
  res.json({ success: true, data: postmortem });
});

// PUT /api/postmortems/incident/:incidentId
// Creates the postmortem the first time, updates it afterwards.
const savePostmortem = asyncHandler(async (req, res) => {
  await requireIncident(req.params.incidentId);
  const fields = pickFields(req.body);

  let postmortem = await Postmortem.findOne({ incident: req.params.incidentId });
  const isNew = !postmortem;

  if (isNew) {
    postmortem = new Postmortem({ ...fields, incident: req.params.incidentId });
  } else {
    postmortem.set(fields);
  }

  await postmortem.save(); // runs validation
  res.status(isNew ? 201 : 200).json({ success: true, data: postmortem });
});

// DELETE /api/postmortems/incident/:incidentId
const deletePostmortem = asyncHandler(async (req, res) => {
  await requireIncident(req.params.incidentId);
  const result = await Postmortem.deleteOne({ incident: req.params.incidentId });
  if (result.deletedCount === 0) throw new AppError('No postmortem found for this incident', 404);
  res.json({ success: true, message: 'Postmortem deleted' });
});

module.exports = { listPostmortems, getPostmortem, savePostmortem, deletePostmortem };
