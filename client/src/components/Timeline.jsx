import { cls, formatDateTime, timeAgo } from '../utils/format.js';
import { StatusBadge } from './Badges.jsx';

// Vertical timeline of updates, newest first (or oldest first for reports).
export default function Timeline({ entries = [], oldestFirst = false }) {
  const sorted = [...entries].sort((a, b) =>
    oldestFirst ? new Date(a.createdAt) - new Date(b.createdAt) : new Date(b.createdAt) - new Date(a.createdAt)
  );

  if (sorted.length === 0) return <p className="muted">No updates yet.</p>;

  return (
    <ol className="timeline">
      {sorted.map((entry) => (
        <li key={entry._id} className={`timeline-item tl-${cls(entry.status)}`}>
          <span className="timeline-dot" />
          <div className="timeline-body">
            <div className="timeline-message">{entry.message}</div>
            <div className="timeline-meta">
              <StatusBadge status={entry.status} />
              <time dateTime={entry.createdAt} title={formatDateTime(entry.createdAt)}>
                {formatDateTime(entry.createdAt)} ({timeAgo(entry.createdAt)})
              </time>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
