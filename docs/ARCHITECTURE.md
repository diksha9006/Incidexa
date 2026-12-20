# Incidexa Architecture

## 1. Big picture

```
React (Vite)  --Axios-->  Express REST API  --Mongoose-->  MongoDB Atlas
 pages, components         routes -> controllers -> models     services, incidents, postmortems
```

The frontend never talks to MongoDB. It calls the API through one file (`client/src/services/api.js`). The API validates every request, so the browser checks are only a convenience.

## 2. Folder responsibilities

| Folder | Responsibility |
|--------|----------------|
| `server/routes` | Maps URLs to controller functions |
| `server/controllers` | Business rules (for example: moving an incident to Resolved sets `resolvedAt`) |
| `server/models` | Mongoose schemas and validation rules |
| `server/middleware` | Security headers, id validation, 404, central error handler |
| `server/utils` | Pure helpers: `mttr.js`, `stats.js` (no database, easy to test) |
| `client/src/pages` | One file per screen |
| `client/src/components` | Reusable pieces (`ui/` holds the smallest ones: Icon, ConfirmDialog, SegmentedControl) |
| `client/src/context` | Theme and toast messages shared by the whole app |
| `client/src/styles` | Design tokens (light/dark), layout, components, pages and print CSS |

## 3. Data model

**Service**: `name` (unique), `description`, `owner`, `healthStatus` (Operational | Degraded | Outage), `isDemo`, timestamps

**Incident**: `title`, `description`, `severity` (Critical | High | Medium | Low), `status` (Open | Investigating | Resolved), `services` (refs to Service), `assignee`, `rootCause`, `timeline[{message, status, createdAt}]`, `resolvedAt`, `isDemo`, timestamps

**Postmortem**: `incident` (ref, one per incident), `status` (Draft | In Review | Published), `summary`, `impact`, `rootCause`, `contributingFactors`, `whatWentWell`, `whatWentWrong`, `lessonsLearned`, `actionItems[{description, type: Corrective | Preventive, owner, dueDate, done}]`, `isDemo`, timestamps

The postmortem's **timeline of events** is not stored twice: the report reads the incident's timeline.

`isDemo` is `false` for everything created through the app. Only `npm run seed` sets it to `true`, which lets the seed script remove demo data without ever touching real records.

## 4. API

See the API tables in the README. Highlights: `GET /api/stats?days=7&tzOffset=-330` returns everything the dashboard needs in one request; `GET /api/health` reports API and database state.

## 5. Key decisions (and why)

- **Controllers use `asyncHandler` and one error handler**, so every error becomes the same JSON shape.
- **Stats are calculated in a pure function (`buildStats`)** instead of inside the controller, so they can be unit tested with plain objects.
- **Time zone aware charts:** the browser sends its offset so an incident created at 11 pm IST is counted on the right day.
- **MTTR** = average of `resolvedAt - createdAt` over resolved incidents; re-opening an incident clears `resolvedAt`.
- **Filters live in the URL** (`/incidents?severity=High`), so refresh, back button and shared links work.
- **No new packages were needed:** icons are inline SVG, security headers are a tiny middleware, toasts and dialogs are small components.
- **Theme and charts:** colours are CSS variables; charts read the current values through `useChartColors`, so they follow light/dark mode.
- **Seed script is opt-in and demo-only** (`npm run seed -- --yes`) so it cannot overwrite real data.

## 6. Branding

Name and tagline are defined once in `client/src/constants.js`.
