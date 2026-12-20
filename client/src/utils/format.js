export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatShortDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

// 135 minutes -> "2h 15m"
export const formatDuration = (ms) => {
  if (!ms || ms <= 0) return '0m';
  const totalMinutes = Math.round(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes || parts.length === 0) parts.push(`${minutes}m`);
  return parts.join(' ');
};

// "5 min ago", "3 hr ago", "2 days ago"
export const timeAgo = (value) => {
  if (!value) return '—';
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

// A short, readable reference made from the database id: "INC-3F9A2C"
export const incidentRef = (id) => (id ? `INC-${String(id).slice(-6).toUpperCase()}` : '');

// "Payments API" -> "payments-api" (used for download file names)
export const slugify = (text) =>
  String(text || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'report';

// CSS class name for a value: "In Review" -> "in-review"
export const cls = (value) => String(value || '').toLowerCase().replace(/\s+/g, '-');
