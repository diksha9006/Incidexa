import { cls } from '../utils/format.js';

// Small coloured labels used across the app.

export const SeverityBadge = ({ severity }) => (
  <span className={`badge sev-${cls(severity)}`}>
    <span className="dot" />
    {severity}
  </span>
);

export const StatusBadge = ({ status }) => <span className={`badge status-${cls(status)}`}>{status}</span>;

export const HealthBadge = ({ health }) => (
  <span className={`badge health-${cls(health)}`}>
    <span className="dot" />
    {health}
  </span>
);

// Draft / In Review / Published
export const PostmortemBadge = ({ status }) => <span className={`badge pm-${cls(status)}`}>{status}</span>;

// Shown on records created by "npm run seed" so they are never mistaken for real data.
export const DemoTag = () => (
  <span className="badge tag-demo" title="Created by the seed script. Remove with: npm run seed:clear">
    Demo
  </span>
);
