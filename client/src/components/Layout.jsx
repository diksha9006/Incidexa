import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE } from '../constants.js';
import { healthApi, incidentApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import Icon from './ui/Icon.jsx';

const links = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/incidents', label: 'Incidents', icon: 'alert', counter: true },
  { to: '/postmortems', label: 'Postmortems', icon: 'doc' },
  { to: '/services', label: 'Services', icon: 'server' },
];

// Page names shown in the top bar.
const crumbsFor = (pathname) => {
  if (pathname === '/') return ['Dashboard'];
  if (pathname === '/incidents') return ['Incidents'];
  if (/^\/incidents\/[^/]+\/postmortem$/.test(pathname)) return ['Incidents', 'Postmortem'];
  if (pathname.startsWith('/incidents/')) return ['Incidents', 'Incident details'];
  if (pathname === '/postmortems') return ['Postmortems'];
  if (pathname === '/services') return ['Services'];
  if (pathname.startsWith('/services/')) return ['Services', 'Service details'];
  return ['Page not found'];
};

// The page frame: sidebar on the left, top bar and the current page (<Outlet />) on the right.
export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [health, setHealth] = useState(null); // { status, database } | 'offline' | null (still checking)
  const [activeCount, setActiveCount] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const crumbs = crumbsFor(location.pathname);

  // Close the mobile menu whenever the page changes.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Ask the API every 30 seconds whether it (and MongoDB) is reachable.
  useEffect(() => {
    let stopped = false;
    const check = () =>
      healthApi
        .get()
        .then((h) => !stopped && setHealth(h))
        .catch(() => !stopped && setHealth('offline'));
    check();
    const timer = setInterval(check, 30000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  // Number of active incidents shown next to "Incidents" (refreshes when you change page).
  useEffect(() => {
    let stopped = false;
    Promise.all([incidentApi.list({ status: 'Open' }), incidentApi.list({ status: 'Investigating' })])
      .then(([open, investigating]) => !stopped && setActiveCount(open.length + investigating.length))
      .catch(() => !stopped && setActiveCount(null));
    return () => {
      stopped = true;
    };
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/incidents?search=${encodeURIComponent(q)}` : '/incidents');
  };

  const apiOk = health && health !== 'offline';
  const dbOk = apiOk && health.database === 'connected';

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Icon name="pulse" size={20} />
          </span>
          <div>
            <div className="brand-name">{APP_NAME}</div>
            <div className="brand-sub">{APP_TAGLINE}</div>
          </div>
        </Link>

        <nav className="nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="nav-link">
              <Icon name={link.icon} />
              {link.label}
              {link.counter && activeCount > 0 && <span className="nav-count">{activeCount}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="conn" title="Checked every 30 seconds">
            <div className="conn-row">
              <span className={`conn-dot ${health === null ? '' : apiOk ? 'ok' : 'bad'}`} />
              API {health === null ? 'checking...' : apiOk ? 'connected' : 'not reachable'}
            </div>
            <div className="conn-row">
              <span className={`conn-dot ${!apiOk ? '' : dbOk ? 'ok' : 'bad'}`} />
              Database {!apiOk ? 'unknown' : health.database}
            </div>
          </div>
        </div>
      </aside>

      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn bordered menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="crumbs">
            {crumbs.map((c, i) => (
              <span key={c} style={{ display: 'contents' }}>
                {i > 0 && <Icon name="chevron" size={14} />}
                {i === crumbs.length - 1 ? <strong>{c}</strong> : <span>{c}</span>}
              </span>
            ))}
          </div>

          <form className="topbar-search" onSubmit={handleSearch} role="search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search incidents"
              aria-label="Search all incidents"
            />
          </form>

          <div className="topbar-actions">
            <button
              className="icon-btn bordered"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <Link to="/incidents?new=1" className="btn btn-primary">
              <Icon name="plus" size={16} />
              <span className="btn-label">Report incident</span>
            </Link>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
        <footer className="footer">
          <strong>{APP_NAME}</strong> - {APP_TAGLINE}. &copy; {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
