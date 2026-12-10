---
"issue-status": minor
---

0.3 has breaking changes. To upgrade from 0.2:

- Node.js 22.12 or newer is required.
- `staticProvider`: move `historicalIncidents` into `incidents` with `active: false`.
- Custom providers: replace `getComponents`, `getIncidents` and `getHistoricalIncidents` with one `load()` that returns `{ components, incidents }`.
- `logo` and `favicon` are now paths relative to the config file. If you set `logo: "logo.svg"` to show `public/logo.svg`, delete the line: files in `public/` named `logo.*` or `favicon.*` are used automatically.
- Incident descriptions are sanitised, so scripts and inline event handlers in issue bodies no longer render.
