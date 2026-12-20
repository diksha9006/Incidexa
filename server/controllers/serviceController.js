const Service = require('../models/Service');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Only these fields can be set from a request body (ignores anything else).
const pickFields = (body) => {
  const fields = {};
  ['name', 'description', 'owner', 'healthStatus'].forEach((key) => {
    if (body[key] !== undefined) fields[key] = body[key];
  });
  return fields;
};

// GET /api/services
const getServices = asyncHandler(async (req, res) => {
  const services = await Service.find().sort({ name: 1 }).lean();

  // Count how many ACTIVE (not resolved) incidents each service has.
  const active = await Incident.aggregate([
    { $match: { status: { $ne: 'Resolved' } } },
    { $unwind: '$services' },
    { $group: { _id: '$services', count: { $sum: 1 } } },
  ]);
  const activeMap = Object.fromEntries(active.map((a) => [String(a._id), a.count]));

  const data = services.map((s) => ({ ...s, activeIncidents: activeMap[String(s._id)] || 0 }));
  res.json({ success: true, count: data.length, data });
});

// GET /api/services/:id
const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service) throw new AppError('Service not found', 404);
  // Linked incident counts for the service details page.
  const [totalIncidents, activeIncidents] = await Promise.all([
    Incident.countDocuments({ services: service._id }),
    Incident.countDocuments({ services: service._id, status: { $ne: 'Resolved' } }),
  ]);
  res.json({ success: true, data: { ...service, totalIncidents, activeIncidents } });
});

// POST /api/services
const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(pickFields(req.body));
  res.status(201).json({ success: true, data: service });
});

// PUT /api/services/:id
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);
  service.set(pickFields(req.body));
  await service.save(); // save() runs the schema validation
  res.json({ success: true, data: service });
});

// DELETE /api/services/:id
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);
  // Remove the link from incidents so nothing points to a deleted service.
  await Incident.updateMany({ services: service._id }, { $pull: { services: service._id } });
  await service.deleteOne();
  res.json({ success: true, message: 'Service deleted' });
});

module.exports = { getServices, getService, createService, updateService, deleteService };
