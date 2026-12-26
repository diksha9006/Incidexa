import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import {
  authApi,
  activateSession,
  clearAccessToken,
  setUnauthorizedHandler,
  isValidSessionBinding,
  parseError,
} from '../services/api';

const AuthContext = createContext(null);

const VALID_ROLES = Object.freeze([
  'Admin',
  'Engineer',
  'Viewer',
]);

const SESSION_EXPIRED_MESSAGE =
  'Your session has expired. Please sign in again.';

const LOGOUT_PENDING_KEY =
  'incidexa-logout-pending';

// ========================================
// VALIDATE AUTHENTICATED USER
// ========================================

function isValidUser(user) {
  return Boolean(
    user &&
    typeof user._id === 'string' &&
    /^[a-fA-F0-9]{24}$/.test(user._id) &&
    typeof user.name === 'string' &&
    user.name.trim() &&
    typeof user.email === 'string' &&
    user.email.trim() &&
    user.isActive === true &&
    VALID_ROLES.includes(user.role)
  );
}

// ========================================
// LOGOUT RECOVERY STORAGE
// ========================================

// Store only a non-secret session identifier.
// Never store JWTs, passwords or user credentials.

function readPendingLogout() {
  const binding = window.sessionStorage.getItem(
    LOGOUT_PENDING_KEY
  );

  if (binding === null) {
    return null;
  }

  if (!isValidSessionBinding(binding)) {
    throw new Error(
      'Invalid saved sign-out state.'
    );
  }

  return binding;
}

function savePendingLogout(binding) {
  if (!isValidSessionBinding(binding)) {
    throw new Error(
      'Invalid sign-out session binding.'
    );
  }

  window.sessionStorage.setItem(
    LOGOUT_PENDING_KEY,
    binding
  );
}

function removePendingLogout() {
  try {
    window.sessionStorage.removeItem(
      LOGOUT_PENDING_KEY
    );
  } catch {
    // The server remains responsible
    // for session revocation.
  }
}

// ========================================
// AUTHENTICATION PROVIDER
// ========================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [expiresAt, setExpiresAt] =
    useState(null);

  const [isRestoringSession, setIsRestoringSession] =
    useState(true);

  const [isLoggingIn, setIsLoggingIn] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [sessionMessage, setSessionMessage] =
    useState('');

  const [restoreError, setRestoreError] =
    useState('');

  const [logoutError, setLogoutError] =
    useState('');

  // ========================================
  // SESSION LIFECYCLE REFERENCES
  // ========================================

  const operationRef = useRef(0);
  const sessionRef = useRef(0);
  const busyRef = useRef(false);
  const restoringRef = useRef(true);

  const userRef = useRef(null);
  const expiryRef = useRef(null);
  const bindingRef = useRef(null);
  const pendingLogoutRef = useRef(null);
  const refreshRef = useRef(null);

  // ========================================
  // CLEAR LOCAL SESSION
  // ========================================

  const clearSession = useCallback(
    (message = '') => {
      operationRef.current += 1;
      sessionRef.current += 1;

      busyRef.current = false;
      restoringRef.current = false;

      userRef.current = null;
      expiryRef.current = null;
      bindingRef.current = null;
      pendingLogoutRef.current = null;
      refreshRef.current = null;

      // Clear frontend authentication state.
      clearAccessToken();

      removePendingLogout();

      setUser(null);
      setExpiresAt(null);

      setIsRestoringSession(false);
      setIsLoggingIn(false);
      setIsLoggingOut(false);

      setRestoreError('');
      setLogoutError('');
      setSessionMessage(message);
    },
    []
  );

  // ========================================
  // ACTIVATE AUTHENTICATED SESSION
  // ========================================

  const establishSession = useCallback(
    (result) => {
      const authenticatedUser =
        result?.user;

      const binding =
        result?.sessionBinding;

      const expiration = new Date(
        result?.expiresAt
      ).getTime();

      if (
        !isValidUser(authenticatedUser) ||
        !isValidSessionBinding(binding) ||
        !Number.isFinite(expiration) ||
        expiration <= Date.now()
      ) {
        throw new Error(
          'Invalid authentication response.'
        );
      }

      sessionRef.current += 1;
      refreshRef.current = null;

      // Bind frontend API requests to
      // the authenticated backend session.
      activateSession(binding);

      userRef.current = authenticatedUser;
      expiryRef.current = expiration;
      bindingRef.current = binding;
      pendingLogoutRef.current = null;

      removePendingLogout();

      setUser(authenticatedUser);

      setExpiresAt(
        new Date(expiration).toISOString()
      );

      setSessionMessage('');
      setRestoreError('');
      setLogoutError('');
      setIsLoggingOut(false);

      return authenticatedUser;
    },
    []
  );

  // ========================================
  // HANDLE UNAUTHORIZED API RESPONSES
  // ========================================

  useEffect(() => {
    const unsubscribe = setUnauthorizedHandler(
      (message) => {
        clearSession(
          message || SESSION_EXPIRED_MESSAGE
        );
      }
    );

    return unsubscribe;
  }, [clearSession]);

  // ========================================
  // COMPLETE SERVER-SIDE LOGOUT
  // ========================================

  const completeLogout = useCallback(
    async (binding) => {
      if (
        busyRef.current ||
        !isValidSessionBinding(binding)
      ) {
        return;
      }

      busyRef.current = true;
      restoringRef.current = false;

      const operation =
        ++operationRef.current;

      pendingLogoutRef.current = binding;
      refreshRef.current = null;

      setIsRestoringSession(false);
      setIsLoggingIn(false);
      setIsLoggingOut(true);

      setRestoreError('');
      setLogoutError('');

      try {
        // Preserve logout intent across refresh.
        savePendingLogout(binding);

        // Activate only the exact session
        // that the user intended to revoke.
        activateSession(binding);

        await authApi.logout();

        if (
          operation === operationRef.current
        ) {
          clearSession(
            'You have been signed out successfully.'
          );
        }

      } catch (error) {
        if (
          operation !== operationRef.current
        ) {
          return;
        }

        const parsed = parseError(error);

        if (parsed.status === 401) {
          clearSession(
            'Your session has ended or changed. Please sign in again.'
          );

        } else {
          // Do not allow protected API requests
          // while logout remains incomplete.
          clearAccessToken();

          setLogoutError(
            'Sign-out could not be confirmed. Please retry. ' +
            (parsed.message || '')
          );
        }

      } finally {
        if (
          operation === operationRef.current
        ) {
          busyRef.current = false;
        }
      }
    },
    [clearSession]
  );

  // ========================================
  // RESTORE EXISTING BROWSER SESSION
  // ========================================

  const restoreSession = useCallback(
    async () => {
      if (
        busyRef.current ||
        userRef.current
      ) {
        return null;
      }

      const operation =
        ++operationRef.current;

      restoringRef.current = true;

      setIsRestoringSession(true);
      setRestoreError('');

      try {
        // Resume an interrupted logout instead
        // of reopening the protected dashboard.
        const pendingBinding =
          pendingLogoutRef.current ||
          readPendingLogout();

        if (pendingBinding) {
          pendingLogoutRef.current =
            pendingBinding;

          restoringRef.current = false;

          setIsRestoringSession(false);

          await completeLogout(
            pendingBinding
          );

          return null;
        }

        const result =
          await authApi.restore();

        // Ignore outdated restoration requests.
        if (
          operation !== operationRef.current
        ) {
          return null;
        }

        return establishSession(result);

      } catch (error) {
        if (
          operation !== operationRef.current
        ) {
          return null;
        }

        const parsed = parseError(error);

        if (parsed.status === 401) {
          clearSession();

        } else {
          // Block protected pages when session
          // verification cannot be completed.
          clearAccessToken();

          userRef.current = null;
          expiryRef.current = null;
          bindingRef.current = null;

          setUser(null);
          setExpiresAt(null);

          setRestoreError(
            parsed.message ||
            'Unable to verify your session. Please retry.'
          );
        }

        return null;

      } finally {
        if (
          operation === operationRef.current
        ) {
          restoringRef.current = false;

          setIsRestoringSession(false);
        }
      }
    },
    [
      clearSession,
      establishSession,
      completeLogout,
    ]
  );

  // Restore the session when the app starts.
  useEffect(() => {
    restoreSession();

    return () => {
      // Invalidate outdated requests, including
      // React StrictMode development requests.
      operationRef.current += 1;

      busyRef.current = false;
    };
  }, [restoreSession]);

  // ========================================
  // AUTOMATIC SESSION EXPIRATION
  // ========================================

  const hasSession = Boolean(user);

  useEffect(() => {
    if (!hasSession || !expiresAt) {
      return undefined;
    }

    const session = sessionRef.current;

    const expiryTime =
      new Date(expiresAt).getTime();

    let active = true;
    let timer;

    const checkExpiration = () => {
      if (
        !active ||
        session !== sessionRef.current ||
        !userRef.current ||
        expiryRef.current !== expiryTime
      ) {
        return;
      }

      window.clearTimeout(timer);

      const remaining =
        expiryTime - Date.now();

      if (
        !Number.isFinite(remaining) ||
        remaining <= 0
      ) {
        clearSession(
          SESSION_EXPIRED_MESSAGE
        );

        return;
      }

      // Reschedule if the timer fires early.
      timer = window.setTimeout(
        checkExpiration,
        remaining
      );
    };

    checkExpiration();

    window.addEventListener(
      'focus',
      checkExpiration
    );

    document.addEventListener(
      'visibilitychange',
      checkExpiration
    );

    return () => {
      active = false;

      window.clearTimeout(timer);

      window.removeEventListener(
        'focus',
        checkExpiration
      );

      document.removeEventListener(
        'visibilitychange',
        checkExpiration
      );
    };
  }, [
    hasSession,
    expiresAt,
    clearSession,
  ]);

  // ========================================
  // LOGIN
  // ========================================

  const login = useCallback(
    async (email, password) => {
      if (
        busyRef.current ||
        restoringRef.current ||
        userRef.current ||
        pendingLogoutRef.current
      ) {
        throw new Error(
          'An authentication operation is already active.'
        );
      }

      if (
        typeof email !== 'string' ||
        typeof password !== 'string'
      ) {
        throw new Error(
          'Email and password are required.'
        );
      }

      const normalizedEmail =
        email.trim().toLowerCase();

      if (
        !normalizedEmail ||
        normalizedEmail.length > 128 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          normalizedEmail
        )
      ) {
        throw new Error(
          'Please enter a valid email address.'
        );
      }

      if (
        !password.trim() ||
        new TextEncoder().encode(password).length > 72
      ) {
        throw new Error(
          'Please enter a valid password.'
        );
      }

      busyRef.current = true;

      const operation =
        ++operationRef.current;

      let loginAccepted = false;

      setIsLoggingIn(true);
      setSessionMessage('');
      setRestoreError('');

      try {
        const result = await authApi.login(
          normalizedEmail,
          password
        );

        loginAccepted = true;

        if (
          operation !== operationRef.current
        ) {
          throw new Error(
            'Authentication operation cancelled.'
          );
        }

        if (
          !isValidUser(result?.user) ||
          !isValidSessionBinding(
            result?.sessionBinding
          )
        ) {
          throw new Error(
            'Invalid login response.'
          );
        }

        // Confirm that the browser accepted
        // the HttpOnly authentication cookie.
        const confirmedSession =
          await authApi.restore();

        if (
          operation !== operationRef.current
        ) {
          throw new Error(
            'Authentication operation cancelled.'
          );
        }

        // Verify the same account, expiration
        // and exact session identifier.
        if (
          !isValidUser(confirmedSession?.user) ||
          !isValidSessionBinding(
            confirmedSession?.sessionBinding
          ) ||
          result.user._id !==
            confirmedSession.user._id ||
          result.sessionBinding !==
            confirmedSession.sessionBinding ||
          new Date(result.expiresAt).getTime() !==
            new Date(
              confirmedSession.expiresAt
            ).getTime()
        ) {
          throw new Error(
            'Unable to confirm the browser session. The session may have changed in another tab.'
          );
        }

        return establishSession(
          confirmedSession
        );

      } catch (error) {
        const parsed = parseError(error);

        if (
          operation === operationRef.current
        ) {
          clearSession();

          // A successful login response may have
          // already installed an HttpOnly cookie.
          // Do not assume that cookie is invalid.
          if (loginAccepted) {
            setRestoreError(
              'Login could not be confirmed. Retry session verification before continuing.'
            );
          }
        }

        throw parsed;

      } finally {
        if (
          operation === operationRef.current
        ) {
          busyRef.current = false;

          setIsLoggingIn(false);
        }
      }
    },
    [clearSession, establishSession]
  );

  // ========================================
  // LOGOUT
  // ========================================

  const logout = useCallback(async () => {
    if (busyRef.current) {
      return;
    }

    const binding =
      pendingLogoutRef.current ||
      bindingRef.current;

    if (!isValidSessionBinding(binding)) {
      return;
    }

    await completeLogout(binding);
  }, [completeLogout]);

  // ========================================
  // REFRESH CURRENT USER AND ROLE
  // ========================================

  const refreshUser = useCallback(async () => {
    if (
      !userRef.current ||
      busyRef.current ||
      restoringRef.current ||
      pendingLogoutRef.current ||
      isLoggingOut
    ) {
      return null;
    }

    if (
      !Number.isFinite(expiryRef.current) ||
      Date.now() >= expiryRef.current
    ) {
      clearSession(
        SESSION_EXPIRED_MESSAGE
      );

      return null;
    }

    const operation =
      operationRef.current;

    const session =
      sessionRef.current;

    const binding =
      bindingRef.current;

    const existingRefresh =
      refreshRef.current;

    if (
      existingRefresh &&
      existingRefresh.operation === operation &&
      existingRefresh.session === session
    ) {
      return existingRefresh.promise;
    }

    const request = {
      operation,
      session,
      promise: null,
    };

    const isCurrentSession = () =>
      operation === operationRef.current &&
      session === sessionRef.current &&
      binding === bindingRef.current &&
      Boolean(userRef.current) &&
      !pendingLogoutRef.current &&
      !busyRef.current;

    refreshRef.current = request;

    request.promise = Promise.resolve().then(
      async () => {
        try {
          if (!isCurrentSession()) {
            return null;
          }

          const currentUser =
            await authApi.me();

          if (!isCurrentSession()) {
            return null;
          }

          if (
            !Number.isFinite(expiryRef.current) ||
            Date.now() >= expiryRef.current
          ) {
            clearSession(
              SESSION_EXPIRED_MESSAGE
            );

            return null;
          }

          if (
            !isValidUser(currentUser) ||
            currentUser._id !== userRef.current._id
          ) {
            clearSession(
              'Your account access has changed. Please sign in again.'
            );

            return null;
          }

          // Refresh current role permissions.
          userRef.current = currentUser;

          setUser(currentUser);

          return currentUser;

        } catch (error) {
          if (!isCurrentSession()) {
            return null;
          }

          const parsed = parseError(error);

          if (parsed.status === 401) {
            clearSession(
              SESSION_EXPIRED_MESSAGE
            );

            return null;
          }

          // Temporary network failures must not
          // automatically destroy a valid session.
          throw parsed;

        } finally {
          if (
            refreshRef.current === request
          ) {
            refreshRef.current = null;
          }
        }
      }
    );

    return request.promise;
  }, [clearSession, isLoggingOut]);

  // ========================================
  // CENTRALIZED ROLE-BASED PERMISSIONS
  // ========================================

  const permissions = useMemo(() => {
    const role = user?.role;

    const active =
      user?.isActive === true &&
      !isLoggingOut &&
      !isRestoringSession;

    const isAdmin =
      role === 'Admin';

    const isEngineer =
      role === 'Engineer';

    const isViewer =
      role === 'Viewer';

    const canWrite =
      active &&
      (isAdmin || isEngineer);

    const canRead =
      active &&
      (isAdmin || isEngineer || isViewer);

    const canManage =
      active && isAdmin;

    return {
      isAdmin,
      isEngineer,
      isViewer,

      // Read access for all authenticated roles.
      canViewDashboard: canRead,
      canViewIncidents: canRead,
      canViewServices: canRead,
      canViewPostmortems: canRead,

      // Incident management.
      canCreateIncident: canWrite,
      canUpdateIncident: canWrite,
      canDeleteIncident: canManage,

      // Ordinary timeline entries.
      canAddTimeline: canWrite,
      canEditTimeline: canWrite,
      canDeleteTimeline: canWrite,

      // Administrator-only service management.
      canCreateService: canManage,
      canUpdateService: canManage,
      canDeleteService: canManage,

      // Postmortem management.
      canCreatePostmortem: canWrite,
      canUpdatePostmortem: canWrite,
      canDeletePostmortem: canManage,
    };
  }, [
    user?.role,
    user?.isActive,
    isLoggingOut,
    isRestoringSession,
  ]);

  // ========================================
  // CLEAR SESSION NOTIFICATION
  // ========================================

  const clearSessionMessage =
    useCallback(() => {
      setSessionMessage('');
    }, []);

  // ========================================
  // AUTHENTICATION CONTEXT VALUE
  // ========================================

  const value = useMemo(
    () => ({
      user,

      role: user?.role || null,

      isAuthenticated: Boolean(user),

      isRestoringSession,
      isLoggingIn,
      isLoggingOut,

      expiresAt,
      sessionMessage,
      restoreError,
      logoutError,

      permissions,

      login,
      logout,
      refreshUser,
      restoreSession,
      clearSessionMessage,
    }),
    [
      user,
      isRestoringSession,
      isLoggingIn,
      isLoggingOut,
      expiresAt,
      sessionMessage,
      restoreError,
      logoutError,
      permissions,
      login,
      logout,
      refreshUser,
      restoreSession,
      clearSessionMessage,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ========================================
// AUTHENTICATION HOOK
// ========================================

export function useAuth() {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}
