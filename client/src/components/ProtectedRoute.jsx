import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from './States.jsx';

// Shared full-screen authentication state.
function SessionScreen({ children }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 16,
        padding: 24,
      }}
    >
      {children}
    </div>
  );
}

export default function ProtectedRoute() {
  const {
    isAuthenticated,
    user,
    permissions,
    isRestoringSession,
    isLoggingOut,
    restoreError,
    logoutError,
    restoreSession,
    logout,
  } = useAuth();

  // Wait for the backend to verify the
  // existing HttpOnly session cookie.
  if (isRestoringSession) {
    return (
      <SessionScreen>
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <Loading text="Restoring your secure session..." />
        </div>
      </SessionScreen>
    );
  }

  // Handle temporary session restoration failures.
  if (restoreError) {
    return (
      <SessionScreen>
        <h2>Unable to restore your session</h2>

        <p role="alert">
          {restoreError}
        </p>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => restoreSession()}
        >
          Retry connection
        </button>
      </SessionScreen>
    );
  }

  // Block protected pages during logout.
  if (isLoggingOut) {
    return (
      <SessionScreen>
        {logoutError ? (
          <>
            <h2>Sign-out incomplete</h2>

            <p role="alert">
              {logoutError}
            </p>

            <p>
              Your workspace remains locked until
              sign-out succeeds or your session expires.
            </p>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => logout()}
            >
              Retry sign-out
            </button>
          </>
        ) : (
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <Loading text="Signing out securely..." />
          </div>
        )}
      </SessionScreen>
    );
  }

  // Reject unauthenticated or unauthorized access.
  if (
    !isAuthenticated ||
    !user ||
    !permissions.canViewDashboard
  ) {
    return <Navigate to="/login" replace />;
  }

  // Render the authenticated workspace.
  return <Outlet />;
}
