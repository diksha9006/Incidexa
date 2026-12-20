// Branding: change the application name or tagline here and it updates everywhere.
export const APP_NAME = 'Incidexa';
export const APP_TAGLINE = 'Incident Management & Postmortem Platform';

// Same allowed values as the backend (server/config/constants.js).
export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const STATUSES = ['Open', 'Investigating', 'Resolved'];
export const HEALTH_STATUSES = ['Operational', 'Degraded', 'Outage'];
export const ACTION_TYPES = ['Corrective', 'Preventive'];
export const POSTMORTEM_STATUSES = ['Draft', 'In Review', 'Published'];

// Sorting options of the incident list (?sort=)
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'oldest', label: 'Oldest first' },
];
