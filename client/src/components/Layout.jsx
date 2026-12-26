import {
  useEffect,
  useState,
  useRef,
} from 'react';

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import {
  APP_NAME,
  APP_TAGLINE,
} from '../constants.js';

import {
  healthApi,
  incidentApi,
} from '../services/api.js';

import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import Icon from './ui/Icon.jsx';

const links = [
  {
    to: '/',
    label: 'Dashboard',
    icon: 'dashboard',
    end: true,
  },
  {
    to: '/incidents',
    label: 'Incidents',
    icon: 'alert',
    counter: true,
  },
  {
    to: '/postmortems',
    label: 'Postmortems',
    icon: 'doc',
  },
  {
    to: '/services',
    label: 'Services',
    icon: 'server',
  },
];

const ROLE_DESCRIPTIONS = {
  Admin: 'Administrator',
  Engineer: 'Incident Engineer',
  Viewer: 'Read-only Viewer',
};

// Page names shown in the top bar.
const crumbsFor = (pathname) => {
  if (pathname === '/') {
    return ['Dashboard'];
  }

  if (pathname === '/incidents') {
    return ['Incidents'];
  }

  if (
    /^\/incidents\/[^/]+\/postmortem$/.test(pathname)
  ) {
    return ['Incidents', 'Postmortem'];
  }

  if (pathname.startsWith('/incidents/')) {
    return ['Incidents', 'Incident details'];
  }

  if (pathname === '/postmortems') {
    return ['Postmortems'];
  }

  if (pathname === '/services') {
    return ['Services'];
  }

  if (pathname.startsWith('/services/')) {
    return ['Services', 'Service details'];
  }

  return ['Page not found'];
};

// Generate initials from the authenticated user's name.
const getInitials = (name = '') => {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return initials || 'U';
};

// Small logout icon without additional dependencies.
function LogoutIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H3" />
      <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
    </svg>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] =
    useState(false);

  const [profileOpen, setProfileOpen] =
    useState(false);

  const [query, setQuery] =
    useState('');

  const [health, setHealth] =
    useState(null);

  const [activeCount, setActiveCount] =
    useState(null);

  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();

  const { theme, toggleTheme } = useTheme();

  const {
    user,
    role,
    permissions,
    logout,
    refreshUser,
    isLoggingOut,
  } = useAuth();

  const crumbs = crumbsFor(location.pathname);

  // Close navigation and profile panels when the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  // Close the profile panel when clicking outside
  // or pressing Escape.
  useEffect(() => {
    if (!profileOpen) return;

    const handleOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    );

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      );

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [profileOpen]);

  // Refresh the user's current database role periodically.
  // The backend remains the authority for every permission.
  useEffect(() => {
    let stopped = false;
    let checking = false;

    const checkUser = async () => {
      if (stopped || checking) return;

      checking = true;

      try {
        await refreshUser();
      } catch {
        // A temporary network failure should not
        // immediately remove a valid local session.
        // Authentication failures are handled by api.js.
      } finally {
        checking = false;
      }
    };

    checkUser();

    const timer = window.setInterval(
      checkUser,
      30000
    );

    window.addEventListener(
      'focus',
      checkUser
    );

    return () => {
      stopped = true;

      window.clearInterval(timer);

      window.removeEventListener(
        'focus',
        checkUser
      );
    };
  }, [refreshUser]);

  // Ask the API every 30 seconds whether
  // it and MongoDB are reachable.
  useEffect(() => {
    let stopped = false;

    const check = () =>
      healthApi
        .get()
        .then((h) => {
          if (!stopped) {
            setHealth(h);
          }
        })
        .catch(() => {
          if (!stopped) {
            setHealth('offline');
          }
        });

    check();

    const timer = setInterval(
      check,
      30000
    );

    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  // Calculate the complete active incident count
  // using pagination metadata.
  useEffect(() => {
    let stopped = false;

    Promise.all([
      incidentApi.listPage({
        status: 'Open',
        page: 1,
        limit: 10,
      }),

      incidentApi.listPage({
        status: 'Investigating',
        page: 1,
        limit: 10,
      }),
    ])
      .then(([open, investigating]) => {
        if (
          !Number.isSafeInteger(open.total) ||
          !Number.isSafeInteger(investigating.total) ||
          open.total < 0 ||
          investigating.total < 0
        ) {
          throw new Error(
            'Invalid active incident count response.'
          );
        }

        if (!stopped) {
          setActiveCount(
            open.total + investigating.total
          );
        }
      })
      .catch(() => {
        if (!stopped) {
          setActiveCount(null);
        }
      });

    return () => {
      stopped = true;
    };
  }, [location.pathname]);

  const handleSearch = (event) => {
    event.preventDefault();

    const q = query.trim();

    navigate(
      q
        ? `/incidents?search=${encodeURIComponent(q)}`
        : '/incidents'
    );
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    await logout();

    // AuthProvider clears the session.
    // ProtectedRoute redirects to the login page.
  };

  const apiOk =
    health && health !== 'offline';

  const dbOk =
    apiOk && health.database === 'connected';

  const initials = getInitials(user?.name);

  const roleClass =
    role?.toLowerCase() || 'viewer';

  return (
    <div className="app">

      {/* Sidebar */}
      <aside
        className={`sidebar ${menuOpen ? 'open' : ''}`}
        aria-label="Main navigation"
      >
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Icon name="pulse" size={20} />
          </span>

          <div>
            <div className="brand-name">
              {APP_NAME}
            </div>

            <div className="brand-sub">
              {APP_TAGLINE}
            </div>
          </div>
        </Link>

        <nav className="nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className="nav-link"
            >
              <Icon name={link.icon} />

              {link.label}

              {link.counter && activeCount > 0 && (
                <span className="nav-count">
                  {activeCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar connection status */}
        <div className="sidebar-footer">
          <div
            className="conn"
            title="Checked every 30 seconds"
          >
            <div className="conn-row">
              <span
                className={`conn-dot ${
                  health === null
                    ? ''
                    : apiOk
                    ? 'ok'
                    : 'bad'
                }`}
              />

              API{' '}
              {health === null
                ? 'checking...'
                : apiOk
                ? 'connected'
                : 'not reachable'}
            </div>

            <div className="conn-row">
              <span
                className={`conn-dot ${
                  !apiOk
                    ? ''
                    : dbOk
                    ? 'ok'
                    : 'bad'
                }`}
              />

              Database{' '}
              {!apiOk
                ? 'unknown'
                : health.database}
            </div>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="backdrop"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="main">

        {/* Top navigation */}
        <header className="topbar">

          <button
            type="button"
            className="icon-btn bordered menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" />
          </button>

          <div className="crumbs">
            {crumbs.map((c, i) => (
              <span
                key={c}
                style={{ display: 'contents' }}
              >
                {i > 0 && (
                  <Icon name="chevron" size={14} />
                )}

                {i === crumbs.length - 1
                  ? <strong>{c}</strong>
                  : <span>{c}</span>}
              </span>
            ))}
          </div>

          {/* Global incident search */}
          <form
            className="topbar-search"
            onSubmit={handleSearch}
            role="search"
          >
            <Icon name="search" size={16} />

            <input
              type="search"
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="Search incidents"
              aria-label="Search all incidents"
            />
          </form>

          <div className="topbar-actions">

            {/* Theme switcher */}
            <button
              type="button"
              className="icon-btn bordered"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                theme === 'dark'
                  ? 'Light theme'
                  : 'Dark theme'
              }
            >
              <Icon
                name={
                  theme === 'dark'
                    ? 'sun'
                    : 'moon'
                }
              />
            </button>

            {/* Admin and Engineer only */}
            {permissions.canCreateIncident && (
              <Link
                to="/incidents?new=1"
                className="btn btn-primary"
                aria-label="Report incident"
                title="Report incident"
              >
                <Icon name="plus" size={16} />

                <span className="btn-label">
                  Report incident
                </span>
              </Link>
            )}

            {/* Authenticated user profile */}
            <div
              className="user-profile"
              ref={profileRef}
            >
              <button
                type="button"
                ref={profileButtonRef}
                className={`profile-trigger ${
                  profileOpen ? 'is-open' : ''
                }`}
                aria-label={`Account options for ${user?.name || 'user'}`}
                aria-expanded={profileOpen}
                aria-controls={
                  profileOpen
                    ? 'account-panel'
                    : undefined
                }
                onClick={() =>
                  setProfileOpen(
                    (previous) => !previous
                  )
                }
              >
                <span
                  className={`profile-avatar role-${roleClass}`}
                  aria-hidden="true"
                >
                  {initials}
                </span>

                <span className="profile-trigger-info">
                  <span className="profile-trigger-name">
                    {user?.name}
                  </span>

                  <span className="profile-trigger-role">
                    {role}
                  </span>
                </span>

                <Icon
                  name="chevron"
                  size={14}
                  className="profile-chevron"
                />
              </button>

              {profileOpen && (
                <div
                  id="account-panel"
                  className="profile-dropdown"
                  role="region"
                  aria-label="Account information"
                >
                  <div className="profile-dropdown-header">
                    <span
                      className={`profile-avatar profile-avatar-large role-${roleClass}`}
                      aria-hidden="true"
                    >
                      {initials}
                    </span>

                    <div className="profile-dropdown-identity">
                      <strong>{user?.name}</strong>

                      <span>{user?.email}</span>
                    </div>
                  </div>

                  <div className="profile-divider" />

                  <div className="profile-role-section">
                    <div className="profile-role-label">
                      <Icon name="shield" size={17} />
                      Workspace role
                    </div>

                    <span
                      className={`profile-role-badge role-${roleClass}`}
                    >
                      {role}
                    </span>
                  </div>

                  <p className="profile-role-description">
                    {ROLE_DESCRIPTIONS[role]}
                  </p>

                  <div className="profile-session">
                    <span className="profile-session-dot" />

                    Authenticated session
                  </div>

                  <div className="profile-divider" />

                  <button
                    type="button"
                    className="profile-logout"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                  >
                    <LogoutIcon />

                    {isLoggingOut
                      ? 'Signing out...'
                      : 'Sign out'}
                  </button>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Existing page content */}
        <main className="content">
          <Outlet />
        </main>

        <footer className="footer">
          <strong>{APP_NAME}</strong>
          {' - '}
          {APP_TAGLINE}. &copy;{' '}
          {new Date().getFullYear()}
        </footer>

      </div>
    </div>
  );
}
