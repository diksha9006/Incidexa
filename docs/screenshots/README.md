# Screenshots

Screenshots must be taken from **your own running app** (connected to your own database), so they honestly show your work.

## How to capture them

1. Start the app: `npm run seed` (optional sample data) then `npm run dev`, and open http://localhost:5173.
2. Use a browser window about 1400 px wide. In Chrome: **F12 → ⋮ → Run command → "Capture screenshot"** (or "Capture full size screenshot"). On Windows you can also use `Win + Shift + S`.
3. Save the images in this folder with **exactly these names** so the main README shows them:

| File name | What to show |
|-----------|--------------|
| `dashboard.png` | Dashboard with cards and charts |
| `incidents.png` | Incident list, ideally with a filter applied |
| `incident-detail.png` | An incident with a few timeline updates |
| `postmortem.png` | Postmortem form with corrective and preventive actions |
| `services.png` | Services page with different health statuses |
| `mobile.png` | Any page in a phone-sized window (Chrome DevTools → device toolbar) |

4. Optional: record a 1–2 minute demo (Loom, or Win + G / QuickTime) and add the link to the main README under **Screenshots**.
5. Commit the images: `git add docs/screenshots && git commit -m "Add screenshots"`.

Do not include real credentials or private data in any screenshot (for example the Atlas connection string).
