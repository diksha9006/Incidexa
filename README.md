
# Incidexa — Incident Management & Postmortem Platform

![MERN Stack](https://img.shields.io/badge/Stack-MERN-14b8a6)
![Tests](https://img.shields.io/badge/Tests-346%20Passing-brightgreen)
![Authentication](https://img.shields.io/badge/Auth-JWT%20%26%20HttpOnly-blue)
![RBAC](https://img.shields.io/badge/RBAC-3%20Roles-purple)
![Version](https://img.shields.io/badge/Release-V2-orange)

A full-stack incident management and postmortem platform designed to help engineering and DevOps teams report, investigate, track and resolve incidents, document root causes, and manage corrective and preventive actions.

Developed for the **Software Developer Intern Assessment at Frigga Cloud Labs**.

---

## Project Links

| Resource | Link |
|---|---|
| Live Application | [Incidexa](https://incidexa.vercel.app/) |
| GitHub Repository | [Source Code](https://github.com/diksha9006/Incidexa) |
| Backend Health | [API Health](https://incidexa.onrender.com/api/health) |
| Demonstration Video | [Original Project Demo](https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing) |

> Release status: V2 has passed local backend regression testing and frontend production build verification. Deployment and final live verification are pending.
>
> The existing demonstration video represents the earlier version of the application.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [V2 Enhancements](#v2-enhancements)
- [Authentication and Authorization](#authentication-and-authorization)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Account Provisioning](#account-provisioning)
- [Running the Application](#running-the-application)
- [Demo Dataset](#demo-dataset)
- [API Documentation](#api-documentation)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Security and Validation](#security-and-validation)
- [Screenshots and Demonstration](#screenshots-and-demonstration)
- [Deployment](#deployment)
- [AI Development Experience](#ai-development-experience)
- [Known Limitations](#known-limitations)
- [Future Enhancements](#future-enhancements)
- [Developer](#developer)

---

## Project Overview

Incidexa provides a centralized workspace for managing the complete incident lifecycle, from initial reporting to investigation, resolution and postmortem analysis.

The platform combines:

- Incident lifecycle management.
- Service health monitoring.
- Interactive dashboard analytics.
- Structured incident timelines.
- Root-cause analysis.
- Corrective and preventive action tracking.
- Authentication and role-based access control.
- Responsive light and dark interfaces.

Application records are stored in MongoDB and accessed through a structured Express REST API.

---

## Problem Statement

Engineering teams often manage incidents through scattered messages, spreadsheets and disconnected tools.

This makes it difficult to track incident ownership, investigation progress, service disruptions, resolution time and preventive actions.

Incidexa addresses these challenges by providing a centralized, structured and role-controlled incident management workspace.

### Typical Workflow

1. An authorized user reports an incident.
2. The incident is assigned a severity, owner and affected services.
3. Engineers investigate and record timeline updates.
4. The incident progresses through its lifecycle.
5. Root causes and resolution details are documented.
6. A postmortem is prepared.
7. Corrective and preventive actions are assigned.
8. Stakeholders review reports and dashboard analytics.

---

## Key Features

### Dashboard and Analytics

- Total, open, investigating and resolved incident statistics.
- Critical incident monitoring.
- Mean Time to Resolve (MTTR).
- Incident trends across 7, 14 and 30 days.
- Severity and status distribution charts.
- Service health overview.
- Recent incidents and activity feed.
- Dynamic service disruption indicators.
- API and database connectivity indicators.
- Analytics calculated from stored application data.
- Role-aware quick actions.

### Incident Management

- Create, view, update and delete incidents according to role permissions.
- Severity levels: Critical, High, Medium and Low.
- Lifecycle states: Open, Investigating and Resolved.
- Incident ownership and assignment.
- Association with affected services.
- Server-side pagination.
- Search, filtering and sorting.
- Timestamped incident timelines.
- Editing and deletion of ordinary timeline notes.
- Protected automatic and status-changing timeline entries.
- Root-cause documentation.
- Resolution duration calculation.

### Service Management

- Role-controlled service creation, editing and deletion.
- Service ownership and descriptions.
- Health states: Operational, Degraded and Outage.
- Linked incident tracking.
- Active and total incident counts.
- Service search and health filtering.

### Postmortem Management

- Structured incident summary and impact analysis.
- Root-cause documentation.
- Contributing factors.
- What went well and what went wrong.
- Lessons learned.
- Incident timeline integration.
- Corrective and preventive actions.
- Action owners, due dates and completion tracking.
- Draft, In Review and Published workflow.
- Formatted postmortem reports.
- Markdown export.
- Browser-based Print / Save as PDF.

### User Experience

- Modern SaaS-style dashboard.
- Dedicated login interface.
- User profile and role information.
- Light and dark themes.
- Responsive application layout.
- Reusable React components.
- Loading indicators and skeletons.
- Empty states and error messages.
- Toast notifications.
- Confirmation dialogs for destructive actions.
- Permission-aware navigation and action controls.

---

## V2 Enhancements

### 1. Server-Side Incident Pagination

Incident listing supports server-side pagination with page sizes of 10, 20 and 50 records.

Additional improvements include:

- Search and filtering across incident records.
- Severity, status and service filters.
- Deterministic sorting.
- Pagination metadata returned by the API.
- URL-based filter and pagination state.
- Page correction following record deletion.
- Validation of invalid pagination parameters.
- Protection against excessive pagination offsets.
- Responsive pagination controls.

### 2. Timeline Editing and Deletion

Authorized users can edit or delete ordinary incident timeline notes.

The application distinguishes between:

- Ordinary user-created notes.
- Automatic system-generated entries.
- Status-changing timeline entries.
- Legacy entries without explicit classification.

System-generated, status-changing and unclassified legacy entries are protected against individual editing and deletion.

Edited notes include an edited timestamp.

These restrictions are enforced by the backend, not only by frontend controls.

An administrator can still delete an entire incident through the authorized incident deletion workflow.

### 3. Authentication and Role-Based Access Control

V2 introduces:

- Email and password authentication.
- Password hashing using bcrypt.
- Signed JWT access tokens.
- HttpOnly browser session cookies.
- Server-side session records and revocation.
- Session restoration after page refresh.
- Session expiration.
- Login rate limiting.
- Protected frontend routes.
- Backend authentication middleware.
- Backend role-based authorization.
- Permission-aware frontend actions.
- Controlled account provisioning.

---

## Authentication and Authorization

### User Roles

| Permission | Admin | Engineer | Viewer |
|---|---|---|---|
| View dashboard | Yes | Yes | Yes |
| View incidents | Yes | Yes | Yes |
| Create incidents | Yes | Yes | No |
| Update incidents | Yes | Yes | No |
| Delete incidents | Yes | No | No |
| Add ordinary timeline notes | Yes | Yes | No |
| Edit ordinary timeline notes | Yes | Yes | No |
| Delete ordinary timeline notes | Yes | Yes | No |
| Edit protected timeline entries | No | No | No |
| Delete protected timeline entries | No | No | No |
| View services | Yes | Yes | Yes |
| Create services | Yes | No | No |
| Update services | Yes | No | No |
| Delete services | Yes | No | No |
| View postmortems | Yes | Yes | Yes |
| Create or update postmortems | Yes | Yes | No |
| Delete postmortems | Yes | No | No |
| Export available postmortem reports | Yes | Yes | Yes |

### Admin

Administrators manage incidents, services, postmortems and ordinary timeline notes.

### Engineer

Engineers report and investigate incidents, update incident details, manage ordinary timeline notes and prepare postmortems.

Engineers cannot delete entire incidents or postmortems, or modify service records.

### Viewer

Viewers have read-only access to dashboards, incidents, services and postmortem reports.

The Viewer role is intended for internal stakeholders who require visibility without modification permissions.

### Session Management

- Browser authentication uses HttpOnly cookies.
- Cookies use SameSite=Strict.
- Secure cookies are enabled in production.
- Access tokens expire after 15 minutes.
- Session token hashes are stored in MongoDB.
- Logout revokes the corresponding server-side session.
- Protected requests verify the active session and current user role.
- Browser session binding helps reject requests from stale account contexts.
- Authentication tokens are not stored in localStorage or sessionStorage.
- Bearer token authentication is also supported for direct API clients.

There is no public registration or self-service role selection.

Demo accounts are provisioned separately and credentials are shared privately with authorized reviewers.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18.3.1 |
| Routing | React Router DOM 7.18.8 |
| Build Tool | Vite 6.4.6 |
| HTTP Client | Axios 1.7.x |
| Data Visualization | Recharts 2.x |
| Styling | CSS and reusable design tokens |
| Backend | Node.js and Express 4.19.x |
| Database | MongoDB Atlas |
| ODM | Mongoose 9.13.6 |
| Authentication | JSON Web Tokens |
| Password Hashing | bcryptjs |
| Session Management | HttpOnly cookies and MongoDB |
| Environment Configuration | dotenv |
| Cross-Origin Configuration | CORS |
| Testing | Jest and Supertest |
| Test Database | mongodb-memory-server |
| Version Control | Git and GitHub |
| Backend Hosting | Render |
| Frontend Hosting | Vercel |
| AI Development Assistant | Code0 / CodeZero AI IDE |

---

## System Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[Same-Origin API Proxy]
    D --> E[Express REST API]
    E --> F[Security and Request Validation]
    F --> G[Authentication and Authorization]
    G --> H[Routes and Controllers]
    H --> I[Mongoose Models]
    I --> J[(MongoDB)]
    J --> I
    I --> H
    H --> E
    E --> D
    D --> C
    C --> B
```

### Architecture Overview

- React handles navigation, forms, analytics and presentation.
- Axios provides centralized API communication.
- Vite proxies local API requests to the backend.
- Vercel rewrites production API requests to Render.
- Express exposes REST endpoints.
- Authentication middleware verifies user sessions.
- Authorization middleware enforces role permissions.
- Controllers implement application workflows.
- Mongoose provides schemas, validation and database operations.
- MongoDB stores persistent application records.
- Automated tests verify API behavior and business logic.

The frontend does not connect directly to MongoDB.

### Database Models

| Model | Purpose |
|---|---|
| Incident | Incident records, severity, status, services and timelines |
| Service | Service information, ownership and health |
| Postmortem | Root-cause reports and action items |
| User | User identity, password hash, role and account status |
| Session | Hashed session tokens, expiry and revocation |
| LoginAttempt | Login rate-limiting records |

---

## Project Structure

```text
Incidexa/
|
|-- README.md
|-- package.json
|-- .gitignore
|
|-- client/
|   |-- package.json
|   |-- package-lock.json
|   |-- .env.example
|   |-- index.html
|   |-- vite.config.js
|   |-- vercel.json
|   |
|   |-- src/
|       |-- components/
|       |   |-- ProtectedRoute.jsx
|       |   |-- Layout.jsx
|       |   |-- Timeline.jsx
|       |
|       |-- context/
|       |   |-- AuthContext.jsx
|       |
|       |-- hooks/
|       |-- pages/
|       |   |-- Login.jsx
|       |   |-- Dashboard.jsx
|       |   |-- Incidents.jsx
|       |   |-- IncidentDetail.jsx
|       |   |-- Services.jsx
|       |   |-- ServiceDetail.jsx
|       |   |-- Postmortems.jsx
|       |   |-- Postmortem.jsx
|       |
|       |-- services/
|       |   |-- api.js
|       |
|       |-- styles/
|       |-- utils/
|       |-- App.jsx
|       |-- main.jsx
|
|-- server/
|   |-- package.json
|   |-- package-lock.json
|   |-- .env.example
|   |-- app.js
|   |-- server.js
|   |-- seed.js
|   |
|   |-- config/
|   |-- controllers/
|   |-- middleware/
|   |-- models/
|   |-- routes/
|   |-- utils/
|   |
|   |-- scripts/
|   |   |-- createUser.js
|   |
|   |-- tests/
|       |-- api/
|       |-- unit/
|       |-- helpers/
|
|-- docs/
    |-- ARCHITECTURE.md
    |-- TESTING.md
    |-- CHANGES.md
    |-- CODE0_LOG.md
    |-- GITHUB_UPLOAD.md
    |-- screenshots/
```

The structure above highlights the principal application files and directories.

---

## Installation and Setup

### Prerequisites

- Node.js 24.x recommended.
- npm.
- Git.
- MongoDB Atlas account or compatible MongoDB instance.
- Visual Studio Code or another code editor.

### 1. Clone the Repository

```powershell
git clone https://github.com/diksha9006/Incidexa.git
cd Incidexa
```

### 2. Install Dependencies

From the project root:

```powershell
npm ci --prefix server
npm ci --prefix client
```

### 3. Configure MongoDB

1. Create a MongoDB Atlas cluster.
2. Create a restricted database user.
3. Configure network access for authorized IP addresses.
4. Obtain the private MongoDB connection string.
5. Configure the backend environment file.

Use a dedicated development or fictional demonstration database.

Never commit database credentials.

### 4. Create Environment Files

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Edit the private backend environment file before starting the application.

---

## Environment Variables

### Backend Configuration

File: `server/.env`

```env
PORT=5000
NODE_ENV=development
MONGO_URI=YOUR_PRIVATE_MONGODB_URI
CLIENT_URL=http://localhost:5173
JWT_SECRET=YOUR_GENERATED_64_CHARACTER_HEX_SECRET
```

Generate a cryptographically random JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into the private backend environment file.

Do not publish or share the generated secret.

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | Private MongoDB connection string |
| CLIENT_URL | Allowed frontend origin or comma-separated origins |
| JWT_SECRET | Private JWT signing secret |

### Frontend Configuration

File: `client/.env`

```env
VITE_API_URL=/api
```

The current frontend API client uses same-origin `/api` requests.

The local Vite proxy forwards these requests to:

```text
http://127.0.0.1:5000
```

For an alternative local backend port, set `API_PROXY_TARGET` before starting Vite.

Never store private credentials in frontend environment variables.

---

## Account Provisioning

The application does not provide public registration.

Accounts are created using the controlled provisioning script:

```text
server/scripts/createUser.js
```

The script requires an explicitly selected MongoDB connection and database name.

Example PowerShell configuration:

```powershell
$env:PROVISION_DB_NAME="incidexa_preview"
$env:PROVISION_MONGO_URI="YOUR_PRIVATE_MONGODB_URI"

node server/scripts/createUser.js
```

Replace the placeholder URI privately before executing the command.

The script prompts for account information, role selection, password confirmation and explicit account creation approval.

Passwords must satisfy the configured password requirements, including a minimum length of 12 characters.

After provisioning, remove the temporary environment variables:

```powershell
Remove-Item Env:PROVISION_MONGO_URI
Remove-Item Env:PROVISION_DB_NAME
```

Provision accounts only in a database that you own or are authorized to administer.

Never include real passwords in source code, documentation or public GitHub issues.

The provisioning script has passed syntax verification. Its deployment execution requires separate verification.

---

## Running the Application

### Terminal 1 — Backend

From the project root:

```powershell
npm run dev --prefix server
```

Backend URL:

```text
http://localhost:5000
```

### Terminal 2 — Frontend

```powershell
npm run dev --prefix client
```

Frontend URL:

```text
http://localhost:5173
```

Open the frontend and sign in using a provisioned account.

### Verify Backend Health

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/health"
```

Example response:

```json
{
  "success": true,
  "status": "ok",
  "database": "connected"
}
```

The actual response also includes a timestamp.

### Production Frontend Build

```powershell
npm run build --prefix client
```

Generated frontend files:

```text
client/dist/
```

---

## Demo Dataset

Incidexa includes a fictional seed dataset for demonstrating application functionality.

| Dataset | Original Seed Count |
|---|---:|
| Services | 8 |
| Incidents | 30 |
| Open incidents | 5 |
| Investigating incidents | 4 |
| Resolved incidents | 21 |
| Critical incidents | 6 |
| Postmortems | 15 |

These counts describe the original seed dataset, not the current live database.

The dataset includes simulated incident histories, service health states, root causes, timeline events and action items.

### Load Demo Data

Configure the backend to use a disposable `incidexa_preview` database with `NODE_ENV=development`.

```powershell
npm run seed --prefix server -- --yes
```

### Remove Demo Data

```powershell
npm run seed:clear --prefix server
```

Demo records are identified using the `isDemo` field.

The seed script is restricted to the dedicated preview database and is disabled in production.

Only execute seeding or cleanup against a disposable demonstration database. Review record relationships and back up important data before deleting records.

All demonstration incidents and service disruptions are fictional.

---

## API Documentation

Local backend base URL:

```text
http://localhost:5000/api
```

Browser requests use the same-origin `/api` proxy.

Except for login and health checks, application endpoints require authentication.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/login | Authenticate a user |
| GET | /auth/me | Retrieve authenticated user |
| POST | /auth/logout | Revoke the current session |

### Services

| Method | Endpoint | Access |
|---|---|---|
| GET | /services | All roles |
| GET | /services/:id | All roles |
| POST | /services | Admin |
| PUT | /services/:id | Admin |
| DELETE | /services/:id | Admin |

### Incidents

| Method | Endpoint | Access |
|---|---|---|
| GET | /incidents | All roles |
| GET | /incidents/:id | All roles |
| POST | /incidents | Admin, Engineer |
| PUT | /incidents/:id | Admin, Engineer |
| DELETE | /incidents/:id | Admin |
| POST | /incidents/:id/timeline | Admin, Engineer |
| PUT | /incidents/:id/timeline/:entryId | Admin, Engineer |
| DELETE | /incidents/:id/timeline/:entryId | Admin, Engineer |

Timeline editing and deletion are restricted to ordinary entries.

### Incident Pagination

Example request:

```text
GET /api/incidents?page=1&limit=10
```

Supported query parameters:

| Parameter | Purpose |
|---|---|
| page | Requested page number |
| limit | Page size: 10, 20 or 50 |
| search | Incident search |
| severity | Severity filter |
| status | Incident status filter |
| service | Affected service filter |
| sort | Supported sorting option |

Example response structure:

```json
{
  "success": true,
  "count": 55,
  "total": 55,
  "page": 1,
  "limit": 10,
  "totalPages": 6,
  "data": []
}
```

The example illustrates response metadata. Actual data contains the matching incident records.

### Postmortems

| Method | Endpoint | Access |
|---|---|---|
| GET | /postmortems | All roles |
| GET | /postmortems/incident/:incidentId | All roles |
| PUT | /postmortems/incident/:incidentId | Admin, Engineer |
| DELETE | /postmortems/incident/:incidentId | Admin |

### Analytics and Health

| Method | Endpoint | Access |
|---|---|---|
| GET | /stats | All authenticated roles |
| GET | /health | Public |

### Direct API Authentication

Direct API clients can authenticate using email and password and use the returned Bearer token.

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Browser clients use the cookie-based authentication workflow with the required browser request verification and session-binding headers.

### HTTP Status Codes

| Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request or validation error |
| 401 | Missing, invalid or expired authentication |
| 403 | Forbidden operation |
| 404 | Resource not found |
| 409 | Duplicate resource conflict |
| 413 | Request body exceeds size limit |
| 429 | Login rate limit exceeded |
| 500 | Internal server error |
| 503 | Service unavailable |

---

## Testing and Quality Assurance

Incidexa includes automated unit and API integration tests using Jest, Supertest and an isolated temporary MongoDB database.

### Run Backend Tests

```powershell
npm test --prefix server
```

### Verified Backend Results

| Metric | Result |
|---|---|
| Test suites | 13 passed / 13 total |
| Automated tests | 346 passed / 346 total |
| Failed tests | 0 |
| Pass rate | 100% |
| Execution time | 54.49 seconds |
| Verification date | 26 December 2026 |

### Test Progression

| Development Stage | Passing Tests |
|---|---:|
| Original implementation | 110 |
| Error handling and security improvements | 112 |
| Incident pagination | 143 |
| Timeline editing and deletion | 169 |
| Authentication and login protection | 225 |
| Role-based access control | 315 |
| Cookie sessions and session binding | 346 |

### Automated Test Coverage Areas

- MongoDB model validation.
- Incident CRUD operations.
- Service CRUD operations.
- Postmortem CRUD operations.
- Dashboard statistics and MTTR.
- Invalid ObjectId handling.
- Required-field validation.
- Invalid severity and status handling.
- Duplicate resource handling.
- Invalid query parameters.
- Incident pagination and filtering.
- Timeline editing and deletion.
- Protected timeline entries.
- Authentication and password validation.
- Login rate limiting.
- Session expiration and revocation.
- HttpOnly cookie configuration.
- Browser request verification.
- Stale session-binding rejection.
- Admin, Engineer and Viewer permissions.
- Unauthorized modification prevention.
- Malformed JSON handling.
- Oversized request rejection.
- CORS configuration.
- Security headers.
- API health checks.
- Demo dataset behavior.

Database-backed tests use an isolated test database rather than the deployed Atlas database.

The initial test setup may require internet access to download a compatible MongoDB binary.

Check test output for setup failures or skipped tests.

### Frontend Production Build

```powershell
npm run build --prefix client
```

| Metric | Verified Result |
|---|---|
| Build status | Successful |
| Vite version | 6.4.6 |
| Modules transformed | 546 |
| Build time | 6.21 seconds |
| JavaScript bundle | 804.80 kB |
| Compressed JavaScript | 232.24 kB |
| CSS bundle | 45.47 kB |
| Verification date | 26 December 2026 |

The JavaScript bundle exceeds Vite's default chunk-size warning threshold. This is a performance improvement opportunity rather than a build failure.

### Dependency Security Audit

```powershell
npm audit --prefix client
npm audit --prefix server
```

| Application | Reported Vulnerabilities |
|---|---:|
| Frontend | 0 |
| Backend | 0 |

Verified on 26 December 2026.

Dependency audit results do not guarantee the absence of application-level security vulnerabilities.

### Manual Functional Verification

| Functionality | Local Result |
|---|---|
| Dashboard analytics | Passed |
| API and database connectivity | Passed |
| Incident listing and pagination | Passed |
| Incident search and filtering | Passed |
| Incident creation and editing | Passed |
| Ordinary timeline note editing and deletion | Passed |
| Protected timeline controls | Passed |
| Postmortem creation and editing | Passed |
| Postmortem deletion | Passed |
| Corrective and preventive actions | Passed |
| Admin login | Passed |
| Engineer role workflow | Passed |
| Viewer read-only workflow | Passed |
| Session restoration after refresh | Passed |
| Normal logout | Passed |
| Cross-tab logout after refresh | Passed |
| Browser cookie attribute inspection | Passed |
| Selected mobile layout checks | Passed |
| Complete Admin service workflow after session changes | Pending |
| Failed logout recovery in browser | Pending |
| Cross-account browser session verification | Pending |
| Browser session expiration verification | Pending |
| Comprehensive mobile and browser testing | Pending |
| Production deployment verification | Pending |

Manual results are based on local developer verification.

Automated backend tests cover additional authorization and session behavior, but do not replace browser-level testing.

### Test Maintenance

Known non-blocking warnings include:

- Mongoose validateSync deprecation warnings.
- Jest force-exit warning.
- Vite JavaScript chunk-size warning.

---

## Security and Validation

Implemented security measures include:

- Password hashing using bcrypt.
- JWT signature and expiration verification.
- Environment-based signing secrets.
- HttpOnly session cookies.
- Secure cookies in production.
- SameSite cookie restrictions.
- Server-side session token hashing.
- Session revocation on logout.
- Browser request verification.
- Session-binding validation.
- Login rate limiting by email and IP.
- Database-backed user role verification.
- Backend role-based authorization.
- Protected frontend routes.
- Protected system timeline entries.
- Centralized JSON error handling.
- Mongoose schema validation.
- Required-field and enum validation.
- ObjectId validation.
- Query parameter validation.
- Duplicate resource handling.
- Configurable CORS allowlist.
- Basic HTTP security headers.
- Disabled X-Powered-By response header.
- 100 KB JSON request body limit.
- Generic responses for unexpected internal errors.
- Exclusion of private environment files from Git.

### Security Scope

Incidexa is an internship assessment and demonstration application.

It is not presented as a fully hardened production incident management system.

Only fictional demonstration data should be used in the public deployment.

Demo credentials must be distributed privately to authorized reviewers.

---

## Screenshots and Demonstration

### Original Project Demonstration

[Watch Incidexa Complete Project Demo](https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing)

The original demonstration covers:

- Dashboard and dynamic analytics.
- Incident management lifecycle.
- Incident investigation and timeline updates.
- Root-cause analysis and resolution.
- Postmortem creation and action tracking.
- Service management.
- Light and dark themes.
- Full-stack MERN integration.

The video predates the V2 authentication, pagination and timeline management enhancements.

Updated V2 screenshots and live verification will be added following deployment.

See the [screenshots directory](docs/screenshots/) for supporting documentation.

---

## Deployment

### Deployment Architecture

```mermaid
flowchart LR
    A[User Browser] --> B[Vercel React Frontend]
    B --> C[Same-Origin API Rewrite]
    C --> D[Render Express Backend]
    D --> E[(MongoDB Atlas)]
```

### Backend — Render

| Setting | Value |
|---|---|
| Service type | Web Service |
| Runtime | Node.js |
| Root directory | server |
| Build command | npm ci |
| Start command | npm start |

Configure the private Render environment variables:

```env
NODE_ENV=production
MONGO_URI=YOUR_PRIVATE_DEMO_DATABASE_URI
CLIENT_URL=https://incidexa.vercel.app
JWT_SECRET=YOUR_PRIVATE_GENERATED_HEX_SECRET
```

Render provides the service port through its environment.

Configure MongoDB Atlas network access for the backend hosting environment.

Backend health endpoint:

https://incidexa.onrender.com/api/health

### Frontend — Vercel

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | client |
| Install command | npm ci |
| Build command | npm run build |
| Output directory | dist |

Frontend environment configuration:

```env
VITE_API_URL=/api
```

The frontend uses same-origin API requests.

The Vercel rewrite configuration forwards `/api` requests to the Render backend and supports React Router navigation.

Production API requests must preserve the browser origin, authentication headers and session cookies required by the authentication workflow.

### Deployment Verification Checklist

- [ ] Render backend deployed successfully.
- [ ] MongoDB connection active.
- [ ] JWT secret configured privately.
- [ ] Demo accounts provisioned.
- [ ] Vercel frontend deployed successfully.
- [ ] Same-origin API proxy functioning.
- [ ] Production Secure cookie verified.
- [ ] Login and logout functioning.
- [ ] Session restoration functioning.
- [ ] Admin permissions verified.
- [ ] Engineer permissions verified.
- [ ] Viewer permissions verified.
- [ ] Incident pagination functioning.
- [ ] Timeline editing and deletion functioning.
- [ ] Dashboard analytics functioning.
- [ ] Direct navigation and page refresh functioning.
- [ ] Login rate limiting verified behind hosting proxy.
- [ ] Fictional demonstration data confirmed.
- [ ] Reviewer credentials prepared privately.

The existing deployment links are retained. The V2 deployment checklist will be updated after actual verification.

Free-tier backend hosting may introduce cold-start delays.

---

## AI Development Experience

As part of the Frigga Cloud Labs internship assessment, I used the Code0 / CodeZero AI IDE extension in Visual Studio Code for five development and review activities.

AI-generated recommendations were reviewed against the existing implementation before applicable changes were made.

### Activity 1 — Code Quality and Security Review

**Task**

Review application architecture, API validation, database models, security configuration and deployment readiness.

**Code0 contribution**

Generated a structured review covering security middleware, CORS, data integrity and incident workflows.

**Independent verification**

Inspected existing middleware, models, controllers and tests.

Identified recommendations that were already implemented or inconsistent with the intended workflow.

**Outcome**

Preserved existing functionality and identified relevant security and deployment improvements.

### Activity 2 — Automated Testing and Error Handling

**Task**

Identify missing tests for input validation, security and error handling.

**Code0 contribution**

Suggested additional request-validation and security test cases.

**Independent verification**

Confirmed that security-header coverage already existed and corrected the proposed oversized-request status code from HTTP 400 to HTTP 413.

**Outcome**

Added oversized-request handling and an unapproved-origin CORS test.

Automated tests increased from 110 to 112.

### Activity 3 — Documentation and Deployment Review

**Task**

Review project documentation, testing instructions and deployment readiness.

**Code0 contribution**

Identified outdated testing information, missing deployment instructions and incomplete documentation.

**Independent verification**

Checked package manifests, existing documentation and actual test results.

**Outcome**

Updated README, testing documentation and deployment configuration.

### Activity 4 — Incident Pagination Review

**Task**

Review a server-side pagination approach for the incident listing workflow.

**Code0 contribution**

Generated an implementation plan and suggested pagination-related changes.

**Independent verification**

Identified inconsistencies between the reviewed checkout and the current project state.

Rejected unsuitable automatic patches and reviewed the required pagination behavior before implementation.

**Outcome**

Implemented server-side pagination, filtering, sorting, pagination metadata and related validation with additional AI assistance and manual integration.

Automated tests increased from 112 to 143.

### Activity 5 — Authentication and RBAC Review

**Task**

Review a proposed authentication and role-based authorization architecture.

**Code0 contribution**

Generated a plan covering user models, password hashing, JWT authentication, session management and role permissions.

**Independent verification**

Reviewed the plan against the current application architecture and identified inconsistencies involving session storage, password handling, rate limiting and scope.

Automatic implementation was not approved.

**Outcome**

Used applicable planning recommendations as input to a separately implemented and tested authentication architecture.

The final application includes authentication, authorization, session management and login protection.

The complete regression suite subsequently reached 346 passing tests.

### AI Usage Summary

| Activity | Code0 Contribution | Verified Outcome |
|---|---|---|
| Code review | Architecture and security suggestions | Existing behavior preserved |
| Testing | Suggested additional test cases | 112 passing tests |
| Documentation | Identified documentation gaps | Improved project documentation |
| Pagination | Implementation planning and review | 143 passing tests |
| Authentication and RBAC | Security architecture planning | Final regression: 346 passing tests |

Code0 was used primarily for review, planning and recommendations.

ChatGPT and other AI-assisted development tools also supported implementation, debugging, integration and documentation.

Code0 is not credited with automatically implementing changes that were completed through separate development work.

See [Code0 Activity Log](docs/CODE0_LOG.md) for additional details.

---

## Known Limitations

- The application is an assessment demonstration rather than a fully hardened enterprise product.
- Public registration and self-service account management are not implemented.
- Accounts are provisioned through a controlled script.
- Password reset and multi-factor authentication are not implemented.
- Sessions expire after 15 minutes without automatic token renewal.
- General API rate limiting is not implemented; login-specific rate limiting is available.
- IP-based login limits require verification behind the production hosting proxy.
- Repeated login attempts may temporarily restrict legitimate users.
- Concurrent browser login and logout response ordering requires further testing.
- Failed logout recovery depends on browser sessionStorage availability.
- Comprehensive cross-account browser session testing remains pending.
- Service health is updated manually.
- Incident pagination uses a bounded offset-based approach.
- Uppercase ObjectId route handling requires further review.
- PDF export relies on browser print functionality.
- Automated frontend component and browser end-to-end tests are not included.
- Comprehensive accessibility and mobile testing remain future work.
- JavaScript bundle optimization is pending.
- Mongoose and Jest maintenance warnings remain.
- V2 production deployment and live verification remain pending.

---

## Future Enhancements

Potential future improvements include:

- User account administration interface.
- Password reset and multi-factor authentication.
- Session renewal and improved session management.
- General API rate limiting.
- Dedicated audit logs.
- Reporter or issue-request workflow.
- Automated uptime and service health monitoring.
- Email and Slack notifications.
- Incident escalation policies.
- Advanced reporting and analytics.
- CSV export.
- Multi-team incident management.
- Frontend and browser end-to-end automated testing.
- Continuous integration and deployment pipelines.
- JavaScript code splitting and performance optimization.

These items are proposed enhancements and are not represented as implemented features.

---

## Additional Documentation

| Document | Purpose |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Application architecture |
| [Testing](docs/TESTING.md) | Testing and verification details |
| [Changes](docs/CHANGES.md) | Development changes |
| [Code0 Log](docs/CODE0_LOG.md) | AI-assisted development activities |
| [GitHub Upload](docs/GITHUB_UPLOAD.md) | Repository upload guidance |
| [Screenshots](docs/screenshots/) | Visual demonstration resources |

---

## Developer

**Diksha Waghmare**

Software Developer Intern Assessment Candidate

GitHub: https://github.com/diksha9006

Repository: https://github.com/diksha9006/Incidexa

---

## Acknowledgements

- Frigga Cloud Labs — Internship assessment opportunity.
- Code0 / CodeZero AI IDE — AI-assisted development and review.
- ChatGPT and other AI-assisted development tools.
- MongoDB Atlas — Database infrastructure.
- React, Express, Node.js and the open-source development community.

---

**Incidexa — Report. Investigate. Resolve. Learn.**
