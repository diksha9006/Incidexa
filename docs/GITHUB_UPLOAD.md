
# Incidexa — GitHub Upload and Deployment Guide

## 1. Project Information

- Project: Incidexa — Incident Management & Postmortem Platform
- Developer: Diksha Waghmare
- Assessment: Software Developer Intern
- Organization: Frigga Cloud Labs
- Release: V2
- Last Updated: 26 December 2026
- Extended Submission Deadline: 28 December 2026

This document describes the GitHub upload, production configuration, deployment, verification and assessment submission process for Incidexa V2.

---

## 2. Existing Project Links

| Resource | URL |
|---|---|
| GitHub Repository | https://github.com/diksha9006/Incidexa |
| Live Frontend | https://incidexa.vercel.app/ |
| Backend Health | https://incidexa.onrender.com/api/health |
| Original Demo Video | https://drive.google.com/file/d/1WMzYRiSvVKwkhRUMsoKWBkwvasmlyDA9/view?usp=sharing |

The existing GitHub repository, Render service and Vercel project will be reused.

The latest V2 implementation has been verified locally.

Production deployment and final live verification remain pending.

The original demonstration video represents the earlier application version.

---

## 3. V2 Release Features

The updated release introduces three principal features:

1. Server-side incident pagination.
2. Timeline editing and deletion with protected historical entries.
3. Authentication and role-based access control.

Additional improvements include:

- Secure browser cookie authentication.
- Database-backed sessions.
- Session restoration after refresh.
- Session revocation.
- Browser session binding.
- Login rate limiting.
- Controlled account provisioning.
- Improved validation and error handling.
- Expanded automated testing.
- Updated project documentation.

The original MERN architecture and existing application workflows have been preserved.

---

## 4. Verified Local Testing Results

| Verification | Result |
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

The remaining manual browser checks and production verification requirements are documented in docs/TESTING.md.

---

## 5. Local Development Workspace

The current Windows development workspace is:

    C:\Users\ASUS\Desktop\Incidexa-Merged\Incidexa

Open the project in VS Code.

Navigate to the project root using PowerShell:

```powershell
cd "C:\Users\ASUS\Desktop\Incidexa-Merged\Incidexa"
```

Other developers should use their own local project directory.

---

## 6. Pre-Upload Checklist

### Application Development

- [x] Incident pagination implemented.
- [x] Timeline editing and deletion implemented.
- [x] Protected timeline entries implemented.
- [x] Authentication implemented.
- [x] Role-based access control implemented.
- [x] Cookie authentication implemented.
- [x] Session binding implemented.
- [x] Login rate limiting implemented.
- [x] Account provisioning script added.

### Testing

- [x] Backend regression testing completed.
- [x] All 346 automated tests passed.
- [x] All 13 test suites passed.
- [x] Frontend production build completed.
- [x] Frontend dependency audit completed.
- [x] Backend dependency audit completed.
- [ ] Complete remaining manual browser checks.
- [ ] Complete production verification.

### Documentation

- [x] README.md updated.
- [x] docs/ARCHITECTURE.md updated.
- [x] docs/TESTING.md updated.
- [x] docs/CODE0_LOG.md updated.
- [x] docs/CHANGES.md updated.
- [ ] Verify deployment documentation.
- [ ] Verify screenshot documentation.
- [ ] Capture updated V2 demonstration resources.

### Security

- [x] Private environment files excluded from Git.
- [x] Environment examples contain placeholders.
- [x] Local test harness excluded from Git.
- [ ] Confirm previously exposed database credentials have been rotated.
- [ ] Review staged files for accidental secrets.
- [ ] Configure production authentication.
- [ ] Provision authorized demonstration accounts.

---

## 7. Verify Existing Git Repository

Incidexa already has a public GitHub repository.

Do not initialize another Git repository or create an unnecessary replacement repository.

Run:

```powershell
git --version
git status
git branch --show-current
git remote -v
```

Expected development branch:

    feature/incidexa-v2

Expected remote:

    https://github.com/diksha9006/Incidexa.git

The existing main branch contains the previously published application.

The V2 development branch contains the latest local improvements.

Do not overwrite the existing repository history.

---

## 8. Review Changes Before Upload

Run:

```powershell
git status --short
git diff --stat
git --no-pager diff --check
```

Review all modified and untracked files.

Confirm that private environment files are ignored:

```powershell
git check-ignore -v server/.env client/.env
```

Confirm that private environment files are not tracked:

```powershell
git ls-files -- server/.env client/.env .env
```

The second command should produce no output.

### Files That Must Not Be Uploaded

- Private .env files.
- Real MongoDB connection strings.
- JWT signing secrets.
- Account passwords.
- Authentication tokens.
- Session cookie values.
- node_modules directories.
- Generated dist directories.
- Generated build directories.
- Local database test harness.
- Temporary backup files.
- Private logs.
- Unnecessary large video recordings.

Example environment files may be committed if they contain placeholders only.

---

## 9. Stage and Review V2 Changes

After reviewing the working directory, stage the intended files:

```powershell
git add -- .gitignore README.md client server docs
```

Review the staged files:

```powershell
git status
git diff --cached --stat
git diff --cached --name-only
git diff --cached --check
```

Confirm that no private configuration or unintended generated files are staged.

Inspect the staged content for accidental credentials.

If an unintended file is staged, remove it from the staging area before committing.

Example:

```powershell
git restore --staged -- path/to/unwanted-file
```

This removes the file from staging without deleting the local file.

---

## 10. Commit V2 Changes

After completing the staged-file review:

```powershell
git commit -m "feat: add incident pagination, timeline management and secure RBAC"
```

Verify the commit:

```powershell
git log -1 --oneline
git status
```

The commit should contain the reviewed V2 implementation and updated documentation.

---

## 11. Push V2 Development Branch

Push the existing feature branch:

```powershell
git push -u origin feature/incidexa-v2
```

Open:

https://github.com/diksha9006/Incidexa

Verify that the feature branch is available.

### Create a Pull Request

- Base branch: main
- Compare branch: feature/incidexa-v2

Suggested title:

    Incidexa V2: Pagination, Timeline Management and Secure RBAC

Suggested description:

- Added server-side incident pagination.
- Added timeline editing and deletion.
- Protected system-generated timeline entries.
- Added authentication and role-based access control.
- Added database-backed session management.
- Added secure browser cookie authentication.
- Added login rate limiting.
- Expanded automated testing to 346 passing tests.
- Updated project documentation.
- Documented five Code0-assisted development activities.

Review the pull request before merging.

If Render and Vercel automatically deploy changes from main, complete the necessary production configuration before merging.

---

## 12. Merge and Synchronize

After the pull request has been reviewed and production configuration is ready, merge it into main.

Synchronize the local repository:

```powershell
git checkout main
git pull origin main
git status
git log -1 --oneline
```

Do not use force-push or destructive reset commands for normal release synchronization.

---

## 13. MongoDB Atlas Configuration

Reuse the existing dedicated demonstration database after verifying its configuration.

### Database Checklist

- [ ] Confirm the intended database name.
- [ ] Confirm the database contains fictional demonstration data.
- [ ] Confirm previously exposed credentials have been rotated.
- [ ] Verify database user permissions.
- [ ] Verify required network access rules.
- [ ] Confirm Render can connect to MongoDB Atlas.
- [ ] Back up relevant records before destructive operations.

Never publish the MongoDB connection string.

Do not run destructive automated tests against the deployed database.

Do not clear or reseed the deployed database without verifying the target and intended changes.

---

## 14. Render Backend Deployment

Reuse the existing Incidexa Render service.

### Render Configuration

| Setting | Value |
|---|---|
| Repository | diksha9006/Incidexa |
| Deployment branch | main |
| Root directory | server |
| Runtime | Node.js |
| Build command | npm ci |
| Start command | npm start |

Verify the existing Render configuration before modifying it.

### Required Environment Variables

| Variable | Value or Purpose |
|---|---|
| NODE_ENV | production |
| MONGO_URI | Private MongoDB Atlas connection string |
| CLIENT_URL | Authorized frontend origin |
| JWT_SECRET | Private JWT signing secret |

The production frontend origin is:

    https://incidexa.vercel.app

Additional development origins should only be retained when required.

### Generate JWT Secret

Generate a cryptographically secure random secret:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
```

The generated secret must contain 64 hexadecimal characters.

Store it privately in the Render environment configuration.

Never commit the generated secret to GitHub.

Never include the generated secret in screenshots or demonstration videos.

Changing the signing secret invalidates previously issued authentication tokens.

### Backend Deployment Procedure

1. Verify production environment variables.
2. Deploy the reviewed main branch.
3. Inspect Render deployment logs.
4. Confirm successful server startup.
5. Confirm MongoDB connectivity.
6. Verify the backend health endpoint.

Backend health URL:

https://incidexa.onrender.com/api/health

Expected result:

- HTTP 200.
- Successful API status.
- Connected database state.

A successful health response does not independently verify authentication or all application workflows.

---

## 15. Production Account Provisioning

Incidexa supports three roles:

- Admin.
- Engineer.
- Viewer.

Public self-registration is intentionally disabled.

Accounts are created using:

    server/scripts/createUser.js

The provisioning script requires:

- PROVISION_MONGO_URI
- PROVISION_DB_NAME

Supply these values privately for the intended database.

Confirm the database before running the provisioning script.

```powershell
node server/scripts/createUser.js
```

Follow the interactive prompts for:

1. Database confirmation.
2. User name.
3. Email address.
4. Role selection.
5. Password.
6. Password confirmation.
7. Account creation approval.

Passwords are hashed before storage.

Use unique application-specific passwords.

Do not reuse personal email or GitHub passwords.

### Demonstration Account Security

- Use fictional demonstration data.
- Share assessment credentials privately.
- Never publish administrator passwords in the README.
- Never commit account passwords to GitHub.
- Verify each account before sharing access.
- Rotate or revoke demonstration access when it is no longer required.

Production account provisioning remains pending.

---

## 16. Vercel Frontend Deployment

Reuse the existing Incidexa Vercel project.

### Vercel Configuration

| Setting | Value |
|---|---|
| Repository | diksha9006/Incidexa |
| Production branch | main |
| Framework | Vite |
| Root directory | client |
| Install command | npm ci |
| Build command | npm run build |
| Output directory | dist |

### API Configuration

The V2 frontend uses the same-origin API path:

    /api

If VITE_API_URL remains configured, set its value to:

    /api

The centralized V2 API client uses the same-origin path directly.

The production rewrite configuration is stored in:

    client/vercel.json

API requests are forwarded to:

    https://incidexa.onrender.com/api/

The SPA rewrite supports direct navigation to frontend routes.

Do not place MongoDB credentials or JWT signing secrets in frontend environment variables.

### Frontend Deployment Procedure

1. Confirm the backend deployment is available.
2. Confirm production authentication settings.
3. Confirm demonstration accounts exist.
4. Deploy the reviewed main branch.
5. Inspect Vercel build logs.
6. Open the existing frontend URL.

Live application:

https://incidexa.vercel.app/

---

## 17. Production Verification Checklist

### Connectivity

- [ ] Render deployment successful.
- [ ] Vercel deployment successful.
- [ ] MongoDB Atlas connected.
- [ ] Backend health endpoint working.
- [ ] Same-origin API proxy working.
- [ ] No unexpected CORS errors.
- [ ] No unexpected API proxy errors.

### Authentication

- [ ] Login page loads.
- [ ] Admin login works.
- [ ] Engineer login works.
- [ ] Viewer login works.
- [ ] Invalid credentials are rejected.
- [ ] Protected routes require authentication.
- [ ] Refresh restores a valid session.
- [ ] Logout revokes the session.
- [ ] Expired sessions are rejected.
- [ ] HttpOnly cookie configuration verified.
- [ ] Secure cookie configuration verified.
- [ ] SameSite configuration verified.
- [ ] Browser request verification works.
- [ ] Session binding works.
- [ ] Login rate limiting works.
- [ ] Production IP identification verified.

### Dashboard

- [ ] Dashboard statistics load.
- [ ] Incident counts are correct.
- [ ] Charts display correctly.
- [ ] Service health information loads.
- [ ] Recent activity displays correctly.

### Incident Management

- [ ] Incident listing loads.
- [ ] Pagination works.
- [ ] Page-size selection works.
- [ ] Search works.
- [ ] Filters work.
- [ ] Incident creation works.
- [ ] Incident editing works.
- [ ] Authorized deletion works.
- [ ] Data persists after refresh.

### Timeline Management

- [ ] Ordinary notes can be added.
- [ ] Ordinary notes can be edited.
- [ ] Edited timestamps display.
- [ ] Ordinary notes can be deleted.
- [ ] Protected entries cannot be edited individually.
- [ ] Protected entries cannot be deleted individually.

### Service Management

- [ ] Service listing loads.
- [ ] Service details load.
- [ ] Admin can create services.
- [ ] Admin can edit services.
- [ ] Admin can update service health.
- [ ] Admin can delete eligible services.
- [ ] Engineer and Viewer cannot manage services.

### Postmortem Management

- [ ] Postmortem listing loads.
- [ ] Authorized creation works.
- [ ] Authorized editing works.
- [ ] Action items can be managed.
- [ ] Postmortem report displays.
- [ ] Markdown export works.
- [ ] Print / Save as PDF works.
- [ ] Authorized deletion works.

### Role Permissions

- [ ] Admin permissions verified.
- [ ] Engineer permissions verified.
- [ ] Viewer read-only restrictions verified.
- [ ] Unauthorized API operations rejected.

### User Experience

- [ ] Light theme works.
- [ ] Dark theme works.
- [ ] Desktop layout works.
- [ ] Mobile layout works.
- [ ] Loading states display correctly.
- [ ] Error messages display correctly.
- [ ] Navigation works.

Use fictional verification records.

Remove unnecessary test records after verification.

---

## 18. Public GitHub Verification

Open the repository in a private browser window.

Verify:

- [ ] Repository is publicly accessible.
- [ ] Latest main branch contains V2.
- [ ] README displays correctly.
- [ ] Architecture diagrams display correctly.
- [ ] Testing documentation is available.
- [ ] Code0 activity documentation is available.
- [ ] Development changelog is available.
- [ ] Deployment documentation is available.
- [ ] Environment examples contain placeholders.
- [ ] No private environment files are visible.
- [ ] No account passwords are visible.
- [ ] No signing secrets are visible.
- [ ] Demonstration links are accessible.

---

## 19. Screenshots and Demonstration

Updated screenshots should be captured from the verified running V2 application.

Recommended screenshots:

- Login page.
- Admin dashboard.
- Incident pagination.
- Incident filtering.
- Timeline editing.
- Protected timeline entries.
- Services.
- Postmortem report.
- Engineer permissions.
- Viewer read-only experience.
- Dark mode.
- Mobile layout.

See:

    docs/screenshots/README.md

The original demonstration video remains available as an earlier project reference.

Updated V2 demonstration resources remain pending.

Do not expose credentials or private information in screenshots or recordings.

---

## 20. Handling Accidentally Exposed Credentials

Deleting a secret from the latest source code does not remove it from Git history.

If a credential is exposed:

1. Revoke or rotate the credential immediately.
2. Update the affected deployment configuration.
3. Remove the secret from the current source.
4. Review repository history.
5. Review other possible exposure locations.
6. Perform appropriate history cleanup if necessary.
7. Verify application connectivity after rotation.

Never rely on deleting the file alone.

---

## 21. Code0 Assessment Documentation

The assessment requires three to five documented Code0-assisted development activities.

Five activities have been documented:

1. Code quality and security review.
2. Testing and validation review.
3. Documentation and deployment review.
4. Pagination planning and review.
5. Authentication and RBAC planning.

Each activity describes:

- Development task.
- Code0 assistance.
- Suggestions reviewed.
- Independent verification.
- Implementation decisions.
- Observed outcomes.

See:

    docs/CODE0_LOG.md

Other AI-assisted development tools were also used.

The complete implementation and all automated tests are not attributed exclusively to Code0.

---

## 22. Final Assessment Submission

The extended submission deadline is 28 December 2026.

Reply to the latest assessment email from Frigga Cloud Labs.

The final submission should include:

- Project name and description.
- Public GitHub repository link.
- Updated live application link.
- Demonstration video or screenshots.
- Summary of the three V2 features.
- Automated testing summary.
- Code0 activity summary.
- Private assessment login credentials when required.

### Submission Links

GitHub:

https://github.com/diksha9006/Incidexa

Live application:

https://incidexa.vercel.app/

The latest V2 deployment must be verified before describing these links as the updated release.

Share assessment credentials privately.

Only describe features and verification results that have actually been completed.

---

## 23. Final Release Status

### Completed Locally

- [x] Original MERN architecture preserved.
- [x] V2 incident pagination implemented.
- [x] V2 timeline management implemented.
- [x] V2 authentication and RBAC implemented.
- [x] Browser session security implemented.
- [x] Login rate limiting implemented.
- [x] Account provisioning script added.
- [x] All 346 automated backend tests passed.
- [x] All 13 test suites passed.
- [x] Frontend production build passed.
- [x] Frontend dependency audit completed.
- [x] Backend dependency audit completed.
- [x] Five Code0 activities documented.

### Pending Release Activities

- [ ] Final documentation verification.
- [ ] Final staged-file review.
- [ ] GitHub commit.
- [ ] GitHub push.
- [ ] Pull request review.
- [ ] Database credential rotation confirmation.
- [ ] Production authentication configuration.
- [ ] Production account provisioning.
- [ ] Merge reviewed V2 changes.
- [ ] Render deployment.
- [ ] Vercel deployment.
- [ ] Production API verification.
- [ ] Remaining browser verification.
- [ ] Live application testing.
- [ ] Final developer review.
- [ ] Updated demonstration resources.
- [ ] Final HR submission.

---

## 24. Useful Git Commands

### Check Current Status

```powershell
git status
```

### Check Current Branch

```powershell
git branch --show-current
```

### View Recent Commits

```powershell
git log --oneline -5
```

### Review Modified Files

```powershell
git diff --stat
```

### Review Staged Files

```powershell
git diff --cached --name-only
```

### Fetch Remote Updates

```powershell
git fetch origin
```

### Synchronize Main Branch

```powershell
git checkout main
git pull origin main
```

Review all changes before committing or pushing.

---

**Incidexa — Report. Investigate. Resolve. Learn.**

Developed by Diksha Waghmare.
