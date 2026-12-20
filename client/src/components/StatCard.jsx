import { Link } from 'react-router-dom';

// One number in the dashboard's statistics strip. Pass "to" to make it a link.
export default function StatCard({ label, value, hint, swatch, to }) {
  const body = (
    <>
      <div className="stat-label">
        {swatch && <span className="swatch" style={{ background: swatch }} />}
        {label}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </>
  );
  return to ? (
    <Link to={to} className="stat">
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}
