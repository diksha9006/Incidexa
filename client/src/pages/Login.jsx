import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parseError } from '../services/api';
import '../styles/auth.css';

// Self-contained icons to avoid adding dependencies.
function LoginIcon({ name, size = 20 }) {
  const paths = {
    activity: (
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    lock: (
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),

    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    eyeOff: (
      <>
        <path d="m3 3 18 18" />
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8" />
        <path d="M6.2 6.2C3.5 8.3 2 12 2 12s3.5 7 10 7a11 11 0 0 0 4.2-.8" />
      </>
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    arrow: (
      <>
        <path d="M4 12h16" />
        <path d="m14 6 6 6-6 6" />
      </>
    ),

    alert: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </>
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    layers: (
      <>
        <path d="m12 3 10 5-10 5L2 8l10-5Z" />
        <path d="m2 12 10 5 10-5" />
        <path d="m2 16 10 5 10-5" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.activity}
    </svg>
  );
}

const FEATURES = [
  {
    icon: 'activity',
    title: 'Incident management',
    description:
      'Track, investigate and resolve operational incidents.',
  },
  {
    icon: 'layers',
    title: 'Service monitoring',
    description:
      'View service health and connected incidents.',
  },
  {
    icon: 'clock',
    title: 'Postmortem analysis',
    description:
      'Document root causes and prevent recurring issues.',
  },
];

// ========================================
// LOGIN PAGE
// ========================================

export default function Login() {
  const {
    login,
    logout,
    restoreSession,
    isAuthenticated,
    isRestoringSession,
    isLoggingIn,
    isLoggingOut,
    restoreError,
    logoutError,
    sessionMessage,
    clearSessionMessage,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState('');

  // Block sign-in while another authentication
  // operation is active or restoration has failed.
  const authenticationBlocked =
    isRestoringSession ||
    isLoggingOut ||
    Boolean(restoreError);

  const formDisabled =
    isLoggingIn || authenticationBlocked;

  // Redirect only after session restoration
  // has finished and logout is not in progress.
  if (
    isAuthenticated &&
    !isRestoringSession &&
    !isLoggingOut &&
    !restoreError
  ) {
    return <Navigate to="/" replace />;
  }

  // ========================================
  // LOGIN FORM SUBMISSION
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      formDisabled ||
      isAuthenticated
    ) {
      return;
    }

    setError('');
    clearSessionMessage();

    const normalizedEmail =
      email.trim().toLowerCase();

    if (
      !normalizedEmail ||
      normalizedEmail.length > 128 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      setError(
        'Please enter a valid email address.'
      );

      return;
    }

    if (!password.trim()) {
      setError(
        'Please enter your password.'
      );

      return;
    }

    if (
      new TextEncoder().encode(password).length > 72
    ) {
      setError(
        'Password exceeds the allowed length.'
      );

      return;
    }

    try {
      await login(
        normalizedEmail,
        password
      );

      setPassword('');
      setShowPassword(false);

    } catch (err) {
      const parsed = parseError(err);

      if (parsed.status === 429) {
        setError(
          'Too many login attempts. Please wait before trying again.'
        );
      } else {
        setError(
          parsed.message ||
          'Unable to sign in. Please try again.'
        );
      }

      setPassword('');
      setShowPassword(false);
    }
  };

  // ========================================
  // SESSION RESTORATION RETRY
  // ========================================

  const handleRestoreRetry = () => {
    if (
      isRestoringSession ||
      isLoggingIn ||
      isLoggingOut
    ) {
      return;
    }

    setError('');
    setPassword('');
    setShowPassword(false);

    restoreSession();
  };

  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (
    <main className="auth-page">

      {/* Left branding panel */}
      <section
        className="auth-brand-panel"
        aria-label="About Incidexa"
      >
        <div className="auth-decoration auth-decoration-one" />
        <div className="auth-decoration auth-decoration-two" />

        <div className="auth-brand-content">

          <div className="auth-brand">
            <div className="auth-logo">
              <LoginIcon
                name="activity"
                size={28}
              />
            </div>

            <div>
              <div className="auth-brand-name">
                Incidexa
              </div>

              <div className="auth-brand-subtitle">
                Incident Management Platform
              </div>
            </div>
          </div>

          <div className="auth-hero">
            <div className="auth-eyebrow">
              <span className="auth-status-dot" />
              OPERATIONS WORKSPACE
            </div>

            <h1>
              Resolve faster.
              <span>Recover smarter.</span>
            </h1>

            <p>
              A centralized workspace for managing
              incidents, monitoring services and
              turning operational failures into
              actionable insights.
            </p>
          </div>

          {/* Platform capabilities */}
          <div className="auth-feature-list">
            {FEATURES.map((feature) => (
              <div
                className="auth-feature"
                key={feature.title}
              >
                <div className="auth-feature-icon">
                  <LoginIcon
                    name={feature.icon}
                  />
                </div>

                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="auth-brand-footer">
            <LoginIcon
              name="shield"
              size={17}
            />

            <span>
              Secure, role-based workspace access
            </span>
          </div>

        </div>
      </section>

      {/* Right login panel */}
      <section
        className="auth-form-panel"
        aria-label="Sign in"
      >
        <div className="auth-form-container">

          <div className="auth-mobile-brand">
            <div className="auth-logo">
              <LoginIcon
                name="activity"
                size={25}
              />
            </div>

            <strong>Incidexa</strong>
          </div>

          <div className="auth-form-heading">
            <div className="auth-secure-label">
              <LoginIcon
                name="shield"
                size={15}
              />

              SECURE WORKSPACE
            </div>

            <h2>
              {isRestoringSession
                ? 'Checking your session'
                : isLoggingOut
                  ? 'Signing out'
                  : restoreError
                    ? 'Connection unavailable'
                    : 'Welcome back'}
            </h2>

            <p>
              {isRestoringSession
                ? 'Verifying your secure workspace access.'
                : isLoggingOut
                  ? 'Closing your secure workspace session.'
                  : restoreError
                    ? 'Reconnect to verify your session.'
                    : 'Sign in to access your Incidexa workspace.'}
            </p>
          </div>

          {/* Session restoration loading */}
          {isRestoringSession && (
            <div
              className="auth-form"
              role="status"
              aria-live="polite"
              aria-busy="true"
            >
              <div className="auth-notice">
                <LoginIcon
                  name="shield"
                  size={19}
                />

                <span>
                  Restoring your secure session.
                  This may take a moment.
                </span>
              </div>

              <button
                type="button"
                className="auth-submit"
                disabled
              >
                <span
                  className="auth-spinner"
                  aria-hidden="true"
                />

                Checking session...
              </button>
            </div>
          )}

          {/* Session restoration failure */}
          {!isRestoringSession &&
            !isLoggingOut &&
            restoreError && (
              <div className="auth-form">

                <div
                  className="auth-error"
                  role="alert"
                >
                  <LoginIcon
                    name="alert"
                    size={19}
                  />

                  <span>{restoreError}</span>
                </div>

                <button
                  type="button"
                  className="auth-submit"
                  onClick={handleRestoreRetry}
                >
                  Retry connection

                  <LoginIcon
                    name="arrow"
                    size={19}
                  />
                </button>

                <p className="auth-loading-message">
                  Your session must be verified
                  before you can access the workspace.
                </p>

              </div>
            )}

          {/* Secure logout state */}
          {isLoggingOut && (
            <div className="auth-form">

              {logoutError ? (
                <>
                  <div
                    className="auth-error"
                    role="alert"
                  >
                    <LoginIcon
                      name="alert"
                      size={19}
                    />

                    <span>{logoutError}</span>
                  </div>

                  <button
                    type="button"
                    className="auth-submit"
                    onClick={() => logout()}
                  >
                    Retry sign-out

                    <LoginIcon
                      name="arrow"
                      size={19}
                    />
                  </button>

                  <p className="auth-loading-message">
                    Workspace access remains blocked
                    until sign-out succeeds or
                    your session expires.
                  </p>
                </>
              ) : (
                <div
                  role="status"
                  aria-live="polite"
                  aria-busy="true"
                >
                  <button
                    type="button"
                    className="auth-submit"
                    disabled
                  >
                    <span
                      className="auth-spinner"
                      aria-hidden="true"
                    />

                    Signing out securely...
                  </button>
                </div>
              )}

            </div>
          )}

          {/* Normal login form */}
          {!authenticationBlocked && (
            <>

              {sessionMessage && !error && (
                <div
                  className="auth-notice"
                  role="status"
                >
                  <LoginIcon
                    name="alert"
                    size={19}
                  />

                  <span>{sessionMessage}</span>
                </div>
              )}

              {error && (
                <div
                  className="auth-error"
                  role="alert"
                >
                  <LoginIcon
                    name="alert"
                    size={19}
                  />

                  <span>{error}</span>
                </div>
              )}

              <form
                className="auth-form"
                onSubmit={handleSubmit}
                aria-busy={isLoggingIn}
              >

                <div className="auth-field">
                  <label htmlFor="login-email">
                    Email address
                  </label>

                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <LoginIcon
                        name="mail"
                        size={19}
                      />
                    </span>

                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="you@company.com"
                      value={email}
                      maxLength={128}
                      required
                      disabled={formDisabled}
                      onChange={(event) => {
                        setEmail(
                          event.target.value
                        );

                        setError('');
                      }}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="login-password">
                    Password
                  </label>

                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <LoginIcon
                        name="lock"
                        size={19}
                      />
                    </span>

                    <input
                      id="login-password"
                      name="password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      required
                      disabled={formDisabled}
                      onChange={(event) => {
                        setPassword(
                          event.target.value
                        );

                        setError('');
                      }}
                    />

                    <button
                      type="button"
                      className="auth-password-toggle"
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      aria-pressed={showPassword}
                      disabled={formDisabled}
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                    >
                      <LoginIcon
                        name={
                          showPassword
                            ? 'eyeOff'
                            : 'eye'
                        }
                        size={19}
                      />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={
                    formDisabled ||
                    !email.trim() ||
                    !password.trim()
                  }
                >
                  {isLoggingIn ? (
                    <>
                      <span
                        className="auth-spinner"
                        aria-hidden="true"
                      />

                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in

                      <LoginIcon
                        name="arrow"
                        size={19}
                      />
                    </>
                  )}
                </button>

                {isLoggingIn && (
                  <p
                    className="auth-loading-message"
                    role="status"
                  >
                    Connecting to your workspace.
                    This may take a moment.
                  </p>
                )}

              </form>

            </>
          )}

          <div className="auth-access-note">
            <LoginIcon
              name="shield"
              size={20}
            />

            <div>
              <strong>
                Authorized access only
              </strong>

              <p>
                Contact your workspace administrator
                if you need an account or assistance
                signing in.
              </p>
            </div>
          </div>

          <footer className="auth-form-footer">
            <span>
              © {new Date().getFullYear()} Incidexa
            </span>

            <span>
              Incident Management &amp; Postmortems
            </span>
          </footer>

        </div>
      </section>

    </main>
  );
}
