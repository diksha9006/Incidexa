import { Link } from 'react-router-dom';
import { EmptyState } from '../components/States.jsx';

export default function NotFound() {
  return (
    <div className="panel">
      <EmptyState icon="search" title="Page not found" text="The page you are looking for does not exist or has moved.">
        <Link to="/" className="btn btn-primary">Go to dashboard</Link>
        <Link to="/incidents" className="btn btn-ghost">View incidents</Link>
      </EmptyState>
    </div>
  );
}
