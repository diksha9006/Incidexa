
import { cls, formatDateTime, timeAgo } from '../utils/format.js';
import { StatusBadge } from './Badges.jsx';
import Icon from './ui/Icon.jsx';

// Vertical timeline of updates.
// Supports optional editing and deletion of ordinary notes.
export default function Timeline({
  entries = [],
  oldestFirst = false,
  onEdit,
  onDelete,
  disabled = false,
}) {
  const sorted = [...entries].sort((a, b) =>
    oldestFirst
      ? new Date(a.createdAt) - new Date(b.createdAt)
      : new Date(b.createdAt) - new Date(a.createdAt)
  );

  const interactive =
    typeof onEdit === 'function' ||
    typeof onDelete === 'function';

  if (sorted.length === 0) {
    return <p className="muted">No updates yet.</p>;
  }

  return (
    <ol className="timeline">
      {sorted.map((entry) => {
        // Only explicitly editable notes can be modified.
        // System-generated and legacy entries are protected.
        const isEditable = entry.isSystem === false;

        return (
          <li
            key={entry._id}
            className={`timeline-item tl-${cls(entry.status)}`}
          >
            <span className="timeline-dot" />

            <div
              className="timeline-body"
              style={{ minWidth: 0 }}
            >
              {/* Timeline message and optional action buttons */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div
                  className="timeline-message"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    overflowWrap: 'anywhere',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {entry.message}
                </div>

                {interactive && isEditable && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    {typeof onEdit === 'function' && (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit timeline entry"
                        aria-label="Edit timeline entry"
                        disabled={disabled}
                        onClick={() => onEdit(entry)}
                      >
                        <Icon name="edit" size={15} />
                      </button>
                    )}

                    {typeof onDelete === 'function' && (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete timeline entry"
                        aria-label="Delete timeline entry"
                        disabled={disabled}
                        onClick={() => onDelete(entry)}
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Status and original creation timestamp */}
              <div
                className="timeline-meta"
                style={{ flexWrap: 'wrap' }}
              >
                <StatusBadge status={entry.status} />

                <time
                  dateTime={entry.createdAt}
                  title={formatDateTime(entry.createdAt)}
                >
                  {formatDateTime(entry.createdAt)}
                  {' '}
                  ({timeAgo(entry.createdAt)})
                </time>

                {/* Display the latest edit timestamp */}
                {entry.editedAt && (
                  <span
                    className="muted small"
                    title={`Edited on ${formatDateTime(entry.editedAt)}`}
                  >
                    · Edited{' '}
                    <time dateTime={entry.editedAt}>
                      {timeAgo(entry.editedAt)}
                    </time>
                  </span>
                )}

                {/* Protected history cannot be edited or deleted */}
                {interactive && !isEditable && (
                  <span
                    className="muted small"
                    title="Incident history and status changes cannot be edited or deleted."
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    · Protected history
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
