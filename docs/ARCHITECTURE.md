
# Incidexa — System Architecture

## 1. Architecture Overview

Incidexa is a full-stack Incident Management & Postmortem Platform built using the MERN stack.

- Developer: Diksha Waghmare
- Assessment: Software Developer Intern
- Organization: Frigga Cloud Labs
- Release: V2
- Last Updated: 26 December 2026

### High-Level Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[Same-Origin API Proxy]
    D --> E[Express REST API]
    E --> F[Security and Request Validation]
    F --> G[Authentication and Authorization]
    G --> H[Controllers]
    H --> I[Mongoose Models]
    I --> J[(MongoDB)]
```

The frontend never connects directly to MongoDB.

All application records are accessed through the Express REST API.

Protected application endpoints require authentication and appropriate role permissions. Login and health endpoints remain publicly accessible.

---

## 2. Technology Stack

| Technology | Responsibility |
|---|---|
| React | Frontend application |
| React Router | Client-side navigation |
| Vite | Development server and production build |
| Axios | HTTP API communication |
| Recharts | Dashboard charts |
| CSS | Responsive design and themes |
| Node.js | Backend runtime |
| Express.js | REST API framework |
| MongoDB | Database |
| Mongoose | Database schemas and operations |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication |
| Jest | Automated testing |
| Supertest | API integration testing |
| mongodb-memory-server | Temporary test database |
| GitHub | Source control |
| Vercel | Frontend hosting |
| Render | Backend hosting |
| MongoDB Atlas | Hosted database |

---

## 3. Folder Responsibilities

### Backend

| Folder or File | Responsibility |
|---|---|
| server/app.js | Express application configuration |
| server/server.js | Database connection and server startup |
| server/config/ | Database and authentication configuration |
| server/routes/ | API endpoint definitions |
| server/controllers/ | Application business logic |
| server/models/ | Mongoose schemas and validation |
| server/middleware/ | Authentication, authorization, validation and error handling |
| server/utils/ | Statistics, MTTR, token and cookie utilities |
| server/scripts/ | Controlled account provisioning |
| server/tests/api/ | API integration tests |
| server/tests/unit/ | Unit tests |
| server/tests/helpers/ | Testing utilities |
| server/seed.js | Fictional demonstration data |

### Frontend

| Folder or File | Responsibility |
|---|---|
| client/src/App.jsx | Application routes |
| client/src/main.jsx | Application initialization |
| client/src/pages/ | Application screens |
| client/src/components/ | Reusable components |
| client/src/components/ui/ | Small reusable UI elements |
| client/src/context/ | Authentication, theme and toast state |
| client/src/hooks/ | Reusable React hooks |
| client/src/services/api.js | Centralized API communication |
| client/src/styles/ | Layout, themes and component styling |
| client/vite.config.js | Development server and API proxy |
| client/vercel.json | Production rewrites and SPA routing |

---

## 4. Frontend Architecture

### Application Screens

- Login
- Dashboard
- Incidents
- Incident Detail
- Services
- Service Detail
- Postmortems
- Postmortem Editor and Report
- Not Found

### Shared State

React Context manages shared application state:

- AuthContext: authentication, sessions and permissions.
- Theme context: light and dark themes.
- Toast context: application notifications.

### Protected Routes

```mermaid
flowchart TD
    A[Application Route] --> B{Public Login Route?}
    B -->|Yes| C[Login Page]
    B -->|No| D[ProtectedRoute]
    D --> E{Valid Session?}
    E -->|No| C
    E -->|Yes| F[Application Layout]
    F --> G[Dashboard]
    F --> H[Incidents]
    F --> I[Services]
    F --> J[Postmortems]
```

Session restoration and recovery states are handled before protected content is displayed.

Frontend permissions control available interface actions.

Backend authorization remains the authoritative security mechanism.

---

## 5. Backend Architecture

The backend follows a layered request-processing architecture.

### Request Lifecycle

1. Receive HTTP request.
2. Apply security headers and CORS configuration.
3. Parse the request body.
4. Verify relevant browser requests.
5. Match the API route.
6. Authenticate protected requests.
7. Check role permissions.
8. Validate resource identifiers and request data.
9. Execute controller business logic.
10. Perform MongoDB operations.
11. Return a structured JSON response.

### Centralized Error Handling

Controllers use asyncHandler and centralized error-handling middleware.

The backend handles:

- Invalid input.
- Invalid MongoDB ObjectIds.
- Missing resources.
- Duplicate records.
- Invalid authentication.
- Forbidden operations.
- Oversized JSON requests.
- Login rate limits.
- Unexpected server errors.

Unexpected internal errors return generic messages rather than sensitive server details.

---

## 6. Database Architecture

Incidexa uses six principal MongoDB models.

### 6.1 Service

Stores monitored service information.

| Field | Description |
|---|---|
| name | Unique service name |
| description | Service description |
| owner | Responsible person or team |
| healthStatus | Operational, Degraded or Outage |
| isDemo | Demonstration record indicator |
| createdAt | Creation timestamp |
| updatedAt | Modification timestamp |

### 6.2 Incident

Stores incident management records.

| Field | Description |
|---|---|
| title | Incident title |
| description | Incident description |
| severity | Critical, High, Medium or Low |
| status | Open, Investigating or Resolved |
| services | References to affected services |
| assignee | Assigned person or team |
| rootCause | Root-cause documentation |
| timeline | Embedded timeline entries |
| resolvedAt | Resolution timestamp |
| isDemo | Demonstration record indicator |
| createdAt | Creation timestamp |
| updatedAt | Modification timestamp |

### Timeline Subdocument

| Field | Description |
|---|---|
| _id | Timeline entry identifier |
| message | Timeline message |
| status | Associated incident status |
| createdAt | Entry creation timestamp |
| isSystem | Protected entry indicator |
| editedAt | Last edit timestamp |

Ordinary timeline notes can be edited and deleted by authorized users.

Automatic, status-changing and unclassified legacy entries are protected.

### 6.3 Postmortem

Stores structured incident analysis.

| Field | Description |
|---|---|
| incident | Reference to associated incident |
| status | Draft, In Review or Published |
| summary | Incident summary |
| impact | Impact analysis |
| rootCause | Root-cause analysis |
| contributingFactors | Contributing conditions |
| whatWentWell | Positive response observations |
| whatWentWrong | Problems encountered |
| lessonsLearned | Lessons from the incident |
| actionItems | Corrective and preventive actions |
| isDemo | Demonstration record indicator |
| createdAt | Creation timestamp |
| updatedAt | Modification timestamp |

### Action Item Subdocument

- description
- type: Corrective or Preventive
- owner
- dueDate
- done

Each incident can have one postmortem.

The postmortem reads the associated incident timeline rather than storing duplicate timeline data.

### 6.4 User

Stores account identity and permissions.

| Field | Description |
|---|---|
| name | User display name |
| email | Unique normalized email |
| passwordHash | bcrypt password hash |
| role | Admin, Engineer or Viewer |
| isActive | Account availability |
| createdAt | Creation timestamp |
| updatedAt | Modification timestamp |

Plaintext passwords are not stored in MongoDB.

Password hashes are excluded from ordinary user responses.

### 6.5 Session

Stores server-side authentication sessions.

| Field | Description |
|---|---|
| userId | Reference to authenticated user |
| tokenHash | SHA-256 hash of access token |
| expiresAt | Session expiration |
| revokedAt | Session revocation timestamp |

Expired sessions are eligible for automatic MongoDB TTL cleanup.

Authentication explicitly verifies expiration and revocation.

### 6.6 LoginAttempt

Stores login rate-limiting records.

| Field | Description |
|---|---|
| key | Protected rate-limit identifier |
| scope | Email or IP scope |
| attempts | Recorded attempt count |
| windowStartedAt | Rate-limit window start |
| expiresAt | Record expiration |

Expired rate-limit records are eligible for automatic TTL cleanup.

---

## 7. Database Relationships

```mermaid
erDiagram
    SERVICE }o--o{ INCIDENT : affected_by
    INCIDENT ||--o| POSTMORTEM : has
    INCIDENT ||--o{ TIMELINE_ENTRY : contains
    POSTMORTEM ||--o{ ACTION_ITEM : contains
    USER ||--o{ SESSION : owns
```

Timeline entries and action items are embedded subdocuments.

LoginAttempt records are independent rate-limiting records.

Incident assignees and service owners are currently text fields rather than references to User accounts.

---

## 8. Authentication Architecture

### Login Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant A as Express API
    participant D as MongoDB

    U->>F: Enter email and password
    F->>A: POST /api/auth/login
    A->>D: Check login attempt limits
    A->>D: Retrieve user account
    A->>A: Verify password hash
    A->>A: Generate signed JWT
    A->>D: Store hashed session token
    A-->>F: HttpOnly cookie and user metadata
    F->>A: Confirm authenticated session
    A-->>F: Verified user and session binding
    F-->>U: Display dashboard
```

### Authentication Configuration

| Setting | Value |
|---|---|
| Token format | JWT |
| Signing algorithm | HS256 |
| Password hashing | bcrypt |
| bcrypt cost factor | 12 |
| Minimum password length | 12 characters |
| Maximum password size | 72 UTF-8 bytes |
| Session lifetime | 15 minutes |
| Cookie name | incidexa_session |
| Cookie path | /api |
| HttpOnly | Enabled |
| SameSite | Strict |
| Secure | Enabled in production |
| JWT secret | Private environment variable |

### Protected Request Verification

Protected requests verify:

- JWT signature and expiration.
- Expected issuer and audience.
- Corresponding database session.
- Session expiration and revocation.
- Current user account availability.
- Browser session binding where applicable.
- Required role permissions.

Current roles are retrieved from MongoDB rather than trusting client-provided role information.

### Session Restoration

AuthContext restores valid browser sessions after page refresh.

Invalid, expired or revoked sessions are rejected.

Authentication tokens are not stored in localStorage or sessionStorage.

### Logout

Logout revokes the corresponding server-side session and clears the browser session cookie.

A recovery interface handles unsuccessful logout confirmation.

Real-browser verification of failed logout recovery and concurrent session interactions remains pending.

### Direct API Access

Bearer token authentication is supported for direct API clients.

The browser frontend uses HttpOnly cookie authentication.

---

## 9. Role-Based Authorization

Incidexa supports three user roles.

### Admin

Manages incidents, services, postmortems and ordinary timeline notes.

### Engineer

Creates and updates incidents, manages ordinary timeline notes and prepares postmortems.

Cannot delete entire incidents or postmortems and cannot manage services.

### Viewer

Has read-only access to dashboards, incidents, services and available postmortems.

### Permission Matrix

| Operation | Admin | Engineer | Viewer |
|---|---|---|---|
| View dashboard | Yes | Yes | Yes |
| View incidents | Yes | Yes | Yes |
| Create incidents | Yes | Yes | No |
| Update incidents | Yes | Yes | No |
| Delete incidents | Yes | No | No |
| Manage ordinary timeline notes | Yes | Yes | No |
| Modify protected timeline entries | No | No | No |
| View services | Yes | Yes | Yes |
| Manage services | Yes | No | No |
| View postmortems | Yes | Yes | Yes |
| Create and update postmortems | Yes | Yes | No |
| Delete postmortems | Yes | No | No |

Protected timeline entries cannot be individually edited or deleted by any role.

An administrator can delete an entire incident through the authorized incident deletion workflow.

### Authorization Enforcement

```mermaid
flowchart TD
    A[Protected API Request] --> B{Valid Authentication?}
    B -->|No| C[HTTP 401]
    B -->|Yes| D{Role Permitted?}
    D -->|No| E[HTTP 403]
    D -->|Yes| F[Validate Request]
    F --> G[Execute Controller]
    G --> H[Return Response]
```

Frontend permission checks improve usability.

Backend middleware enforces actual access restrictions.

---

## 10. Incident and Timeline Architecture

### Incident Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> Investigating
    Open --> Resolved
    Investigating --> Resolved
    Investigating --> Open
    Resolved --> Open
    Resolved --> Investigating
```

Incident status changes are recorded in the timeline.

Moving an incident to Resolved sets resolvedAt.

Reopening an incident clears resolvedAt.

### Timeline Editing and Deletion

Authorized Admin and Engineer users can:

- Add ordinary notes.
- Edit ordinary notes.
- Delete ordinary notes.

System-generated and status-changing entries are protected.

Edited notes retain their original creation timestamp and receive an edited timestamp.

---

## 11. Incident Pagination Architecture

The incident listing uses server-side pagination.

```mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant A as Express API
    participant D as MongoDB

    U->>F: Change page or filter
    F->>A: GET /api/incidents
    A->>A: Validate query parameters
    A->>D: Count matching records
    A->>D: Retrieve sorted page
    D-->>A: Matching records
    A-->>F: Records and pagination metadata
    F-->>U: Render incident list
```

### Supported Query Parameters

- page
- limit
- search
- severity
- status
- service
- sort

### Pagination Rules

- Page numbers must be positive integers.
- Supported page sizes are 10, 20 and 50.
- Maximum pagination offset is 10,000.
- Search input is escaped before regular-expression filtering.
- Sorting uses supported options and a deterministic identifier tie-breaker.

### API Response Metadata

- success
- count
- total
- page
- limit
- totalPages
- data

Search, filtering and pagination state are represented in the URL.

The frontend corrects invalid final pages after record deletion.

---

## 12. Dashboard and Analytics

Dashboard statistics are retrieved through:

```text
GET /api/stats?days=7&tzOffset=-330
```

The dashboard displays:

- Total incidents.
- Incident status distribution.
- Incident severity distribution.
- Critical incidents.
- Service health.
- Incident trends.
- Mean Time to Resolve.
- Recent incidents and activity.

Statistics are calculated from stored application records.

### Mean Time to Resolve

MTTR is calculated as the average difference between resolvedAt and createdAt for applicable resolved incidents.

### Time Zone Handling

The browser sends its time-zone offset to support local date grouping.

Statistics and MTTR calculations use reusable functions that can be independently unit tested.

---

## 13. Postmortem Architecture

```mermaid
flowchart LR
    A[Incident] --> B[Draft]
    B --> C[Root-Cause Analysis]
    C --> D[Corrective and Preventive Actions]
    D --> E[In Review]
    E --> F[Published]
    F --> G[View or Export]
```

The diagram represents the intended reporting workflow rather than a mandatory one-way status transition rule.

Postmortems can be prepared before incident resolution.

### Principal Features

- One postmortem per incident.
- Root-cause and impact analysis.
- Contributing factors.
- Lessons learned.
- Corrective and preventive actions.
- Action owners and due dates.
- Completion tracking.
- Incident timeline reuse.
- Role-controlled editing.
- Markdown export.
- Browser Print / Save as PDF.

---

## 14. Security Architecture

| Security Control | Purpose |
|---|---|
| bcrypt password hashing | Protect stored passwords |
| Signed JWT | Verify token integrity |
| HttpOnly cookies | Reduce direct JavaScript access to tokens |
| SameSite=Strict | Restrict cross-site cookie usage |
| Secure cookies | Restrict production cookies to HTTPS |
| Hashed session tokens | Avoid storing raw tokens in MongoDB |
| Session expiration | Limit authentication lifetime |
| Session revocation | Invalidate logged-out sessions |
| Session binding | Reject stale browser account contexts |
| Browser request verification | Validate relevant browser requests |
| Backend RBAC | Restrict unauthorized operations |
| Login rate limiting | Limit repeated login attempts |
| CORS allowlist | Restrict permitted browser origins |
| Security headers | Apply HTTP security controls |
| Request body limit | Restrict oversized JSON requests |
| Input validation | Reject invalid data |
| Private environment variables | Protect application credentials |

### Login Rate Limiting

| Setting | Value |
|---|---|
| Email attempt limit | 5 |
| IP attempt limit | 30 |
| Window | 5 minutes |
| Storage | MongoDB |
| Rejection response | HTTP 429 |

Rate-limit identifiers are protected using keyed hashing.

Both successful and unsuccessful login attempts are counted.

Production IP identification behind the hosting proxy requires verification.

General API rate limiting is not implemented.

---

## 15. Account Provisioning

Public registration is intentionally not implemented.

Accounts are provisioned through:

```text
server/scripts/createUser.js
```

The script requires an explicitly selected database connection and database name.

It prompts for:

- Database confirmation.
- User name.
- Email.
- Role.
- Password.
- Password confirmation.
- Account creation approval.

Passwords are hashed before storage.

The provisioning script has passed syntax verification.

Production account provisioning remains pending.

Real passwords and database credentials must never be committed to GitHub.

---

## 16. Deployment Architecture

### Local Development

```mermaid
flowchart LR
    A[Browser localhost:5173] --> B[Vite Frontend]
    B --> C[API Proxy]
    C --> D[Express Backend]
    D --> E[(Development MongoDB)]
```

The frontend uses the same-origin /api path.

Vite forwards requests to the backend.

The default backend port is 5000.

API_PROXY_TARGET can configure an alternative local backend target.

### Production Architecture

```mermaid
flowchart LR
    A[User Browser] -->|HTTPS| B[Vercel Frontend]
    B --> C[API Rewrite]
    C -->|HTTPS| D[Render Backend]
    D --> E[(MongoDB Atlas)]
    F[GitHub] --> B
    F --> D
```

### Hosting Platforms

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Source control | GitHub |

### Existing Deployment Links

- Frontend: https://incidexa.vercel.app/
- Backend Health: https://incidexa.onrender.com/api/health
- Repository: https://github.com/diksha9006/Incidexa

### Backend Environment Variables

- NODE_ENV
- MONGO_URI
- CLIENT_URL
- JWT_SECRET

The frontend uses the same-origin /api path.

Vercel forwards API requests to the Render backend.

Production cookie behavior, browser request verification and login rate limiting must be verified after deployment.

The existing deployment links are retained.

The latest V2 deployment remains pending.

---

## 17. Testing Architecture

```mermaid
flowchart LR
    A[Jest] --> B[Supertest]
    B --> C[Express Application]
    C --> D[Controllers and Models]
    D --> E[(Temporary MongoDB)]
    E --> F[Test Assertions]
```

Automated testing uses a temporary MongoDB database by default.

Production data must never be used for destructive test cleanup.

### Final Verified Results

| Metric | Result |
|---|---|
| Automated tests | 346 of 346 passed |
| Test suites | 13 of 13 passed |
| Failed tests | 0 |
| Execution time | 54.49 seconds |
| Frontend production build | Successful |
| Frontend build time | 6.21 seconds |
| Frontend reported dependency vulnerabilities | 0 |
| Backend reported dependency vulnerabilities | 0 |

Verification date: 26 December 2026.

See docs/TESTING.md for detailed coverage and pending verification.

---

## 18. Key Architectural Decisions

- Layered backend separates routes, middleware, controllers and models.
- Centralized error handling provides consistent error responses.
- Shared Axios API client centralizes frontend communication.
- Database-backed role verification prevents reliance on client-provided roles.
- Revocable sessions support server-side logout.
- Protected timeline entries preserve important incident history.
- Server-side pagination limits incident listing response size.
- URL-based filters support refresh and navigation.
- Reusable statistics functions improve testability.
- Time-zone-aware charts support local date grouping.
- Shared CSS design tokens support light and dark themes.
- bcryptjs and jsonwebtoken support authentication.
- Fictional demonstration records use the isDemo indicator.

The seed script is opt-in and restricted to a dedicated preview database.

Demo cleanup requires caution because relationships between records must be considered.

---

## 19. Architectural Limitations

- No public registration.
- No account management interface.
- No password reset.
- No multi-factor authentication.
- No automatic session renewal.
- No general API rate limiting.
- No dedicated audit log collection.
- No automated uptime monitoring.
- No multi-tenant organization isolation.
- Manual service health updates.
- Text-based incident assignees and service owners.
- Bounded offset-based pagination.
- Browser-based PDF export.
- No automated frontend component test suite.
- Pending comprehensive browser session testing.
- Pending production proxy and cookie verification.
- Pending JavaScript bundle optimization.

The application is intended for internship assessment and fictional demonstration purposes rather than unrestricted production use.

---

## 20. Future Enhancements

Potential future improvements include:

- User account administration.
- Reporter and issue-request workflows.
- Automated service monitoring.
- Notification integrations.
- Incident escalation policies.
- Dedicated audit logging.
- CSV export.
- General API rate limiting.
- Improved session renewal.
- Frontend automated testing.
- Browser end-to-end testing.
- Route-based code splitting.

These enhancements are not part of the completed V2 scope.

---

## 21. Branding

The project name and tagline are centralized in:

```text
client/src/constants.js
```

The original Incidexa branding and application identity are preserved.

---

## 22. Conclusion

Incidexa V2 extends the original MERN architecture with three principal enhancements:

1. Server-side incident pagination.
2. Timeline editing and deletion with protected historical entries.
3. Authentication and role-based access control.

The original dashboard, incident management, service management and postmortem workflows have been retained.

The latest local regression suite contains 346 passing tests across 13 test suites.

The frontend production build completed successfully.

Production configuration, account provisioning and final live verification remain pending.

---

**Incidexa — Report. Investigate. Resolve. Learn.**
