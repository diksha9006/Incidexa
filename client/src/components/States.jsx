import Icon from './ui/Icon.jsx';

// Loading, error and empty states shared by all pages.

export const Loading = ({ text = 'Loading...' }) => (
  <div className="state" role="status">
    <div className="spinner" />
    <p>{text}</p>
  </div>
);

// Grey placeholder rows shown while a table loads.
export const TableSkeleton = ({ rows = 5 }) => (
  <div style={{ padding: 16, display: 'grid', gap: 12 }} role="status" aria-label="Loading">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skeleton" style={{ height: 38 }} />
    ))}
  </div>
);

// Shows the error message and any field-level errors returned by the API.
export const ErrorBox = ({ error, onRetry }) => {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <strong>{error.message}</strong>
      {error.errors?.length > 0 && (
        <ul>
          {error.errors.map((e, i) => (
            <li key={i}>{e.message}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button className="btn btn-ghost btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
};

// An empty screen is an invitation to act: put the next step in the children.
export const EmptyState = ({ title, text, icon = 'inbox', children }) => (
  <div className="state">
    <div className="state-icon">
      <Icon name={icon} size={22} />
    </div>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {children && <div className="btn-row">{children}</div>}
  </div>
);
