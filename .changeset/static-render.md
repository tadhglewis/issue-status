---
"issue-status": minor
"create-issue-status": minor
---

Static and hybrid rendering, with one provider contract.

- **Breaking:** a provider is now a single `load(context)` function that returns `{ components, incidents }`, instead of `getComponents`, `getIncidents` and `getHistoricalIncidents`. Resolved incidents go in `incidents` with `active: false`. The `staticProvider` options change the same way: drop `historicalIncidents` and add those incidents to `incidents`.
- New `render` option: `"hybrid"` (default) fetches at build time for an instant first paint, then refreshes in the browser; `"static"` fetches only at build time and leaves the provider out of the page; `"client"` fetches only in the browser, as before.
- Static and hybrid builds write the data to `status.json`, a versioned `StatusSnapshot`. Turn it off with `statusJson: false`.
- The `github` and `gitlab` providers use `GITHUB_TOKEN` or `GITLAB_TOKEN` at build time, which raises rate limits and allows private repositories. Tokens never reach the browser.
- New exports: `loadSnapshot` and the `StatusSnapshot`, `StatusData`, `ProviderContext`, `RenderMode` and `Runtime` types.
- `create-issue-status`'s GitHub template includes a workflow that rebuilds and deploys the page to GitHub Pages when issues change.
