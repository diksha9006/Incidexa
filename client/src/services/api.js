import axios from 'axios';

// ========================================
// COOKIE-BASED AUTHENTICATION SESSION
// ========================================

// Authentication tokens remain inside HttpOnly
// cookies managed by the backend.
//
// Never store JWTs in localStorage or sessionStorage.

let activeSession = false;
let activeSessionBinding = null;
let sessionVersion = 0;
let unauthorizedHandler = null;

// Validate the non-secret session identifier.
const SESSION_BINDING_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export const isValidSessionBinding = (binding) =>
  typeof binding === 'string' &&
  SESSION_BINDING_PATTERN.test(binding);

// All backend communication uses the
// same-origin API proxy.
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
});

// ========================================
// AUTHENTICATION SESSION MANAGEMENT
// ========================================

export const activateSession = (binding) => {
  if (!isValidSessionBinding(binding)) {
    throw new Error(
      'Invalid authentication session binding'
    );
  }

  // Invalidate requests from previous sessions.
  sessionVersion += 1;

  activeSessionBinding = binding;
  activeSession = true;
};

export const clearAccessToken = () => {
  // Invalidate outstanding authenticated requests.
  sessionVersion += 1;

  activeSession = false;
  activeSessionBinding = null;
};

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler =
    typeof handler === 'function'
      ? handler
      : null;

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
};

// ========================================
// SESSION ISOLATION HELPERS
// ========================================

const sessionChangedError = () =>
  new axios.CanceledError(
    'Authentication session changed'
  );

const isStaleRequest = (config) =>
  Boolean(
    config &&
    config._sessionBoundRequest &&
    config._sessionVersion !== sessionVersion
  );

// ========================================
// REQUEST INTERCEPTOR
// ========================================

api.interceptors.request.use(
  (config) => {
    config.headers = axios.AxiosHeaders.from(
      config.headers || {}
    );

    // Capture the session at request creation.
    config._sessionVersion = sessionVersion;

    config._authenticatedRequest = false;

    const method =
      config.method?.toLowerCase();

    const isLoginRequest =
      config.url === '/auth/login' &&
      method === 'post';

    const isHealthRequest =
      config.url === '/health' &&
      method === 'get';

    const isRestoreRequest =
      config.url === '/auth/me' &&
      method === 'get' &&
      config._restoreSession === true;

    const isPublicRequest =
      isLoginRequest ||
      isHealthRequest ||
      isRestoreRequest;

    // Health checks are independent of sessions.
    config._sessionBoundRequest =
      !isHealthRequest;

    // Remove inherited authentication headers.
    config.headers.delete('Authorization');
    config.headers.delete('X-Incidexa-Session');
    config.headers.delete('X-Incidexa-Restore');
    config.headers.delete('X-Session-Mode');
    config.headers.delete('X-Incidexa-Request');

    // Prevent accidental external API requests.
    if (
      typeof config.url !== 'string' ||
      !config.url.startsWith('/') ||
      config.url.startsWith('//') ||
      config.url.includes('\\')
    ) {
      throw new Error(
        'Invalid API endpoint'
      );
    }

    // Enforce the same-origin API endpoint.
    config.baseURL = '/api';

    config.withCredentials = true;

    // Request cookie-based browser authentication.
    if (!isHealthRequest) {
      config.headers.set(
        'X-Session-Mode',
        'cookie'
      );

      // Required by backend CSRF protection.
      config.headers.set(
        'X-Incidexa-Request',
        '1'
      );
    }

    // Dedicated session restoration request.
    if (isRestoreRequest) {
      if (activeSession) {
        throw new axios.CanceledError(
          'An authentication session is already active'
        );
      }

      config.headers.set(
        'X-Incidexa-Restore',
        '1'
      );

      return config;
    }

    // Login and health checks can run
    // before session activation.
    if (isPublicRequest) {
      return config;
    }

    // Do not send protected requests unless
    // a valid authenticated session is active.
    if (
      !activeSession ||
      !isValidSessionBinding(
        activeSessionBinding
      )
    ) {
      throw new axios.CanceledError(
        'No active authentication session'
      );
    }

    config._authenticatedRequest = true;

    // Bind this request to the session
    // established in the current browser tab.
    config.headers.set(
      'X-Incidexa-Session',
      activeSessionBinding
    );

    // The browser automatically attaches
    // the HttpOnly authentication cookie.

    return config;
  },

  // Synchronous interceptors must throw errors.
  (error) => {
    throw error;
  },

  {
    synchronous: true,
  }
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

api.interceptors.response.use(
  (response) => {
    // Reject successful responses from old sessions.
    if (isStaleRequest(response.config)) {
      throw sessionChangedError();
    }

    return response;
  },

  (error) => {
    const config = error?.config;

    // Ignore errors from previous sessions.
    if (isStaleRequest(config)) {
      return Promise.reject(
        sessionChangedError()
      );
    }

    const isUnauthorized =
      error?.response?.status === 401;

    const isCurrentSession =
      config?._sessionVersion === sessionVersion;

    // Login and initial session restoration
    // failures must not expire another session.
    if (
      isUnauthorized &&
      config?._authenticatedRequest &&
      isCurrentSession
    ) {
      clearAccessToken();

      if (unauthorizedHandler) {
        unauthorizedHandler(
          'Your session has expired or changed. Please sign in again.'
        );
      }
    }

    return Promise.reject(error);
  }
);

// ========================================
// ERROR HANDLING
// ========================================

export const parseError = (err) => {
  // Avoid parsing an already parsed error.
  if (err && err.isParsed) {
    return err;
  }

  // Cancelled requests are not server failures.
  if (axios.isCancel(err)) {
    return {
      isParsed: true,
      message: 'Request cancelled',
      errors: [],
      cancelled: true,
    };
  }

  if (err?.response) {
    const status = err.response.status;

    const responseData =
      err.response.data;

    const serverMessage =
      typeof responseData?.message === 'string'
        ? responseData.message
        : '';

    let message =
      serverMessage ||
      `Request failed (${status})`;

    if (status === 401) {
      message =
        serverMessage ||
        'Authentication required. Please sign in again.';
    }

    if (status === 403) {
      message =
        serverMessage ||
        'You do not have permission to perform this action.';
    }

    if (status === 429) {
      message =
        serverMessage ||
        'Too many requests. Please try again later.';
    }

    return {
      isParsed: true,

      message,

      errors: Array.isArray(
        responseData?.errors
      )
        ? responseData.errors
        : [],

      status,

      retryAfter:
        err.response.headers?.['retry-after'] ||
        null,
    };
  }

  // Handle request timeout separately.
  if (
    err?.code === 'ECONNABORTED' ||
    err?.code === 'ETIMEDOUT'
  ) {
    return {
      isParsed: true,

      message:
        'The server is taking longer than expected. Please try again.',

      errors: [],
    };
  }

  // Network errors and unavailable backend.
  if (err?.request) {
    return {
      isParsed: true,

      message:
        'Cannot reach the server. Check that the backend and API proxy are running correctly.',

      errors: [],
    };
  }

  return {
    isParsed: true,

    message:
      typeof err?.message === 'string'
        ? err.message
        : 'Something went wrong',

    errors: [],
  };
};

// ========================================
// RESPONSE HELPERS
// ========================================

// Check session ownership again before
// exposing response data to application pages.
const ensureCurrentResponse = (response) => {
  if (isStaleRequest(response?.config)) {
    throw sessionChangedError();
  }

  return response;
};

// Standard API responses return the data field.
const unwrap = (promise) =>
  promise.then((response) => {
    ensureCurrentResponse(response);

    return response.data.data;
  });

// Paginated responses retain metadata.
const unwrapPage = (promise) =>
  promise.then((response) => {
    ensureCurrentResponse(response);

    return response.data;
  });

// Preserve complete Axios responses for
// endpoints that do not use data wrappers.
const unwrapResponse = (promise) =>
  promise.then(ensureCurrentResponse);

// ========================================
// AUTHENTICATION API
// ========================================

export const authApi = {
  // Login using an HttpOnly session cookie.
  login: (email, password) =>
    unwrap(
      api.post(
        '/auth/login',
        {
          email,
          password,
        },
        {
          // Allow time for Render cold starts.
          timeout: 60000,
        }
      )
    ),

  // Restore an existing browser session
  // after refreshing or reopening the page.
  restore: () =>
    unwrapPage(
      api.get('/auth/me', {
        _restoreSession: true,
        timeout: 60000,
      })
    ).then((response) => ({
      user: response.data,
      expiresAt: response.expiresAt,
      sessionBinding: response.sessionBinding,
    })),

  // Retrieve the current user and role.
  // This request requires an active binding.
  me: () =>
    unwrap(
      api.get('/auth/me')
    ),

  // Revoke the backend session and clear
  // the HttpOnly authentication cookie.
  logout: () =>
    unwrapPage(
      api.post('/auth/logout')
    ),
};

// ========================================
// PUBLIC HEALTH ENDPOINT
// ========================================

export const healthApi = {
  get: () =>
    unwrapPage(
      api.get('/health', {
        timeout: 5000,
      })
    ),
};

// ========================================
// DASHBOARD STATISTICS
// ========================================

export const statsApi = {
  get: (days = 7) =>
    unwrap(
      api.get('/stats', {
        params: {
          days,

          tzOffset:
            new Date().getTimezoneOffset(),
        },
      })
    ),
};

// ========================================
// SERVICE MANAGEMENT
// ========================================

export const serviceApi = {
  list: () =>
    unwrap(
      api.get('/services')
    ),

  get: (id) =>
    unwrap(
      api.get(`/services/${id}`)
    ),

  create: (body) =>
    unwrap(
      api.post('/services', body)
    ),

  update: (id, body) =>
    unwrap(
      api.put(`/services/${id}`, body)
    ),

  remove: (id) =>
    unwrapResponse(
      api.delete(`/services/${id}`)
    ),
};

// ========================================
// SERVER-SIDE PAGINATION
// ========================================

// Fetch matching incidents in batches of 50.
// Used by Postmortems and Service Detail.
const fetchAllIncidents = async (params = {}) => {
  const limit = 50;

  const maxOffset = 10000;

  const incidents = [];

  const seen = new Set();

  // A multi-page operation must belong to
  // one authenticated session only.
  const initialSessionVersion =
    sessionVersion;

  if (!activeSession) {
    throw new axios.CanceledError(
      'No active authentication session'
    );
  }

  const assertCurrentSession = () => {
    if (
      initialSessionVersion !== sessionVersion ||
      !activeSession
    ) {
      throw sessionChangedError();
    }
  };

  let page = 1;

  while (true) {
    assertCurrentSession();

    const response = await unwrapPage(
      api.get('/incidents', {
        params: {
          ...params,
          page,
          limit,
        },
      })
    );

    // Stop pagination if authentication changed
    // while waiting for the backend.
    assertCurrentSession();

    // Validate pagination metadata.
    if (
      !response ||
      !Array.isArray(response.data) ||
      !Number.isSafeInteger(response.totalPages) ||
      response.totalPages < 0 ||
      response.page !== page ||
      response.limit !== limit ||
      response.data.length > limit
    ) {
      throw new Error(
        'Invalid incident pagination response.'
      );
    }

    // Prevent duplicate incidents across pages.
    for (const incident of response.data) {
      if (
        !incident ||
        typeof incident._id !== 'string' ||
        !incident._id
      ) {
        throw new Error(
          'Invalid incident record received.'
        );
      }

      if (!seen.has(incident._id)) {
        seen.add(incident._id);

        incidents.push(incident);
      }
    }

    // Stop after the final available page.
    if (page >= response.totalPages) {
      assertCurrentSession();

      return incidents;
    }

    // Respect the backend pagination offset limit.
    if (page * limit > maxOffset) {
      throw new Error(
        'Too many matching incidents. Refine your filters.'
      );
    }

    page += 1;
  }
};

// ========================================
// INCIDENT MANAGEMENT
// ========================================

export const incidentApi = {
  // Existing array-based method.
  list: (params) =>
    unwrap(
      api.get('/incidents', {
        params,
      })
    ),

  // Fetch all matching incidents.
  listAll: (params = {}) =>
    fetchAllIncidents(params),

  // Server-side pagination.
  listPage: (params = {}) =>
    unwrapPage(
      api.get('/incidents', {
        params: {
          page: 1,
          limit: 10,
          ...params,
        },
      })
    ),

  // Get a single incident.
  get: (id) =>
    unwrap(
      api.get(`/incidents/${id}`)
    ),

  // Create an incident.
  create: (body) =>
    unwrap(
      api.post('/incidents', body)
    ),

  // Update an incident.
  update: (id, body) =>
    unwrap(
      api.put(`/incidents/${id}`, body)
    ),

  // Delete an incident.
  remove: (id) =>
    unwrapResponse(
      api.delete(`/incidents/${id}`)
    ),

  // Add a timeline entry.
  addTimeline: (id, body) =>
    unwrap(
      api.post(
        `/incidents/${id}/timeline`,
        body
      )
    ),

  // Edit an ordinary timeline entry.
  updateTimeline: (
    id,
    entryId,
    message
  ) =>
    unwrap(
      api.patch(
        `/incidents/${id}/timeline/${entryId}`,
        { message }
      )
    ),

  // Delete an ordinary timeline entry.
  deleteTimeline: (id, entryId) =>
    unwrap(
      api.delete(
        `/incidents/${id}/timeline/${entryId}`
      )
    ),
};

// ========================================
// POSTMORTEM MANAGEMENT
// ========================================

export const postmortemApi = {
  list: (params) =>
    unwrap(
      api.get('/postmortems', {
        params,
      })
    ),

  get: (incidentId) =>
    unwrap(
      api.get(
        `/postmortems/incident/${incidentId}`
      )
    ),

  save: (incidentId, body) =>
    unwrap(
      api.put(
        `/postmortems/incident/${incidentId}`,
        body
      )
    ),

  remove: (incidentId) =>
    unwrapResponse(
      api.delete(
        `/postmortems/incident/${incidentId}`
      )
    ),
};
