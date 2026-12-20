# What changed in this version

This document lists the work done on top of the original project (OpsTrack / Incidexa).

## Found during analysis
- The backend (models, validation, error handling, tests) was already solid and was **kept**.
- The frontend worked but looked basic: one stylesheet, no theme, no service details, no postmortem report or export, a small dashboard.
- **Security:** `server/.env.example` contained a real-looking MongoDB Atlas connection string, and `server/.env` was inside the ZIP. Both were removed from this version. **Because that password was exposed, rotate it in MongoDB Atlas (Database Access > edit user > new password) and change it in your own `server\.env`.**
- `seed.js` ran `deleteMany({})` on all collections, which could erase real data. It now only touches records flagged `isDemo`.

## Backend
- Connection handling: connection events logged, graceful shutdown (Ctrl+C), unhandled rejection logging; `/api/health` reports the database state.
- Security headers middleware (no new package), `X-Powered-By` removed.
- New: `GET /api/postmortems` (list), `?sort=` on incidents, `?days=` and `?tzOffset=` on stats, counts on `GET /api/services/:id`.
- Postmortem model: `status`, `contributingFactors`, `lessonsLearned`, action `dueDate`.
- Stats: critical counts, activity feed, recently updated, per-severity MTTR, service status list, postmortems awaiting, 7/14/30 day trend, time zone aware days.
- Demo-safe seed (`isDemo` flag, `--yes` confirmation, `seed:clear`).
- Placeholders only in `.env.example`.

## Frontend
- Full redesign with a token-based design system, light/dark theme, responsive layouts, print styles.
- New pages: Postmortems index, Service details. Rebuilt: Dashboard, Incidents, Incident details, Postmortem (editor + report), Services.
- New components: ConfirmDialog (replaces `window.confirm`), toasts, SegmentedControl, Icon set, PostmortemReport, chart tooltip.
- Markdown export and print / save-as-PDF for postmortems.
- Filters and sorting synced with the URL; top-bar search; API/database indicator in the sidebar.

## Modified / new files
- Server modified: `app.js`, `server.js`, `seed.js`, `package.json`, `.env.example`, `config/constants.js`, `config/db.js`, `controllers/{incident,postmortem,service,stats}Controller.js`, `models/{Incident,Postmortem,Service}.js`, `routes/postmortemRoutes.js`, `utils/stats.js`, tests (`basics`, `models`, `stats`, `postmortems`, `services`, `incidents`).
- Server new: `middleware/securityHeaders.js`.
- Server removed from the delivery: `.env` (secrets).
- Client modified: `index.html`, `src/{App,main,constants}.js(x)`, `services/api.js`, `utils/format.js`, all pages and most components.
- Client new: `context/*`, `hooks/useChartColors.js`, `components/ui/*`, `components/PostmortemReport.jsx`, `pages/{Postmortems,ServiceDetail}.jsx`, `utils/postmortemExport.js`, `styles/*`. `src/index.css` now imports the files in `styles/`.
- Root: `package.json` (extra scripts), `README.md`, `docs/*`.
