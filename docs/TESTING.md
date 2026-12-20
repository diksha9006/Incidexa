# Testing and Quality Assurance — Incidexa

## 1. Testing Overview

Incidexa uses automated unit tests, API integration tests and manual functional testing to verify application behavior, validation, database operations and error handling.

### Testing Technologies

- Jest
- Supertest
- mongodb-memory-server
- MongoDB Atlas for manual functional testing
- Vite production build verification

---

## 2. Verified Automated Test Results

| Metric | Result |
|---|---|
| Total test suites | 8 |
| Passing test suites | 8 |
| Total automated tests | 112 |
| Passing tests | 112 |
| Failed tests | 0 |
| Pass rate | 100% |
| Execution time | 10.57 seconds |
| Verification date | 20 December 2026 |

All 112 automated tests passed in the local development environment.

### Run Automated Tests

From the project root:

```bash
npm test --prefix server
```

Alternatively:

```bash
cd server
npm test
```

### Test Coverage Areas

| Test area | Test file | Tests |
|---|---|---:|
| MTTR calculations | server/tests/unit/mttr.test.js | 4 |
| Dashboard statistics | server/tests/unit/stats.test.js | 14 |
| MongoDB model validation | server/tests/unit/models.test.js | 16 |
| API validation, security and error handling | server/tests/api/basics.test.js | 20 |
| Services API | server/tests/api/services.test.js | 10 |
| Incidents API | server/tests/api/incidents.test.js | 31 |
| Postmortems API | server/tests/api/postmortems.test.js | 12 |
| Statistics API and demo dataset | server/tests/api/stats.test.js | 5 |
| Total | | 112 |

---

## 3. Database Testing Safety

Automated database-backed tests use a temporary MongoDB instance managed by mongodb-memory-server.

The default test configuration does not use the application's MongoDB Atlas connection string.

The test environment supports:

- Temporary database initialization.
- Database cleanup between tests.
- Model validation.
- API integration testing.
- Test database shutdown.

The initial setup may require internet access to download a compatible MongoDB binary.

If database initialization fails, database-backed tests may be skipped. Always inspect the test output for warnings and skipped tests.

An optional TEST_MONGO_URI_OVERRIDE configuration is supported for a disposable test database whose name contains "test".

Never configure automated tests to use an operational or important database. Test cleanup deletes records.

---

## 4. API Security and Validation Testing

The automated tests cover:

- Required-field validation.
- Invalid MongoDB ObjectIds.
- Invalid incident severity and status values.
- Duplicate resources.
- Invalid query parameters.
- Malformed JSON requests.
- HTTP security headers.
- CORS response headers.
- Oversized request bodies.
- API health responses.
- Resource-not-found responses.
- Incident and service relationships.

### Additional Tests Implemented During Code0-Assisted Development

Two additional tests were implemented following a Code0-assisted testing review.

#### Oversized Request Handling

Verifies that a JSON request exceeding the configured 100 KB limit receives:

- HTTP status 413.
- success: false.
- A consistent oversized-request error message.

#### Unapproved CORS Origin

Verifies that an unapproved origin does not receive the Access-Control-Allow-Origin response header.

CORS is a browser security mechanism and does not replace authentication or authorization.

These improvements increased the verified automated test count from 110 to 112.

---

## 5. Manual Functional Testing

Manual testing was performed using the running React frontend, Express backend and MongoDB Atlas development database.

| Functionality | Result |
|---|---|
| Dashboard loading and analytics | Passed |
| API connectivity | Passed |
| MongoDB Atlas connectivity | Passed |
| Incident listing | Passed |
| Incident creation | Passed |
| Incident detail navigation | Passed |
| Incident status updates | Passed |
| Timeline updates | Passed |
| Incident resolution | Passed |
| Root-cause documentation | Passed |
| Postmortem generation | Passed |
| Corrective action creation | Passed |
| Preventive action creation | Passed |
| Action completion tracking | Passed |
| Service creation | Passed |
| Service health updates | Passed |
| Service deletion | Passed |
| Temporary QA record cleanup | Completed |

### Manual Test Scenario

A temporary incident was created to simulate API response delays.

The incident was moved through the following lifecycle:

Open → Investigating → Resolved

Investigation updates were recorded in the incident timeline.

A root cause was documented, followed by a postmortem containing corrective and preventive actions.

Action completion tracking was verified.

A temporary service was also created, updated and deleted to verify service management functionality.

---

## 6. Frontend Build Verification

The production frontend build was verified using:

```bash
npm run build --prefix client
```

The Vite production build completed successfully.

A bundle-size warning was reported but did not prevent successful compilation.

Future optimization may include route-based code splitting and lazy loading.

---

## 7. Demo Dataset Verification

The fictional demonstration dataset contains:

| Record type | Count |
|---|---:|
| Services | 8 |
| Incidents | 30 |
| Postmortems | 15 |
| Open incidents | 5 |
| Investigating incidents | 4 |
| Resolved incidents | 21 |

The dashboard was verified against the seeded development database.

Demo data is identified using the isDemo field.

The seed script requires the dedicated incidexa_preview database and is disabled in production.

All demonstration incidents and service disruptions are fictional.

---

## 8. Issues Addressed During Development

| Issue | Resolution |
|---|---|
| MongoDB test connection compatibility | Updated the test database connection configuration |
| Outdated statistics test expectations | Updated assertions to match the expanded demonstration dataset |
| Oversized JSON request handling | Added explicit HTTP 413 error handling |
| Missing oversized-request test | Added automated API test |
| Missing unapproved-origin CORS test | Added automated API test |
| Dependency security concerns | Updated relevant dependencies |
| Outdated testing documentation | Updated documentation with verified local results |

---

## 9. Remaining Verification and Maintenance

The following areas require further testing or maintenance:

- Comprehensive mobile and tablet browser testing.
- Postmortem publishing and export verification.
- Automated frontend component tests.
- Automated browser end-to-end tests.
- Public deployment verification.
- Mongoose validateSync deprecation warnings.
- Jest force-exit and open-handle investigation.
- Frontend bundle-size optimization.

These limitations are documented transparently.

The verified automated test run completed with 112 passing tests and zero failures.

---

## 10. Conclusion

Incidexa has been verified through automated unit tests, API integration tests, manual application workflows and a successful frontend production build.

Testing demonstrates the functionality of the incident lifecycle, service management, postmortem workflow, dashboard analytics, database integration and API validation.

The application is designed for internship assessment and demonstration purposes rather than unrestricted production use.

---

**Incidexa — Report. Investigate. Resolve. Learn.**
