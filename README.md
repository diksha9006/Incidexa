
# Incidexa — Incident Management & Postmortem Platform

![MERN Stack](https://img.shields.io/badge/Stack-MERN-14b8a6)
![Tests](https://img.shields.io/badge/Tests-112%20Passing-brightgreen)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

A full-stack incident management platform designed to help engineering and DevOps teams report, investigate, track and resolve incidents, document root causes, and manage corrective and preventive actions.

Developed for the **Software Developer Intern Assessment at Frigga Cloud Labs**.

---

## Table of Contents

- Project Overview
- Problem Statement
- Key Features
- Technology Stack
- System Architecture
- Project Structure
- Installation and Setup
- Environment Variables
- Running the Application
- Demo Dataset
- API Documentation
- Testing and Quality Assurance
- Security and Validation
- Screenshots
- Deployment
- AI Development Experience
- Known Limitations
- Future Enhancements
- Developer

---

## Project Overview

Incidexa provides a centralized workspace for managing the complete incident lifecycle, from initial reporting to resolution and postmortem analysis.

The application combines incident tracking, service health monitoring, interactive analytics, root-cause documentation and action-item management in a modern, responsive dashboard.

All application records are stored in MongoDB and accessed through a structured REST API.

## Problem Statement

Engineering teams often manage incidents through scattered messages, spreadsheets and disconnected tools. This makes it difficult to track incident ownership, investigation progress, resolution time and preventive actions.

Incidexa addresses these challenges by providing:

- Centralized incident management.
- Structured incident timelines.
- Service health visibility.
- Root-cause analysis and postmortem documentation.
- Corrective and preventive action tracking.
- Data-driven incident analytics.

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

### Incident Management

- Create, view, update and delete incidents.
- Four severity levels: Critical, High, Medium and Low.
- Incident lifecycle: Open, Investigating and Resolved.
- Assign incidents to team members.
- Associate incidents with affected services.
- Timestamped incident timeline.
- Automatic status-change recording.
- Root-cause analysis.
- Resolution duration calculation.
- Search, filtering and sorting.

### Service Management

- Create, edit and delete services.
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
- Automatically generated incident timeline.
- Corrective and preventive actions.
- Action owners, due dates and completion tracking.
- Draft, In Review and Published workflow.
- Formatted postmortem reports.
- Markdown export.
- Browser-based Print / Save as PDF.

### User Experience

- Modern SaaS-style dashboard.
- Light and dark themes.
- Responsive application layout.
- Reusable React components.
- Loading indicators and skeletons.
- Empty states and error messages.
- Toast notifications.
- Confirmation dialogs for destructive actions.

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
| Environment Configuration | dotenv |
| Cross-Origin Configuration | CORS |
| Testing | Jest 29.7, Supertest 7 |
| Test Database | mongodb-memory-server 12.1 |
| Version Control | Git and GitHub |
| Planned Backend Hosting | Render |
| Planned Frontend Hosting | Vercel |
| AI Development Assistant | CodeZero AI IDE |

Versions shown are based on the current package manifests.

---

## System Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[Express REST API]
    D --> E[Security and Validation Middleware]
    E --> F[Routes and Controllers]
    F --> G[Mongoose Models]
    G --> H[(MongoDB Atlas)]
    H --> G
    G --> F
    F --> D
    D --> C
    C --> B
```

### Architecture Overview

- The React frontend handles navigation, forms, analytics and presentation.
- Axios provides a centralized API communication layer.
- Express exposes REST endpoints.
- Middleware handles validation, security headers and error responses.
- Controllers implement application logic.
- Mongoose provides schemas, validation and database operations.
- MongoDB stores services, incidents and postmortems.
- Automated tests verify business logic and API behavior.

The frontend does not connect directly to MongoDB.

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
|   |
|   |-- src/
|       |-- components/
|       |-- context/
|       |-- hooks/
|       |-- pages/
|       |-- services/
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

---

## Installation and Setup

### Prerequisites

- Node.js 24.x recommended (development environment).
- npm.
- Git.
- MongoDB Atlas account or a compatible MongoDB instance.
- Visual Studio Code or another code editor.

### 1. Clone the Repository

```bash
git clone https://github.com/diksha9006/Incidexa.git
cd Incidexa
```

### 2. Install Dependencies

From the project root:

```bash
npm ci --prefix server
npm ci --prefix client
```

### 3. Configure MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user.
3. Configure network access for your development IP address.
4. Obtain the MongoDB connection string.
5. Store it privately in `server/.env`.

Use a dedicated development database and restrict database access to authorized network addresses.

Never commit database credentials to GitHub.

---

## Environment Variables

### Backend Configuration

Create `server/.env` using `server/.env.example`.

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/incidexa_preview?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

Replace the placeholder MongoDB credentials with your own private connection string.

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | Private MongoDB connection string |
| CLIENT_URL | Allowed frontend origin or comma-separated origins |

### Frontend Configuration

Create `client/.env` using `client/.env.example`.

```env
VITE_API_URL=http://localhost:5000/api
```

Vite environment variables are included in the frontend build. Do not store passwords, database credentials or private API keys in frontend environment variables.

---

## Running the Application

### Terminal 1 — Backend

```bash
cd server
npm run dev
```

Backend URL:

http://localhost:5000

### Terminal 2 — Frontend

```bash
cd client
npm run dev
```

Frontend URL:

http://localhost:5173

### Verify Backend Health

Open:

http://localhost:5000/api/health

Expected response:

```json
{
  "success": true,
  "status": "ok",
  "database": "connected"
}
```

The actual response also includes a timestamp.

### Production Frontend Build

From the project root:

```bash
npm run build --prefix client
```

The generated frontend files are located in:

```text
client/dist/
```

---

## Demo Dataset

Incidexa includes a fictional dataset for demonstrating application functionality and analytics.

| Dataset | Count |
|---|---:|
| Services | 8 |
| Incidents | 30 |
| Open incidents | 5 |
| Investigating incidents | 4 |
| Resolved incidents | 21 |
| Critical incidents | 6 |
| Postmortems | 15 |

The dataset includes realistic simulated incident histories, service health states, root causes, timeline events and action items.

### Load Demo Data

Configure the backend to use the dedicated `incidexa_preview` database with `NODE_ENV=development`.

```bash
cd server
npm run seed -- --yes
```

### Remove Demo Data

```bash
npm run seed:clear
```

Demo records are identified using the `isDemo` field.

The seed script is restricted to the dedicated preview database and is disabled in production.

Only run seeding or cleanup commands against a disposable demo database. Back up important data and check record relationships before removing demo records.

The service disruptions and incidents shown in the demonstration are fictional.

---

## API Documentation

Base URL:

```text
http://localhost:5000/api
```

### Services

| Method | Endpoint | Description |
|---|---|---|
| GET | /services | List services |
| GET | /services/:id | Get service details |
| POST | /services | Create service |
| PUT | /services/:id | Update service |
| DELETE | /services/:id | Delete service |

### Incidents

| Method | Endpoint | Description |
|---|---|---|
| GET | /incidents | List and filter incidents |
| GET | /incidents/:id | Get incident details |
| POST | /incidents | Create incident |
| PUT | /incidents/:id | Update incident |
| DELETE | /incidents/:id | Delete incident |
| POST | /incidents/:id/timeline | Add timeline update |

### Postmortems

| Method | Endpoint | Description |
|---|---|---|
| GET | /postmortems | List postmortems |
| GET | /postmortems/incident/:incidentId | Get postmortem |
| PUT | /postmortems/incident/:incidentId | Create or update postmortem |
| DELETE | /postmortems/incident/:incidentId | Delete postmortem |

### Analytics and Health

| Method | Endpoint | Description |
|---|---|---|
| GET | /stats | Dashboard statistics |
| GET | /health | API and database health |

### Example Success Response

```json
{
  "success": true,
  "data": {}
}
```

### Example Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "Title is required"
    }
  ]
}
```

### HTTP Status Codes

| Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request or validation error |
| 404 | Resource not found |
| 409 | Duplicate resource conflict |
| 413 | Request body exceeds size limit |
| 500 | Internal server error |

---

## Testing and Quality Assurance

Incidexa includes automated unit and API integration tests using Jest, Supertest and an isolated in-memory MongoDB instance.

### Run Tests

```bash
npm test --prefix server
```

### Verified Test Results

| Metric | Result |
|---|---|
| Test suites | 8 passed / 8 total |
| Automated tests | 112 passed / 112 total |
| Failed tests | 0 |
| Pass rate | 100% |
| Execution time | 10.57 seconds |
| Verification date | 20 December 2026 |

### Test Coverage Areas

- MongoDB model validation.
- Incident CRUD operations.
- Service CRUD operations.
- Postmortem CRUD operations.
- Dashboard statistics.
- MTTR calculations.
- Invalid ObjectId handling.
- Required-field validation.
- Invalid severity and status handling.
- Duplicate resource handling.
- Invalid query parameters.
- Malformed JSON handling.
- Oversized request rejection.
- CORS configuration.
- Security headers.
- API health checks.
- Demo dataset behavior.

The database-backed tests use an isolated temporary MongoDB database rather than the application's Atlas database.

The initial test setup may require internet access to download a compatible MongoDB binary. Check the test output for any database setup or skipped-test warnings.

### Manual Functional Testing

| Functionality | Result |
|---|---|
| Dashboard analytics | Passed |
| API and database connectivity | Passed |
| Incident listing | Passed |
| Incident creation | Passed |
| Incident status updates | Passed |
| Timeline recording | Passed |
| Incident resolution | Passed |
| Root-cause documentation | Passed |
| Postmortem generation | Passed |
| Corrective and preventive actions | Passed |
| Action completion tracking | Passed |
| Service creation | Passed |
| Service health updates | Passed |
| Service deletion | Passed |
| Temporary QA data cleanup | Completed |

Postmortem publishing, export workflows and comprehensive mobile testing have not been independently verified in the final manual test session.

### Remaining Test Maintenance

- Mongoose validateSync deprecation warnings.
- Jest force-exit warning requiring further open-handle investigation.

These warnings did not prevent the verified test run from passing.

---

## Security and Validation

The application includes:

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
- HTTP 413 handling for oversized requests.
- Environment-based credential configuration.
- Generic responses for unexpected internal errors.

### Security Scope

Incidexa is an internship assessment and demonstration application, not a production-ready multi-user incident management system.

Authentication, role-based authorization and rate limiting are future enhancements.

CORS does not replace authentication or authorization. Anyone who can directly access an unrestricted API may be able to modify its data.

Use only fictional data in a publicly accessible demonstration. Do not connect an unrestricted public deployment to sensitive or operational databases.

---


## Project Demonstration Video

[▶ Watch Incidexa Complete Project Demo](https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing)

The demonstration covers:

- Dashboard and dynamic analytics.
- Complete incident management lifecycle.
- Incident investigation and timeline updates.
- Root-cause analysis and resolution.
- Postmortem creation and action tracking.
- Corrective and preventive actions.
- Service creation and health status management.
- Light and dark themes.
- Full-stack MERN integration.

All demonstrated incidents and service disruptions are fictional.



---
## Live Application

Explore the fully deployed Incidexa MERN application.

- **Live Application:** https://incidexa.vercel.app/
- **GitHub Repository:** https://github.com/diksha9006/Incidexa
- **Backend API Health:** https://incidexa.onrender.com/api/health
- **Demonstration Video:** https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing

### Deployment Architecture

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Version Control: GitHub

> This application is an internship assessment demonstration
> containing fictional incident and service data. The public
> demo does not implement authentication. The backend uses
> free hosting, so the initial request may take longer.

## Deployment

### Backend — Render

Deployment configuration:

| Setting | Value |
|---|---|
| Service type | Web Service |
| Runtime | Node.js |
| Root directory | server |
| Build command | npm ci |
| Start command | npm start |

Configure these environment variables in Render:

```env
NODE_ENV=production
MONGO_URI=YOUR_PRIVATE_DEMO_DATABASE_URI
CLIENT_URL=YOUR_VERCEL_FRONTEND_ORIGIN
```

Render provides the service port through its environment.

Configure MongoDB Atlas network access for the backend hosting environment.

Verify deployment using:

```text
https://YOUR_RENDER_SERVICE/api/health
```

### Frontend — Vercel

Deployment configuration:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | client |
| Install command | npm ci |
| Build command | npm run build |
| Output directory | dist |

Configure the frontend environment variable:

```env
VITE_API_URL=https://YOUR_RENDER_SERVICE/api
```

Configure SPA routing so direct navigation to React Router pages works correctly.

After deployment, set the Render CLIENT_URL variable to the actual Vercel frontend origin.

### Deployment Verification Checklist

- Backend health endpoint responds successfully.
- MongoDB connection is active.
- Frontend production build succeeds.
- Dashboard retrieves data from the deployed API.
- CORS allows the deployed frontend.
- Direct navigation and page refresh work.
- Public demonstration contains fictional data only.

### Live Deployment Status

The latest application version has been verified locally.

Final Render and Vercel deployment links will be added after successful public deployment verification.

---

## AI Development Experience — CodeZero

As part of the Frigga Cloud Labs internship assessment, I used the CodeZero AI IDE extension in Visual Studio Code for three development activities.

I used AI assistance to identify potential improvements, review automated testing and improve documentation. I independently checked recommendations against the existing source code and verified applicable changes through automated tests.

### Activity 1 — Code Quality and Security Review

**Task performed**

Review the MERN application architecture, API validation, MongoDB models, security configuration and deployment readiness.

**Prompt summary**

Review the existing Incidexa project and identify code quality, security, validation and deployment issues. Provide file paths, severity, recommended fixes and verification methods without modifying files.

**How CodeZero helped**

CodeZero generated a structured review covering architecture, security middleware, CORS, data integrity and incident/postmortem workflows.

**Independent verification**

I inspected the existing Express middleware, incident model, postmortem controller and automated tests.

Some recommendations were already implemented or inconsistent with the existing application workflow.

For example, security headers and timeline status validation were already present. I also verified that the existing postmortem workflow intentionally supported reports before incident resolution.

**Outcome**

I identified relevant deployment and security considerations while rejecting unnecessary or incorrect changes. Existing functionality was preserved.

### Activity 2 — Automated Testing and Error Handling

**Task performed**

Identify missing automated tests for API security, input validation and error handling.

**Prompt summary**

Review existing tests and recommend three important missing test cases with file paths, suggested code and verification commands.

**How CodeZero helped**

CodeZero suggested additional security and request-validation tests, including oversized JSON request handling.

**Independent verification**

I inspected the existing API tests and error-handling middleware.

I identified that the security-header test already existed and corrected the suggested oversized-request response from HTTP 400 to HTTP 413.

I also added an independent test to verify that an unapproved origin does not receive CORS permission.

**Changes implemented**

- Added explicit HTTP 413 error handling.
- Added a consistent oversized-request error message.
- Added an oversized JSON request test.
- Added an unapproved-origin CORS test.

**Outcome**

The automated test count increased from 110 to 112.

All 112 tests passed across eight test suites with zero failures.

### Activity 3 — Documentation and Deployment Review

**Task performed**

Review README documentation, testing instructions, deployment configuration and submission readiness.

**Prompt summary**

Review Incidexa documentation for the internship assessment, identify outdated instructions and recommend Render and Vercel deployment documentation without inventing URLs or exposing credentials.

**How CodeZero helped**

CodeZero identified missing deployment instructions, outdated testing information, incomplete AI experience documentation and missing screenshot references.

**Independent verification**

I checked the existing README, current package manifests and verified automated test results.

I distinguished required deployment configuration from optional configuration files and retained accurate descriptions of application limitations.

**Outcome**

The README was updated with the current technology stack, verified test results, demo dataset, deployment instructions and genuine CodeZero development activities.

Final deployment and screenshot verification remain separate submission tasks.

### AI Usage Summary

| Activity | AI Contribution | Independent Verification | Outcome |
|---|---|---|---|
| Code review | Identified potential issues | Inspected source and tests | Preserved correct existing behavior |
| Testing | Suggested missing test cases | Corrected HTTP status and checked existing coverage | 112 passing tests |
| Documentation | Identified outdated and missing sections | Checked manifests, README and test output | Updated documentation |

AI recommendations were treated as suggestions requiring verification, rather than automatically accepted changes.

---

## Known Limitations

- No authentication or role-based authorization.
- No API rate limiting.
- Service health is updated manually.
- No pagination for large incident datasets.
- Timeline entries cannot be individually edited or deleted.
- PDF export relies on the browser print functionality.
- Automated frontend component and browser end-to-end tests are not included.
- Test maintenance warnings remain.
- Public deployment requires additional verification.

---

## Future Enhancements

- JWT authentication.
- Role-based access control.
- API rate limiting.
- Automated uptime and service health monitoring.
- Email and Slack notifications.
- Incident escalation policies.
- Pagination and advanced filtering.
- Frontend and end-to-end automated testing.
- Continuous integration and deployment pipelines.
- Multi-team incident management.
- Advanced reporting and analytics.

---

## Developer

**Diksha Waghmare**

Software Developer Intern Assessment Candidate

GitHub: https://github.com/diksha9006

Repository: https://github.com/diksha9006/Incidexa

---

## Acknowledgements

- Frigga Cloud Labs — Internship assessment opportunity.
- CodeZero AI IDE — AI-assisted development and review.
- MongoDB Atlas — Database infrastructure.
- React, Express, Node.js and the open-source development community.

---

**Incidexa — Report. Investigate. Resolve. Learn.**
