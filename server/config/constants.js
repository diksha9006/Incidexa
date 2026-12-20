// Allowed values used by the models, validation and tests.
// Keeping them in one file means we change them in only one place.

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const STATUSES = ['Open', 'Investigating', 'Resolved'];
const HEALTH_STATUSES = ['Operational', 'Degraded', 'Outage'];
const ACTION_TYPES = ['Corrective', 'Preventive'];
const POSTMORTEM_STATUSES = ['Draft', 'In Review', 'Published'];

module.exports = { SEVERITIES, STATUSES, HEALTH_STATUSES, ACTION_TYPES, POSTMORTEM_STATUSES };
