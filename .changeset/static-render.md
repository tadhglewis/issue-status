---
"issue-status": minor
"create-issue-status": minor
---

Static rendering, with one provider contract.

- **Breaking:** a provider is now a single `load(context)` function that returns `{ components, incidents }`, instead of `getComponents`, `getIncidents` and `getHistoricalIncidents`. Resolved incidents go in `incidents` with `active: false`. `staticProvider` takes the same `{ components, incidents }`: move `historicalIncidents` into `incidents`.
- New `render` option. `"client"` (default) fetches in the browser, as before. `"static"` fetches once at build time, leaves the provider out of the page and shows when the data was fetched.
- Static builds embed the data in `index.html` (`<script type="application/json" id="issue-status-snapshot">`), so it can be swapped without rebuilding the page's code, and write it to `status.json`, a versioned `StatusSnapshot`. Turn it off with `statusJson: false`.
- The `github` and `gitlab` providers use `GITHUB_TOKEN` or `GITLAB_TOKEN` at build time, which raises rate limits and allows private repositories. Tokens never reach the browser.
- New exports: `loadSnapshot` and the `StatusSnapshot`, `StatusData`, `ProviderContext`, `RenderMode` and `Runtime` types.
