
# Incidexa — Screenshots and Demonstration

## 1. Project Information

- Project: Incidexa — Incident Management & Postmortem Platform
- Developer: Diksha Waghmare
- Assessment: Software Developer Intern
- Organization: Frigga Cloud Labs
- Release: V2
- Last Updated: 26 December 2026

This document describes the visual demonstration, screenshots and testing evidence for Incidexa.

All screenshots must represent the actual running application using fictional demonstration data.

---

## 2. Project Links

| Resource | URL |
|---|---|
| GitHub Repository | https://github.com/diksha9006/Incidexa |
| Live Application | https://incidexa.vercel.app/ |
| Backend Health | https://incidexa.onrender.com/api/health |

The latest V2 implementation has been completed locally.

Production deployment and final live verification remain pending.

---

## 3. Original Demonstration Video

The original application demonstration is available at:

https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing

This recording represents the earlier application version.

It does not demonstrate all V2 improvements.

An updated demonstration should be recorded after the latest deployment has been verified.

---

## 4. V2 Features

The updated demonstration should highlight three principal features:

1. Server-side incident pagination.
2. Timeline editing and deletion with protected historical entries.
3. Authentication and role-based access control.

Additional improvements include:

- Secure login.
- Database-backed sessions.
- Session restoration.
- Session revocation.
- Login rate limiting.
- Admin, Engineer and Viewer roles.
- Role-aware frontend controls.
- Backend authorization.
- Improved validation and error handling.

---

## 5. Recommended Screenshots

| Filename | Description |
|---|---|
| login.png | Application login interface |
| dashboard.png | Dashboard with statistics and charts |
| incidents.png | Incident listing with pagination |
| incident-filters.png | Search and incident filtering |
| incident-detail.png | Incident investigation details |
| timeline-edit.png | Editing an ordinary timeline note |
| timeline-protected.png | Protected historical timeline entries |
| services.png | Service listing and health statuses |
| service-detail.png | Service details and linked incidents |
| postmortems.png | Postmortem listing |
| postmortem.png | Postmortem editor and action items |
| postmortem-report.png | Structured postmortem report |
| admin-dashboard.png | Admin dashboard and authorized controls |
| engineer-dashboard.png | Engineer permissions |
| viewer-dashboard.png | Viewer read-only experience |
| dark-mode.png | Dark theme interface |
| mobile.png | Responsive mobile interface |

These filenames are recommended capture targets.

They do not indicate that the corresponding screenshots have already been captured.

---

## 6. Priority Screenshots

For the final assessment, prioritize:

- Login page.
- Admin dashboard.
- Incident pagination.
- Timeline editing.
- Protected timeline entries.
- Engineer permissions.
- Viewer read-only experience.
- Postmortem report.
- Responsive mobile layout.

---

## 7. How to Capture Screenshots

### Local Development

Follow the application setup instructions in the main README.

Start the backend and frontend using an isolated development database and authorized test accounts.

Open:

http://localhost:5173

Do not run destructive database commands against the deployed database.

### Production Application

After successful V2 deployment, open:

https://incidexa.vercel.app/

Sign in using an authorized demonstration account.

Verify that the updated V2 features are available before capturing screenshots.

### Windows Screenshot Instructions

1. Open the application in Chrome.
2. Use a desktop browser width of approximately 1400 pixels.
3. Navigate to the required application screen.
4. Press Windows + Shift + S.
5. Select the application area.
6. Save the screenshot as a PNG file.
7. Place the image inside docs/screenshots/.

### Mobile Screenshots

1. Open Chrome Developer Tools using F12.
2. Enable the device toolbar using Ctrl + Shift + M.
3. Select a mobile screen size.
4. Verify the responsive layout.
5. Capture and save the screenshot.

---

## 8. Recommended Demonstration Workflow

### Introduction

Introduce Incidexa as a MERN-based incident management and postmortem platform.

Explain how it helps organizations report incidents, investigate operational problems, manage affected services and document corrective actions.

### Authentication

Demonstrate:

- Login interface.
- Successful authentication.
- Admin, Engineer and Viewer roles.
- Protected application routes.

### Dashboard

Demonstrate:

- Total incidents.
- Open incidents.
- Investigating incidents.
- Resolved incidents.
- Severity distribution.
- Incident trends.
- Service health.
- Mean Time to Resolve.
- Recent activity.

### Incident Management

Demonstrate:

- Creating an incident.
- Updating incident details.
- Changing incident severity.
- Changing incident status.
- Assigning affected services.
- Recording root-cause information.

### Feature 1: Incident Pagination

Demonstrate:

- Previous and Next navigation.
- Page selection.
- Page sizes of 10, 20 and 50.
- Incident search.
- Severity filters.
- Status filters.
- Service filters.
- Sorting.

### Feature 2: Timeline Management

Demonstrate:

- Adding an ordinary timeline note.
- Editing an ordinary timeline note.
- Edited timestamp display.
- Deleting an ordinary timeline note.
- Confirmation before deletion.
- Protected system-generated entries.
- Protected status-changing entries.

### Feature 3: Authentication and RBAC

Demonstrate:

- Admin management permissions.
- Engineer incident and postmortem permissions.
- Viewer read-only permissions.
- Session restoration after refresh.
- Logout.
- Protected route restrictions.

### Service Management

Demonstrate:

- Service listing.
- Service health statuses.
- Service details.
- Associated incidents.
- Authorized service management.

### Postmortem Management

Demonstrate:

- Postmortem creation.
- Incident summary.
- Impact analysis.
- Root-cause analysis.
- Contributing factors.
- Lessons learned.
- Corrective and preventive actions.
- Action item completion tracking.
- Postmortem report.
- Markdown export.
- Print / Save as PDF.

### Technical Summary

Explain:

- React frontend.
- Express REST API.
- Node.js backend.
- MongoDB Atlas database.
- Mongoose models.
- Authentication middleware.
- Role-based authorization.
- Automated testing.
- Code0-assisted development.

Only demonstrate functionality that has been verified.

---

## 9. Suggested Demonstration Duration

| Section | Duration |
|---|---|
| Introduction | 20 seconds |
| Login and dashboard | 40 seconds |
| Incident pagination | 40 seconds |
| Timeline management | 40 seconds |
| Services and postmortems | 50 seconds |
| Role permissions and logout | 40 seconds |
| Technical and testing summary | 30 seconds |

Suggested total duration: approximately 4 to 5 minutes.

This duration is a recommendation rather than a mandatory assessment requirement.

---

## 10. Automated Testing Evidence

The latest verified local testing results are:

| Metric | Result |
|---|---|
| Automated backend tests | 346 of 346 passed |
| Test suites | 13 of 13 passed |
| Failed tests | 0 |
| Test execution time | 54.49 seconds |
| Frontend production build | Successful |
| Frontend build time | 6.21 seconds |
| Frontend dependency vulnerabilities | 0 reported |
| Backend dependency vulnerabilities | 0 reported |
| Code0 activities | 5 documented activities |

Verification date: 26 December 2026.

### Optional Testing Screenshots

| Filename | Description |
|---|---|
| backend-tests.png | Automated regression test results |
| frontend-build.png | Successful production build |
| frontend-audit.png | Frontend dependency audit |
| backend-audit.png | Backend dependency audit |
| deployment-health.png | Verified production health response |

Testing screenshots must be captured from actual command outputs.

Production verification screenshots remain pending.

See docs/TESTING.md for detailed testing results and outstanding checks.

---

## 11. Privacy and Security

Never include the following in screenshots or recordings:

- Account passwords.
- JWT signing secrets.
- Authentication tokens.
- Session cookie values.
- MongoDB connection strings.
- Private environment files.
- Personal email credentials.
- GitHub access tokens.
- Private customer information.
- Sensitive browser developer tools content.

Use fictional incident and service records.

Hide sensitive information before recording.

Assessment login credentials must be shared privately.

Do not publish administrator credentials in screenshots, demonstration videos or GitHub documentation.

---

## 12. Uploading Screenshots to GitHub

Review the screenshot files before committing.

```powershell
Get-ChildItem docs/screenshots -File
```

Stage the screenshot documentation:

```powershell
git add docs/screenshots/README.md
```

After capturing and reviewing PNG screenshots:

```powershell
git add docs/screenshots/*.png
git status
```

Review the staged files before committing.

Suggested screenshot commit message:

```powershell
git commit -m "docs: add verified Incidexa V2 screenshots"
```

Large demonstration videos should normally be hosted externally rather than committed directly to GitHub.

Verify that externally hosted demonstration links have the intended viewing permissions.

---

## 13. Screenshot and Demonstration Status

### Completed

- [x] Original demonstration video reference available.
- [x] V2 incident pagination implemented locally.
- [x] V2 timeline management implemented locally.
- [x] V2 authentication and RBAC implemented locally.
- [x] All 346 automated backend tests passed.
- [x] All 13 test suites passed.
- [x] Frontend production build completed.
- [x] Dependency audits completed.

### Pending

- [ ] V2 production deployment.
- [ ] Production authentication verification.
- [ ] Final live application testing.
- [ ] Updated login screenshot.
- [ ] Updated dashboard screenshot.
- [ ] Incident pagination screenshot.
- [ ] Timeline editing screenshot.
- [ ] Protected timeline screenshot.
- [ ] Admin role screenshot.
- [ ] Engineer role screenshot.
- [ ] Viewer role screenshot.
- [ ] Postmortem report screenshot.
- [ ] Mobile layout screenshot.
- [ ] Updated V2 demonstration recording.
- [ ] Demonstration link access verification.
- [ ] Final README visual references.
- [ ] Final assessment submission.

Unchecked items represent outstanding release activities.

---

## 14. Final Assessment Demonstration

The final assessment demonstration should accurately represent the submitted application version.

The updated demonstration should show the original application workflows together with the three principal V2 improvements.

The extended assessment submission deadline is 28 December 2026.

Production deployment, final developer review and remaining verification must be completed before describing V2 as the verified live release.

---

**Incidexa — Report. Investigate. Resolve. Learn.**

Developed by Diksha Waghmare.
